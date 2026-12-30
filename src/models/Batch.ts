import { convertLyrics, type BatchFormat } from "@/lib/batch/convert";
import type { SongFile } from "@/lib/batch/folder";
import { factsFromName, matchesFor, queryFor, type SongFacts } from "@/lib/batch/match";
import { zipTexts } from "@/lib/batch/zip";
import {
  lyricsProviders,
  ProviderBusyError,
  type FetchedLyrics,
  type LyricsProvider,
  type LyricsResult,
} from "@/lib/providers";
import { readSongTags, type SongTags } from "@/lib/songTags";
import { Model } from "@/models/Model";

export type BatchStatus =
  | { state: "waiting" }
  | { state: "working" }
  | { state: "saved"; source: string }
  | { state: "review"; options: LyricsResult[] }
  | { state: "missing" }
  | { state: "skipped" }
  | { state: "failed"; error: string };

export interface BatchSong {
  id: number;
  file: SongFile;
  selected: boolean;
  status: BatchStatus;
  /** Known once the song's turn has come and its tags are read. */
  facts?: SongFacts;
}

interface BatchState {
  songs: BatchSong[];
  phase: "choose" | "running" | "paused" | "done";
  format: BatchFormat;
  /** Lyrics waiting to be downloaded as a ZIP, where the browser cannot save beside the songs. */
  ready: number;
  /** Shown while the lyrics servers ask for a break. */
  notice: string | null;
}

const initialState: BatchState = { songs: [], phase: "choose", format: "line", ready: 0, notice: null };

/** What the outside world does; tests stand in for it. */
interface World {
  providers: LyricsProvider[];
  readTags: (file: File) => Promise<SongTags>;
  wait: (ms: number) => Promise<void>;
}

const realWorld: World = {
  providers: lyricsProviders,
  readTags: readSongTags,
  wait: (ms) => new Promise((done) => setTimeout(done, ms)),
};

/** Between songs, so that a big folder does not flood free servers. */
const PAUSE_MS = 400;
const BUSY_WAIT_MS = 30_000;
const BUSY_TRIES = 3;

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Finds and saves lyrics for many songs, one after the other. Only sure matches are saved by
 * themselves; the rest wait for the user to choose.
 */
export class Batch extends Model<BatchState> {
  /** Everything saved so far, for looking at and for the ZIP. */
  private texts = new Map<number, { path: string; content: string; inZip: boolean }>();
  /** Goes up whenever a run must stop, so that one still finishing knows it is over. */
  private run = 0;

  constructor(private world: World = realWorld) {
    super(initialState);
  }

  /** Takes a new set of songs. Those that have lyrics start out unselected. */
  choose = (files: SongFile[]) => {
    this.reset();
    this.setState({
      songs: files.map((file, id) => ({ id, file, selected: !file.hasLyrics, status: { state: "waiting" } })),
    });
  };

  reset = () => {
    this.run++;
    this.texts.clear();
    this.setState({ ...initialState, format: this.state.format });
  };

  setFormat = (format: BatchFormat) => this.setState({ format });

  toggle = (id: number) => this.update(id, (s) => ({ ...s, selected: !s.selected }));

  selectWhere = (selected: (song: BatchSong) => boolean) =>
    this.setState({ songs: this.state.songs.map((s) => ({ ...s, selected: selected(s) })) });

  // --- Running ---

  start = async () => {
    const run = ++this.run;
    // A song an earlier run was still on starts over.
    this.setState({ phase: "running", notice: null, songs: this.unfinished() });
    for (;;) {
      const song = this.state.songs.find((s) => s.selected && s.status.state === "waiting");
      if (!song) break;
      this.setStatus(song.id, { state: "working" });
      const status = await this.process(song, run);
      if (run !== this.run) return;
      this.setStatus(song.id, status);
      if (this.state.phase !== "running") return;
      await this.world.wait(PAUSE_MS);
      if (run !== this.run || this.state.phase !== "running") return;
    }
    this.setState({ phase: "done", notice: null });
  };

  /** Finishes the song it is on, then waits. */
  pause = () => this.setState({ phase: "paused" });

  /** Ends the run early. What is saved stays saved. */
  stop = () => {
    this.run++;
    this.setState({
      phase: "done",
      notice: null,
      songs: this.unfinished(),
    });
  };

  private unfinished = () =>
    this.state.songs.map((s): BatchSong => (s.status.state === "working" ? { ...s, status: { state: "waiting" } } : s));

  retryFailed = () => {
    this.setState({
      songs: this.state.songs.map((s) => (s.status.state === "failed" ? { ...s, status: { state: "waiting" } } : s)),
    });
    return this.start();
  };

  private async process(song: BatchSong, run: number): Promise<BatchStatus> {
    try {
      const facts = song.facts ?? (await this.readFacts(song));
      if (run !== this.run) return song.status;
      this.update(song.id, (s) => ({ ...s, facts }));

      const { results, errors } = await this.search(queryFor(facts), run);
      const { sure, possible } = matchesFor(facts, results);
      for (const result of sure) {
        const fetched = await this.fetch(result, run);
        if (run !== this.run) return song.status;
        // Sure of the song, but these turned out to have no timing: try the next.
        if (fetched && (await this.save(song.id, fetched, facts)))
          return { state: "saved", source: result.credit.source };
      }
      if (possible.length) return { state: "review", options: possible };
      return errors.length ? { state: "failed", error: errors.join(" ") } : { state: "missing" };
    } catch (e) {
      return { state: "failed", error: message(e) };
    }
  }

  private async readFacts(song: BatchSong): Promise<SongFacts> {
    const file = await song.file.getFile();
    const tags = await this.world.readTags(file);
    const named = factsFromName(file.name);
    return {
      title: tags.title?.trim() || named.title,
      artist: tags.artist?.trim() || named.artist,
      album: tags.album?.trim() ?? "",
      duration: tags.duration ?? 0,
    };
  }

  private async search(query: string, run: number) {
    const errors: string[] = [];
    const found = await Promise.all(
      this.world.providers.map((provider) =>
        this.patiently(() => provider.search(query), run).catch((e) => {
          errors.push(message(e));
          return [];
        }),
      ),
    );
    return { results: found.flat(), errors };
  }

  private async fetch(result: LyricsResult, run: number): Promise<FetchedLyrics | null> {
    const provider = this.world.providers.find((p) => p.id === result.provider);
    try {
      return provider ? await this.patiently(() => provider.fetch(result), run) : null;
    } catch {
      return null;
    }
  }

  /** Waits and tries again when a server asks for fewer requests. */
  private async patiently<T>(request: () => Promise<T>, run: number): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await request();
      } catch (e) {
        if (!(e instanceof ProviderBusyError) || attempt >= BUSY_TRIES || run !== this.run) throw e;
        this.setState({ notice: "The lyrics servers are busy. Waiting half a minute…" });
        await this.world.wait(BUSY_WAIT_MS);
        if (run === this.run) this.setState({ notice: null });
      }
    }
  }

  /** False when the lyrics have no timing. */
  private async save(id: number, fetched: FetchedLyrics, facts: SongFacts) {
    const { file } = this.state.songs.find((s) => s.id === id)!;
    const converted = convertLyrics(fetched, facts, this.state.format);
    if (!converted) return false;
    await file.save?.(converted.extension, converted.content);
    this.texts.set(id, {
      path: file.path.replace(/\.[^./]+$/, `.${converted.extension}`),
      content: converted.content,
      inZip: !file.save,
    });
    this.setState({ ready: this.zipped().length });
    return true;
  }

  // --- Review ---

  lookUp = (result: LyricsResult) => this.fetch(result, this.run);

  searchAgain = async (id: number, query: string) => {
    const { results, errors } = await this.search(query, this.run);
    if (!results.length && errors.length) throw new Error(errors.join(" "));
    const facts = this.state.songs.find((s) => s.id === id)?.facts;
    if (!facts) return;
    const { possible } = matchesFor({ ...facts, title: query, artist: "" }, results);
    this.setStatus(id, { state: "review", options: possible });
  };

  /** Saves the lyrics the user picked for a song. */
  accept = async (id: number, result: LyricsResult) => {
    const facts = this.state.songs.find((s) => s.id === id)?.facts;
    const fetched = await this.fetch(result, this.run);
    if (!facts || !fetched) throw new Error("Could not load these lyrics. Try another.");
    if (!(await this.save(id, fetched, facts))) throw new Error("These lyrics have no timing. Try another.");
    this.setStatus(id, { state: "saved", source: result.credit.source });
  };

  skip = (id: number) => this.setStatus(id, { state: "skipped" });

  /** The lyrics saved for a song, as they are in its file. */
  savedText = (id: number) => this.texts.get(id)?.content;

  private zipped = () => [...this.texts.values()].filter((t) => t.inZip);

  zip = () => zipTexts(this.zipped());

  private setStatus(id: number, status: BatchStatus) {
    this.update(id, (s) => ({ ...s, status }));
  }

  private update(id: number, change: (song: BatchSong) => BatchSong) {
    this.setState({ songs: this.state.songs.map((s) => (s.id === id ? change(s) : s)) });
  }
}
