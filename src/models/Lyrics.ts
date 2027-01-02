import { parseLyrics, parsePlain, textOfLines } from "@/lib/formats/parse";
import {
  DEFAULT_SINGERS,
  firstWordTime,
  isBackgroundLine,
  joinWord,
  nudgeWord,
  rewriteWords,
  splitWord,
  trackerFor,
  untimedLine,
  wordSpans,
  type Line,
  type Singer,
  type SyncMode,
  type Word,
} from "@/lib/lyrics";
import type { FetchedLyrics, LyricsCredit } from "@/lib/providers/types";
import { Model } from "@/models/Model";

export type { Line, Singer, SyncMode, Word } from "@/lib/lyrics";

interface LyricsState {
  text: string;
  lines: Line[];
  mode: SyncMode;
  singers: Singer[];
  uploadedFile?: boolean;
  // Line mode starts at -1, meaning "before the first line".
  activeLine: number;
  tracker: number;
  editCardIndex: number | null;
  /** Set when the lyrics were fetched online; shown next to them as the provider asks. */
  credit?: LyricsCredit;
  canUndo: boolean;
  canRedo: boolean;
}

/** The part of the state that undo brings back. */
type Snapshot = Pick<LyricsState, "text" | "lines" | "singers" | "activeLine" | "tracker">;

const HISTORY_LIMIT = 200;

const startLine = (mode: SyncMode) => (mode === "line" ? -1 : 0);

const initialState: LyricsState = {
  text: "",
  lines: [],
  mode: "line",
  singers: DEFAULT_SINGERS,
  uploadedFile: false,
  activeLine: -1,
  tracker: 0,
  editCardIndex: null,
  canUndo: false,
  canRedo: false,
};

export class Lyrics extends Model<LyricsState> {
  private past: Snapshot[] = [];
  private future: Snapshot[] = [];
  /** What the latest snapshot was taken for, so that one drag or one edit is one undo. */
  private group: string | null = null;

  constructor() {
    super(initialState);
  }

  // --- Undo ---

  /** Call before a change. Changes in a row with the same `group` undo together. */
  private remember(group: string | null = null) {
    if (group && group === this.group) return;
    this.group = group;
    this.past = [...this.past, this.snapshot()].slice(-HISTORY_LIMIT);
    this.future = [];
    this.setState({ canUndo: true, canRedo: false });
  }

  private snapshot = (): Snapshot => {
    const { text, lines, singers, activeLine, tracker } = this.state;
    return { text, lines, singers, activeLine, tracker };
  };

  private forget() {
    this.past = [];
    this.future = [];
    this.group = null;
    this.setState({ canUndo: false, canRedo: false });
  }

  undo = () => this.travel(this.past, this.future);

  redo = () => this.travel(this.future, this.past);

  private travel(from: Snapshot[], to: Snapshot[]) {
    const target = from.pop();
    if (!target) return;
    to.push(this.snapshot());
    this.group = null;
    this.setState({ ...target, canUndo: this.past.length > 0, canRedo: this.future.length > 0 });
  }

  /** Loads an .lrc, .ttml or .txt file. Resolves with the detected mode: "word" when words are timed. */
  load = async (file: File): Promise<SyncMode> => {
    this.unload();
    this.loadText(await file.text());
    return this.state.mode;
  };

  /** Takes synced lyrics (LRC or TTML) as they are. Returns false for plain text, which the caller types in. */
  onPasted = (content: string): boolean => {
    const parsed = parseLyrics(content);
    if (!parsed.isSynced) return false;
    this.loadText(content);
    return true;
  };

  /** Lyrics fetched online replace the current ones, keeping their timing, singers and credit. */
  useFetched = (fetched: FetchedLyrics) => this.loadText(fetched.content, fetched.credit);

  /** Any lyrics text: synced lyrics keep their timing and singers. */
  loadText = (content: string, credit?: LyricsCredit) => {
    const { lines, mode, singers } = parseLyrics(content);
    this.forget();
    this.setState({
      credit,
      text: textOfLines(lines),
      lines,
      mode,
      singers,
      uploadedFile: true,
      activeLine: startLine(mode),
      tracker: 0,
    });
  };

  unload = () => {
    this.forget();
    this.setState({ ...initialState });
  };

  setText = (text: string) => {
    this.forget();
    this.setState({
      text,
      lines: parsePlain(text),
      activeLine: startLine(this.state.mode),
      tracker: 0,
    });
  };

  setMode = (mode: SyncMode) => {
    if (mode !== this.state.mode) this.forget();
    if (mode === "line") return this.setState({ mode, activeLine: startLine(mode), tracker: 0 });
    // The first line with words; blank ones have nothing to sync.
    const first = Math.max(
      0,
      this.state.lines.findIndex((line) => line.text !== ""),
    );
    this.setState({ mode, activeLine: first, tracker: trackerFor(this.state.lines[first]) });
  };

  reset = () => {
    this.forget();
    this.setState(initialState);
  };

  // --- Line-by-line ---

  // Moves to the next line and stamps its start time.
  next = (time: number) => {
    const { activeLine, lines } = this.state;
    if (activeLine >= lines.length - 1) return;
    this.remember();
    const target = activeLine + 1;
    this.updateLine(target, (line) => ({ ...line, time }));
    this.setState({ activeLine: target });
  };

  /** Times from auto-sync, one per line (null keeps a line's own), as one step undo takes back. Starts at the top. */
  useLineTimes = (times: (number | null)[]) => {
    this.remember();
    const lines = this.state.lines.map((line, i) => (times[i] == null ? line : { ...line, time: times[i] }));
    this.setState({ lines, activeLine: 0 });
  };

  /** Auto-sync's (start, end) for each word; a line starts with its first word. One undo step, from the top. */
  useWordTimes = (times: ([number, number][] | null)[]) => {
    this.remember();
    const lines = this.state.lines.map((line, i) => {
      const words = times[i];
      if (!words || words.length === 0 || words.length !== line.words.length) return line;
      return {
        ...line,
        time: words[0][0],
        words: line.words.map((word, w) => ({ ...word, time: words[w][0], end: words[w][1] })),
      };
    });
    const first = Math.max(
      0,
      lines.findIndex((line) => line.text !== ""),
    );
    this.setState({ lines, activeLine: first, tracker: trackerFor(lines[first]) });
  };

  /** Lyrics auto-sync wrote from the song, already timed; undo takes them away again. */
  useDraft = (lines: Line[]) => {
    this.remember();
    this.setState({ text: textOfLines(lines), lines, mode: "line", activeLine: -1, tracker: 0 });
  };

  // Un-stamps the current line and steps back.
  prev = () => {
    const { activeLine } = this.state;
    if (activeLine < 0) return;
    this.remember();
    this.updateLine(activeLine, (line) => ({ ...line, time: null }));
    this.setState({ activeLine: activeLine - 1 });
  };

  /** Index of the last line that has started by `position`, or -1. */
  getIndexBasedOnDuration = (position: number, isWordByWord = false): number => {
    let idx = -1;
    this.state.lines.forEach((line, i) => {
      const start = line.time ?? (isWordByWord ? firstWordTime(line) : null);
      if (start != null && start <= position) idx = i;
    });
    return idx;
  };

  setEditCardIndex = (idx: number | null) => {
    this.group = null;
    this.setState({ editCardIndex: idx });
  };

  // --- Word-by-word ---

  // Moves the tracker to `pos`: words it enters get a start, words it leaves get an end.
  // Moving back clears stamps past the tracker, so a part can simply be re-slid.
  track = (pos: number, time: number) => {
    this.remember("track");
    this.updateLine(this.state.activeLine, (line) => {
      const spans = wordSpans(line.words);
      return {
        ...line,
        words: line.words.map((word, i) => {
          const entered = pos > spans[i].start;
          const left = entered && pos >= spans[i].end;
          return {
            ...word,
            time: entered ? (word.time ?? time) : null,
            end: left ? (word.end ?? time) : null,
          };
        }),
      };
    });
    this.setState({ tracker: pos });
  };

  /** On to the next line that has words; blank lines have nothing to sync. Stays on the last one. */
  private advance() {
    const { activeLine, lines } = this.state;
    const next = lines.findIndex((line, i) => i > activeLine && line.text !== "");
    if (next >= 0) this.goToLine(next);
  }

  /** Clears the line's timing, to sync it again. */
  resetWordByWord = () => {
    const words = this.state.lines[this.state.activeLine]?.words ?? [];
    if (!words.some((w) => w.time != null || w.end != null)) return;
    this.remember();
    this.updateLine(this.state.activeLine, (line) => ({
      ...line,
      words: line.words.map((word) => ({ ...word, time: null, end: null })),
    }));
    this.setState({ tracker: 0 });
  };

  // Called when the tracker is released: advances once the whole line has been slid through.
  finishTrack = () => {
    this.group = null;
    const { activeLine, lines } = this.state;
    const words = lines[activeLine]?.words ?? [];
    if (words[words.length - 1]?.end != null) this.advance();
  };

  /** Shifts a stamped line by `delta` seconds and makes it active. */
  adjustLine = (index: number, delta: number) => {
    if (delta !== 0) this.remember();
    this.updateLine(index, (line) => (line.time == null ? line : { ...line, time: line.time + delta }));
    this.setState({ activeLine: index });
  };

  renameLine = (index: number, text: string) => {
    this.remember(`rename ${index}`);
    // Compared with the line as it was before typing began, so nothing is lost on the way.
    const before = this.past[this.past.length - 1].lines[index]?.words ?? [];
    this.updateLine(index, (line) => ({ ...line, text, words: rewriteWords(before, text) }));
  };

  /** Inserts or duplicates below the line at `index`, or removes that line. */
  upsertLine = (index: number, text: string, update?: "insert" | "remove" | "duplicate") => {
    const lines = [...this.state.lines];
    const hasSentinel = lines.length > 0 && lines[lines.length - 1].text === "";
    const body = hasSentinel ? lines.slice(0, -1) : lines;
    const sentinel = hasSentinel ? lines[lines.length - 1] : untimedLine("");

    if (update === "insert") {
      body.splice(index + 1, 0, untimedLine(text));
    } else if (update === "duplicate") {
      if (!body[index]) return;
      body.splice(index + 1, 0, { ...untimedLine(body[index].text), singer: body[index].singer });
    } else if (update === "remove") {
      if (!body[index]) return;
      body.splice(index, 1);
    }
    this.remember();

    const activeLine = Math.min(this.state.activeLine, body.length - 1);
    this.setState({ lines: [...body, sentinel], text: textOfLines([...body, sentinel]), activeLine });
  };

  // --- Word-by-word, holding a button: press when a word starts, release when it ends ---

  /** The word the next press will stamp, or null once the line is done. */
  nextHeldWord = (state = this.state): number | null => {
    const index = state.lines[state.activeLine]?.words.findIndex((w) => w.end == null) ?? -1;
    return index < 0 ? null : index;
  };

  holdStart = (time: number) => {
    const index = this.nextHeldWord();
    if (index == null) return;
    this.remember();
    const { start, end } = wordSpans(this.state.lines[this.state.activeLine].words)[index];
    this.updateWord(index, (w) => ({ ...w, time, end: null }));
    this.setState({ tracker: start + (end - start) / 2 });
  };

  /** Ends the held word; after the line's last word, moves to the next line. */
  holdEnd = (time: number) => {
    const { activeLine, lines } = this.state;
    const index = this.nextHeldWord();
    if (index == null) return;
    const word = lines[activeLine].words[index];
    if (word.time == null) return;
    this.updateWord(index, (w) => ({ ...w, end: time > w.time! ? time : w.time! + 0.05 }));
    this.setState({ tracker: wordSpans(lines[activeLine].words)[index].end });
    if (index === lines[activeLine].words.length - 1) this.advance();
  };

  // --- One word at a time: its timing, and its syllables ---

  /** Moves a word's start or end by `delta` seconds. */
  nudgeWord = (index: number, edge: "time" | "end", delta: number) =>
    this.editWords((words) => nudgeWord(words, index, edge, delta));

  /** Cuts a word into syllables after its first `at` letters. */
  splitWord = (index: number, at: number) => this.editWords((words) => splitWord(words, index, at));

  /** Joins a syllable with the one after it. */
  joinWord = (index: number) => this.editWords((words) => joinWord(words, index));

  private editWords(edit: (words: Word[]) => Word[]) {
    const { activeLine, lines } = this.state;
    const line = lines[activeLine];
    if (!line) return;
    const words = edit(line.words);
    if (words === line.words) return;
    this.remember();
    // The line starts with its first word, wherever that moves to.
    const time = line.time == null ? null : (words[0]?.time ?? line.time);
    const next = { ...line, words, time };
    this.updateLine(activeLine, () => next);
    this.setState({ tracker: trackerFor(next) });
  }

  private updateWord(index: number, update: (word: Word) => Word) {
    this.updateLine(this.state.activeLine, (line) => ({
      ...line,
      words: line.words.map((w, i) => (i === index ? update(w) : w)),
    }));
  }

  /** Moves every stamp by `delta` seconds, for lyrics that are all a little early or late. */
  shiftAll = (delta: number) => {
    this.remember();
    const move = (t: number | null) => (t == null ? null : Math.max(0, Math.round((t + delta) * 1000) / 1000));
    this.setState({
      lines: this.state.lines.map((line) => ({
        ...line,
        time: move(line.time),
        words: line.words.map((w) => ({ ...w, time: move(w.time), end: move(w.end) })),
      })),
    });
  };

  // --- Singers and background vocals ---

  tagSinger = (index: number, singer: string | undefined) => {
    this.remember();
    this.updateLine(index, (line) => ({ ...line, singer }));
  };

  toggleBackground = (index: number) => {
    this.remember();
    this.updateLine(index, (line) => {
      const background = !isBackgroundLine(line);
      return { ...line, words: line.words.map((w) => ({ ...w, background: background || undefined })) };
    });
  };

  renameSinger = (id: string, name: string) => {
    this.remember(`singer ${id}`);
    this.setState({ singers: this.state.singers.map((s) => (s.id === id ? { ...s, name } : s)) });
  };

  private updateLine(index: number, update: (line: Line) => Line) {
    this.setState({ lines: this.state.lines.map((line, i) => (i === index ? update(line) : line)) });
  }

  // Word mode: jump to a line without touching any timestamps. The caller seeks the song.
  goToLine = (index: number) => {
    const { lines } = this.state;
    if (lines.length === 0) return;
    const activeLine = Math.max(0, Math.min(index, lines.length - 1));
    this.group = null;
    this.setState({ activeLine, tracker: trackerFor(lines[activeLine]) });
  };
}
