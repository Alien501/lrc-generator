/** A word the speech model heard, with when it was sung. */
export interface HeardWord {
  text: string;
  start: number;
  end: number;
}

/** When each line starts, from matching the known lyrics to what the speech model heard. */
export interface LineTimes {
  /** Seconds, one per line; null for blank lines. */
  times: (number | null)[];
  /** Lines timed from words actually heard. The rest are placed between them. */
  heard: Set<number>;
  /**
   * When each word of a line starts and ends, for word-by-word lyrics; null for blank lines. Words it heard are timed
   * from that, the rest spread between them by length.
   */
  words: ([number, number][] | null)[];
}

/** How much of the song was heard, 0 to 1. Below about half, the times are mostly guesses. */
export function confidenceOf({ times, heard }: LineTimes) {
  const sung = times.filter((t) => t != null).length;
  return sung === 0 ? 0 : heard.size / sung;
}

/** The speech model reports words about this late; measured on 20 English songs. */
export const SPEECH_LATENESS = 0.7;

/** A sung word takes about this long, to walk back from a later word to its line's start. */
const WORD_TIME = 0.15;

/** Lines after the last heard one are placed this far apart. */
const LINE_GAP = 3;

const MIN_SIMILARITY = 0.7;

/** Words sung after the last line are spread no wider than this per word, so a long ending doesn't stretch them. */
const LONGEST_WORD = 0.6;

/**
 * The same steps as the Android app's line_aligner.dart, so both time a song alike. `lines` are the words of each
 * line, as the lyrics split them.
 */
export function alignLines(lines: string[][], words: HeardWord[]): LineTimes {
  const heard = [...words].sort((a, b) => a.start - b.start);
  const tokens: string[] = [];
  const owner: number[] = [];
  const wordOf: number[] = [];
  const firstToken = new Map<number, number>();
  lines.forEach((lineWords, line) => {
    lineWords.forEach((word, index) => {
      const token = normalizeWord(word);
      if (!token) return;
      if (!firstToken.has(line)) firstToken.set(line, tokens.length);
      tokens.push(token);
      owner.push(line);
      wordOf.push(index);
    });
  });
  const heardTokens = heard.map((w) => normalizeWord(w.text));

  // Each matched word says where its line would start; a line trusts two such words, or one long exact one.
  const guesses = new Map<number, number[]>();
  const strong = new Set<number>();
  const matches = matchInOrder(tokens, heardTokens);
  for (const [k, j] of matches) {
    const line = owner[k];
    const starts = guesses.get(line) ?? [];
    starts.push(heard[j].start - (k - firstToken.get(line)!) * WORD_TIME);
    guesses.set(line, starts);
    if (tokens[k] === heardTokens[j] && tokens[k].length >= 4) strong.add(line);
  }
  const anchors = new Map<number, number>();
  for (const [line, starts] of guesses) {
    if (starts.length >= 2 || strong.has(line)) anchors.set(line, median(starts) - SPEECH_LATENESS);
  }
  const kept = inOrder(anchors);

  // Lines nobody heard are spread evenly between heard ones, counting sung lines only: blank lines are breaks.
  const sung = lines.map((_, line) => line).filter((line) => firstToken.has(line));
  const known = sung.map((line, position) => (kept.has(line) ? position : -1)).filter((p) => p >= 0);
  const at = (position: number) => kept.get(sung[position])!;
  const times: (number | null)[] = lines.map(() => null);
  sung.forEach((line, position) => {
    const before = known.filter((k) => k <= position).at(-1);
    const after = known.find((k) => k > position);
    let time = 0;
    if (before === position) time = at(before);
    else if (before != null && after != null)
      time = at(before) + ((at(after) - at(before)) * (position - before)) / (after - before);
    else if (before != null) time = at(before) + (position - before) * LINE_GAP;
    else if (after != null) time = at(after) - (after - position) * LINE_GAP;
    times[line] = round(Math.max(0, time));
  });

  // Words it heard in a line it trusts, by line and position in it.
  const heardWords = new Map<number, Map<number, HeardWord>>();
  for (const [k, j] of matches) {
    if (!kept.has(owner[k])) continue;
    const inLine = heardWords.get(owner[k]) ?? new Map<number, HeardWord>();
    inLine.set(wordOf[k], heard[j]);
    heardWords.set(owner[k], inLine);
  }
  const wordTimes: ([number, number][] | null)[] = lines.map(() => null);
  sung.forEach((line, position) => {
    const start = times[line]!;
    const next = position + 1 < sung.length ? times[sung[position + 1]]! : Infinity;
    const end = Math.max(start + 0.3, Math.min(next, start + lines[line].length * LONGEST_WORD));
    wordTimes[line] = timeWords(lines[line], heardWords.get(line) ?? new Map(), start, end);
  });
  return { times, heard: new Set(kept.keys()), words: wordTimes };
}

/**
 * Starts and ends for the words of one line sung from `start` to `end`: heard words where they were heard, the rest
 * spread between them in proportion to their length.
 */
function timeWords(words: string[], heard: Map<number, HeardWord>, start: number, end: number): [number, number][] {
  const known = new Map<number, number>([[0, start]]);
  let last = start;
  for (const index of [...heard.keys()].sort((a, b) => a - b)) {
    const at = heard.get(index)!.start - SPEECH_LATENESS;
    // A heard word that would run backwards, or outside the line, was matched to the wrong place.
    if (at <= last || at >= end) continue;
    known.set(index, at);
    last = at;
  }
  const weight = words.map((w) => Math.max(1, normalizeWord(w).length));
  const starts = words.map(() => start);
  const anchors = [...known.keys()].sort((a, b) => a - b);
  anchors.forEach((from, i) => {
    const to = i + 1 < anchors.length ? anchors[i + 1] : words.length;
    const until = i + 1 < anchors.length ? known.get(to)! : end;
    const total = weight.slice(from, to).reduce((a, b) => a + b, 0);
    let done = 0;
    for (let w = from; w < to; w++) {
      starts[w] = known.get(from)! + ((until - known.get(from)!) * done) / total;
      done += weight[w];
    }
  });
  return words.map((_, w) => {
    const heardEnd = heard.get(w)?.end;
    const wordEnd =
      w + 1 < words.length
        ? starts[w + 1]
        : Math.min(end, Math.max(starts[w] + 0.1, heardEnd == null ? end : heardEnd - SPEECH_LATENESS));
    return [round(starts[w]), round(wordEnd)];
  });
}

const round = (seconds: number) => Math.round(seconds * 100) / 100;

/** Lower case letters and digits only, so "Don't," and "dont" compare equal. Keeps combining marks for scripts like Tamil. */
export const normalizeWord = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, "");

/** 1 for the same word, down to 0; tolerant of a wrong letter or two, the speech model's usual mistake. */
export function similarity(a: string, b: string) {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  return (2 * commonLength(a, b)) / (a.length + b.length);
}

function commonLength(a: string, b: string) {
  let previous = new Array<number>(b.length + 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    const current = new Array<number>(b.length + 1).fill(0);
    for (let j = 0; j < b.length; j++) {
      current[j + 1] = a.charCodeAt(i) === b.charCodeAt(j) ? previous[j] + 1 : Math.max(previous[j + 1], current[j]);
    }
    previous = current;
  }
  return previous[b.length];
}

/** Pairs lyric words with heard words without crossing (Needleman–Wunsch), maximising the summed similarity. */
function matchInOrder(lyric: string[], heard: string[]): Map<number, number> {
  const n = lyric.length;
  const m = heard.length;
  const similar = lyric.map((word) => Float32Array.from(heard, (h) => similarity(word, h)));
  const score = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let best = Math.max(score[i - 1][j], score[i][j - 1]);
      const s = similar[i - 1][j - 1];
      if (s >= MIN_SIMILARITY) best = Math.max(best, score[i - 1][j - 1] + s);
      score[i][j] = best;
    }
  }
  const pairs = new Map<number, number>();
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const s = similar[i - 1][j - 1];
    if (s >= MIN_SIMILARITY && Math.abs(score[i][j] - (score[i - 1][j - 1] + s)) < 1e-6) {
      pairs.set(--i, --j);
    } else if (score[i - 1][j] >= score[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  return pairs;
}

/** The longest run of anchors whose times grow with the line order. The rest matched a chorus sung at another time. */
function inOrder(anchors: Map<number, number>): Map<number, number> {
  const items = [...anchors].sort((a, b) => a[0] - b[0]);
  if (items.length === 0) return new Map();
  const length = items.map(() => 1);
  const previous = items.map(() => -1);
  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < i; j++) {
      if (items[j][1] < items[i][1] && length[j] + 1 > length[i]) {
        length[i] = length[j] + 1;
        previous[i] = j;
      }
    }
  }
  let i = length.reduce((best, value, k) => (value > length[best] ? k : best), 0);
  const kept = new Map<number, number>();
  for (; i !== -1; i = previous[i]) kept.set(items[i][0], items[i][1]);
  return kept;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
