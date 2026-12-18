import { parseLyrics, parsePlain, textOfLines } from "@/lib/formats/parse";
import {
  DEFAULT_SINGERS,
  firstWordTime,
  isBackgroundLine,
  untimedLine,
  wordSpans,
  wordsOf,
  type Line,
  type Singer,
  type SyncMode,
  type Word,
} from "@/lib/lyrics";
import type { FetchedLyrics, LyricsCredit } from "@/lib/providers/types";
import { Model } from "./Model";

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
}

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
};

export class Lyrics extends Model<LyricsState> {
  constructor() {
    super(initialState);
  }

  get hasText() {
    return this.state.text.trim() !== "";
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
    this.setState({ ...initialState });
  };

  setText = (text: string) => {
    this.setState({
      text,
      lines: parsePlain(text),
      activeLine: startLine(this.state.mode),
      tracker: 0,
    });
  };

  setMode = (mode: SyncMode) => {
    this.setState({ mode, activeLine: startLine(mode), tracker: 0 });
  };

  reset = () => this.setState(initialState);

  // --- Line-by-line ---

  // Moves to the next line and stamps its start time.
  next = (time: number) => {
    const { activeLine, lines } = this.state;
    if (activeLine >= lines.length - 1) return;
    const target = activeLine + 1;
    this.updateLine(target, (line) => ({ ...line, time }));
    this.setState({ activeLine: target });
  };

  // Un-stamps the current line and steps back.
  prev = () => {
    const { activeLine } = this.state;
    if (activeLine < 0) return;
    this.updateLine(activeLine, (line) => ({ ...line, time: null }));
    this.setState({ activeLine: activeLine - 1 });
  };

  getLineSiblings = (index: number): { prev: Line | null; next: Line | null } | null => {
    const { lines } = this.state;
    if (index < 0 || index > lines.length - 1) return null;
    const real = (l: Line | undefined) => (l && l.text !== "" ? l : null);
    return { prev: real(lines[index - 1]), next: real(lines[index + 1]) };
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
    this.setState({ editCardIndex: idx });
  };

  // --- Word-by-word ---

  // Moves the tracker to `pos`: words it enters get a start, words it leaves get an end.
  // Moving back clears stamps past the tracker, so a part can simply be re-slid.
  track = (pos: number, time: number) => {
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

  resetWordByWord = () => {
    const words = this.state.lines[this.state.activeLine]?.words ?? [];
    if (!words.some((w) => w.time != null || w.end != null)) return;
    this.updateLine(this.state.activeLine, (line) => ({
      ...line,
      words: line.words.map((word) => ({ ...word, time: null, end: null })),
    }));
    this.setState({ tracker: 0 });
  };

  // Called when the tracker is released: advances once the whole line has been slid through.
  finishTrack = () => {
    const { activeLine, lines } = this.state;
    const words = lines[activeLine]?.words ?? [];
    if (words[words.length - 1]?.end == null || activeLine >= lines.length - 1) return;
    this.setState({ activeLine: activeLine + 1, tracker: 0 });
  };

  /** Shifts a stamped line by `delta` seconds and makes it active. */
  adjustLine = (index: number, delta: number) => {
    this.updateLine(index, (line) => (line.time == null ? line : { ...line, time: line.time + delta }));
    this.setState({ activeLine: index });
  };

  renameLine = (index: number, text: string) => {
    this.updateLine(index, (line) => ({
      ...line,
      text,
      words: wordsOf(text).map((w) => ({ ...w, background: isBackgroundLine(line) || undefined })),
    }));
  };

  /** Inserts, duplicates or removes the line below `index`. */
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
      if (index + 1 < body.length) body.splice(index + 1, 1);
    }

    this.setState({ lines: [...body, sentinel], text: textOfLines([...body, sentinel]) });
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
    if (index === lines[activeLine].words.length - 1 && activeLine < lines.length - 1) {
      this.setState({ activeLine: activeLine + 1, tracker: 0 });
    }
  };

  /** Clears the last stamped word, stepping back to the previous line when this one has none. */
  undoHold = () => {
    const { activeLine, lines } = this.state;
    const words = lines[activeLine]?.words ?? [];
    const last = words.map((w) => w.time != null).lastIndexOf(true);
    if (last < 0) {
      if (activeLine === 0) return;
      this.setState({ activeLine: activeLine - 1 });
      if (lines[activeLine - 1].words.some((w) => w.time != null)) this.undoHold();
      return;
    }
    this.updateWord(last, (w) => ({ ...w, time: null, end: null }));
    this.setState({ tracker: wordSpans(words)[last].start });
  };

  private updateWord(index: number, update: (word: Word) => Word) {
    this.updateLine(this.state.activeLine, (line) => ({
      ...line,
      words: line.words.map((w, i) => (i === index ? update(w) : w)),
    }));
  }

  /** Moves every stamp by `delta` seconds, for lyrics that are all a little early or late. */
  shiftAll = (delta: number) => {
    const move = (t: number | null) => (t == null ? null : Math.max(0, t + delta));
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
    this.updateLine(index, (line) => ({ ...line, singer }));
  };

  toggleBackground = (index: number) => {
    this.updateLine(index, (line) => {
      const background = !isBackgroundLine(line);
      return { ...line, words: line.words.map((w) => ({ ...w, background: background || undefined })) };
    });
  };

  renameSinger = (id: string, name: string) => {
    this.setState({ singers: this.state.singers.map((s) => (s.id === id ? { ...s, name } : s)) });
  };

  private updateLine(index: number, update: (line: Line) => Line) {
    this.setState({ lines: this.state.lines.map((line, i) => (i === index ? update(line) : line)) });
  }

  // Word mode: jump to a line without touching any timestamps. The caller seeks the song.
  goToLine = (index: number) => {
    const { lines } = this.state;
    if (lines.length === 0) return;
    this.setState({ activeLine: Math.max(0, Math.min(index, lines.length - 1)), tracker: 0 });
  };
}
