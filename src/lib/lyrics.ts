export type SyncMode = "line" | "word";

/** Times are in seconds. A word that `joinsNext` runs straight into the next one, like syllables: fan|ta|sy. */
export interface Word {
  text: string;
  time: number | null;
  end: number | null;
  joinsNext?: boolean;
  background?: boolean;
}

export interface Line {
  text: string;
  time: number | null;
  words: Word[];
  /** Id of the singer this line belongs to, if tagged. */
  singer?: string;
}

/** A voice a line can be tagged with. Ids follow TTML agents: v1, v2, … and v1000 for everyone. */
export interface Singer {
  id: string;
  name: string;
  isGroup?: boolean;
}

export const DEFAULT_SINGERS: Singer[] = [
  { id: "v1", name: "Singer 1" },
  { id: "v2", name: "Singer 2" },
  { id: "v1000", name: "Together", isGroup: true },
];

/** The usual singers, plus any other id that `ids` mentions. */
export const singersFor = (ids: (string | undefined)[]): Singer[] => {
  const known = new Set(DEFAULT_SINGERS.map((s) => s.id));
  const extra = [...new Set(ids)].filter((id): id is string => !!id && !known.has(id)).sort();
  return [...DEFAULT_SINGERS, ...extra.map((id) => ({ id, name: `Singer ${id.replace(/^v/, "")}` }))];
};

export const wordsOf = (text: string): Word[] => text.split(" ").map((word) => ({ text: word, time: null, end: null }));

export const textOf = (words: Word[]) =>
  words.map((w, i) => (w.joinsNext || i === words.length - 1 ? w.text : `${w.text} `)).join("");

export const untimedLine = (text: string): Line => ({ text, time: null, words: wordsOf(text) });

export const BLANK_LINE: Line = { text: "", time: null, words: [] };

export const isBackgroundLine = (line: Line) => line.words.length > 0 && line.words.every((w) => w.background);

export const firstWordTime = (line: Line) => line.words.find((w) => w.time != null)?.time ?? null;

/** Character range each word covers in the line's text. The word-by-word tracker slides over these. */
export const wordSpans = (words: Word[]) => {
  let offset = 0;
  return words.map((word) => {
    const span = { start: offset, end: offset + word.text.length };
    offset = span.end + (word.joinsNext ? 0 : 1);
    return span;
  });
};

export const lineLength = (words: Word[]) => (words.length ? wordSpans(words)[words.length - 1].end : 0);

/** Indexes of `words` grouped into whole words: syllables that join stay together. */
export const groupsOf = (words: Word[]) => {
  const groups: number[][] = [];
  words.forEach((_, i) => {
    if (i === 0 || !words[i - 1].joinsNext) groups.push([]);
    groups[groups.length - 1].push(i);
  });
  return groups;
};

/** Letters as people see them: a Tamil vowel sign or an accent stays with the letter it belongs to. */
export const lettersOf = (text: string): string[] =>
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map((s) => s.segment)
    : Array.from(text);

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Cuts a word into two syllables after its first `at` letters, sharing its time out by length. */
export const splitWord = (words: Word[], index: number, at: number): Word[] => {
  const word = words[index];
  const letters = lettersOf(word?.text ?? "");
  if (at <= 0 || at >= letters.length) return words;

  const { time, end } = word;
  const cut = time != null && end != null ? round(time + ((end - time) * at) / letters.length) : null;
  const first: Word = { ...word, text: letters.slice(0, at).join(""), end: cut, joinsNext: true };
  const second: Word = { ...word, text: letters.slice(at).join(""), time: cut };
  return [...words.slice(0, index), first, second, ...words.slice(index + 1)];
};

/** Joins a syllable with the one after it. */
export const joinWord = (words: Word[], index: number): Word[] => {
  const word = words[index];
  const next = words[index + 1];
  if (!word?.joinsNext || !next) return words;
  const joined: Word = { ...word, text: word.text + next.text, end: next.end, joinsNext: next.joinsNext };
  return [...words.slice(0, index), joined, ...words.slice(index + 2)];
};

/** The shortest a word can be made. */
const MIN_LENGTH = 0.02;

/**
 * Moves the start or end of a timed word. Words that touch keep touching, and no word can pass
 * the ones around it.
 */
export const nudgeWord = (words: Word[], index: number, edge: "time" | "end", delta: number): Word[] => {
  const word = words[index];
  if (word?.[edge] == null) return words;
  const previous = words[index - 1];
  const next = words[index + 1];
  const clamp = (n: number, low: number, high: number) => round(Math.min(Math.max(n, low), high));
  const patched = [...words];

  if (edge === "time") {
    const high = word.end != null ? word.end - MIN_LENGTH : Infinity;
    const time = clamp(word.time! + delta, previous?.time != null ? previous.time + MIN_LENGTH : 0, high);
    patched[index] = { ...word, time };
    if (previous?.end != null && (previous.end === word.time || previous.end > time)) {
      patched[index - 1] = { ...previous, end: time };
    }
  } else {
    const high = next?.end != null ? next.end - MIN_LENGTH : Infinity;
    const end = clamp(word.end! + delta, (word.time ?? 0) + MIN_LENGTH, high);
    patched[index] = { ...word, end };
    if (next?.time != null && (next.time === word.end || next.time < end)) {
      patched[index + 1] = { ...next, time: end };
    }
  }
  return patched;
};

/**
 * New text for a line. Words before and after the edit keep their timing and syllables, and when
 * the number of words is the same, a corrected word keeps its timing too.
 */
export const rewriteWords = (words: Word[], text: string): Word[] => {
  const before = groupsOf(words).map((group) => group.map((i) => words[i]));
  const after = text.split(" ");
  const unchanged = (b: number, a: number) => b >= 0 && a >= 0 && textOf(before[b]) === after[a];

  let head = 0;
  while (head < Math.min(before.length, after.length) && unchanged(head, head)) head++;
  let tail = 0;
  while (
    tail < Math.min(before.length, after.length) - head &&
    unchanged(before.length - 1 - tail, after.length - 1 - tail)
  )
    tail++;

  const background = words[0]?.background;
  return after.flatMap((word, i): Word[] => {
    if (i < head) return before[i];
    if (i >= after.length - tail) return before[before.length - (after.length - i)];
    const old = before.length === after.length ? before[i] : undefined;
    const fresh = { text: word, time: old?.[0].time ?? null, end: old?.[old.length - 1].end ?? null };
    return [background ? { ...fresh, background } : fresh];
  });
};

/** Whether every part of a line that needs a time has one. */
export const isSynced = (line: Line, mode: SyncMode) =>
  mode === "line" ? line.time != null : line.words.length > 0 && line.words.every((w) => w.time != null);

/** Where the slide tracker belongs on a line: after its last finished word. */
export const trackerFor = (line: Line | undefined) => {
  if (!line) return 0;
  const done = line.words.map((w) => w.end != null).lastIndexOf(true);
  return done < 0 ? 0 : wordSpans(line.words)[done].end;
};
