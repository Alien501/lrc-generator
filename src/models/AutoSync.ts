import { alignLines, confidenceOf, type LineTimes } from "@/lib/speech/align";
import { decodeForSpeech } from "@/lib/speech/audio";
import { VOICE_DETECTION, type SpeechLanguage, type SpeechModel } from "@/lib/speech/catalog";
import { draftLyrics } from "@/lib/speech/draft";
import { deleteModel, downloadModel, installedModels, readModel } from "@/lib/speech/store";
import type { Job, Reply } from "@/lib/speech/worker";
import type { Lyrics } from "@/models/Lyrics";
import { Model } from "@/models/Model";
import type { Song } from "@/models/Song";

export type AutoSyncPhase =
  | { kind: "ready" }
  /** 0 while the song is being decoded. */
  | { kind: "listening"; progress: number }
  /** Lines timed from words it heard, of all sung lines; the others were placed between them. */
  | { kind: "done"; heard: number; lines: number }
  /** There were no lyrics, so it wrote them. */
  | { kind: "wrote"; lines: number }
  /** It heard too little for the times to be worth more than guesses, so nothing was changed unless asked. */
  | { kind: "too-little"; result: LineTimes }
  | { kind: "failed"; message: string };

interface AutoSyncState {
  phase: AutoSyncPhase;
  /** Downloaded models by file, with their size. */
  installed: Map<string, number>;
  /** Download progress from 0 to 1, by file. */
  downloading: Record<string, number>;
  /** Why a download failed, by file. */
  failed: Record<string, string>;
}

/**
 * Below this share of lines heard, most times would be guesses: measured on 20 English songs, the rest lands within
 * 2 seconds for about 8 lines in 10 above it, and far fewer below. The same as the Android app.
 */
export const ENOUGH_HEARD = 0.5;

/** Listens to the song and times its lines from what it hears, or, with no lyrics yet, writes them. */
export class AutoSync extends Model<AutoSyncState> {
  private worker: Worker | null = null;
  private downloads = new Map<string, AbortController>();

  constructor(
    private song: Song,
    private lyrics: Lyrics,
  ) {
    super({ phase: { kind: "ready" }, installed: new Map(), downloading: {}, failed: {} });
  }

  refresh = async () => this.setState({ installed: await installedModels() });

  /** A language pack is no use without voice detection, so that comes along with the first one. */
  download = (model: SpeechModel) => {
    if (!this.state.installed.has(VOICE_DETECTION.file)) this.fetchModel(VOICE_DETECTION);
    this.fetchModel(model);
  };

  private async fetchModel(model: SpeechModel) {
    if (this.downloads.has(model.file)) return;
    const controller = new AbortController();
    this.downloads.set(model.file, controller);
    const progress = (share: number) =>
      this.setState({ downloading: { ...this.state.downloading, [model.file]: share } });
    this.setState({ failed: without(this.state.failed, model.file) });
    progress(0);
    try {
      await downloadModel(model, progress, controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) {
        const message = downloadError(error);
        this.setState({ failed: { ...this.state.failed, [model.file]: message } });
      }
    } finally {
      this.downloads.delete(model.file);
      this.setState({ downloading: without(this.state.downloading, model.file) });
      await this.refresh();
    }
  }

  cancelDownload = (model: SpeechModel) => this.downloads.get(model.file)?.abort();

  remove = async (model: SpeechModel) => {
    await deleteModel(model);
    await this.refresh();
  };

  start = async (language: SpeechLanguage) => {
    const file = this.song.getState().file;
    const { lines, text } = this.lyrics.getState();
    const writing = !text.trim();
    this.setState({ phase: { kind: "listening", progress: 0 } });
    try {
      const [audio, model, voiceDetection] = await Promise.all([
        decodeForSpeech(file!),
        readModel(language.model),
        readModel(VOICE_DETECTION),
      ]);
      if (this.state.phase.kind !== "listening") return;
      if (!model || !voiceDetection) throw new Error("Download the language first.");

      const worker = new Worker(new URL("../lib/speech/worker.ts", import.meta.url), { type: "module" });
      this.worker = worker;
      const job: Job = { model, voiceDetection, audio, language: language.code, hint: writing ? "" : text };
      worker.postMessage(job, [audio.buffer, model.buffer, voiceDetection.buffer]);
      const words = await new Promise<Extract<Reply, { words: unknown }>["words"]>((resolve, reject) => {
        worker.onmessage = ({ data }: MessageEvent<Reply>) => {
          if ("progress" in data)
            this.setState({ phase: { kind: "listening", progress: Math.max(0.01, data.progress) } });
          else if ("words" in data) resolve(data.words);
          else reject(new Error(data.error));
        };
        worker.onerror = (event) => reject(new Error(event.message));
      });
      this.stopWorker();

      if (writing) {
        const draft = draftLyrics(words);
        if (draft.length === 0) {
          this.fail("It didn't hear any singing it could write down. Fetch the lyrics or type them.");
          return;
        }
        this.lyrics.useDraft(draft);
        this.setState({ phase: { kind: "wrote", lines: draft.length } });
        return;
      }
      const result = alignLines(
        lines.map((l) => l.words.map((w) => w.text)),
        words,
      );
      if (confidenceOf(result) < ENOUGH_HEARD) this.setState({ phase: { kind: "too-little", result } });
      else this.keep(result);
    } catch (error) {
      if (this.state.phase.kind !== "listening") return;
      console.error(error);
      this.fail("Couldn't listen to this song. Sync it by hand instead.");
    } finally {
      this.stopWorker();
    }
  };

  /** Keeps the times it found though it heard too little: the heard lines are often right. */
  useAnyway = () => {
    const { phase } = this.state;
    if (phase.kind === "too-little") this.keep(phase.result);
  };

  cancel = () => {
    this.stopWorker();
    this.setState({ phase: { kind: "ready" } });
  };

  /** Back to the start for the next time the dialog opens. */
  close = () => {
    if (this.state.phase.kind === "listening") this.cancel();
    else this.setState({ phase: { kind: "ready" } });
  };

  /** Word times when syncing word by word, line times otherwise. */
  private keep(result: LineTimes) {
    if (this.lyrics.getState().mode === "word") this.lyrics.useWordTimes(result.words);
    else this.lyrics.useLineTimes(result.times);
    const lines = result.times.filter((t) => t != null).length;
    this.setState({ phase: { kind: "done", heard: result.heard.size, lines } });
  }

  private fail(message: string) {
    this.setState({ phase: { kind: "failed", message } });
  }

  private stopWorker() {
    this.worker?.terminate();
    this.worker = null;
  }
}

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  const copy = { ...record };
  delete copy[key];
  return copy;
}

/** What went wrong with a download, in words: the browser's own messages are for developers. */
function downloadError(error: unknown) {
  if (!("caches" in globalThis)) return "This browser can't keep downloads. Try a window that isn't private.";
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return "Not enough space in this browser. Delete a language in Settings, then try again.";
  }
  if (error instanceof TypeError) return "No connection. Try again.";
  // Ours already say what to do: see lib/speech/store.ts.
  return error instanceof Error && /download/i.test(error.message) ? error.message : "The download failed. Try again.";
}
