import type { HeardWord } from "./align";

/** The few functions of TinyASR's C API (include/tinyasr.h) that auto-sync uses, as public/speech.wasm exports them. */
interface Speech {
  memory: WebAssembly.Memory;
  speech_alloc(n: number): number;
  speech_free(p: number, n: number): void;
  tinyasr_load(
    asr: number,
    asrLength: number,
    vad: number,
    vadLength: number,
    error: number,
    errorLength: number,
  ): number;
  tinyasr_free(models: number): void;
  tinyasr_file_new(models: number, language: number, beam: number, error: number, errorLength: number): number;
  tinyasr_file_set_context(file: number, title: number, description: number, caption: number, score: number): void;
  tinyasr_file_push(file: number, pcm: number, samples: number): void;
  tinyasr_file_finish(file: number): void;
  tinyasr_file_next(file: number): number;
  tinyasr_file_free(file: number): void;
}

export interface Recognition {
  /** The compiled public/speech.wasm. */
  wasm: WebAssembly.Module;
  /** The unpacked language model and voice detection files. */
  model: Uint8Array;
  voiceDetection: Uint8Array;
  language: string;
  /** Lyrics the song is known to have: the model leans towards their words where it is unsure. */
  hint: string;
  /** Mono, 16 kHz. */
  audio: Float32Array;
  onProgress?: (share: number) => void;
}

const SECOND = 16000;

/** Everything the model heard in the song, in one go. Blocks, so run it in a worker. */
export function recognize({
  wasm,
  model,
  voiceDetection,
  language,
  hint,
  audio,
  onProgress,
}: Recognition): HeardWord[] {
  const speech = new WebAssembly.Instance(wasm).exports as unknown as Speech;
  const held: [number, number][] = [];
  const put = (bytes: Uint8Array) => {
    const p = speech.speech_alloc(bytes.length);
    new Uint8Array(speech.memory.buffer, p, bytes.length).set(bytes);
    held.push([p, bytes.length]);
    return p;
  };
  const text = (s: string) => put(new TextEncoder().encode(`${s}\0`));
  const read = (p: number) => {
    const bytes = new Uint8Array(speech.memory.buffer, p);
    return new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(0)));
  };
  const error = put(new Uint8Array(512));

  let models = 0;
  let file = 0;
  try {
    models = speech.tinyasr_load(put(model), model.length, put(voiceDetection), voiceDetection.length, error, 512);
    if (!models) throw new Error(`The speech model could not be loaded: ${read(error)}`);
    // Beam 1 (greedy) is what was measured: as accurate as the default 4 on songs, and faster.
    file = speech.tinyasr_file_new(models, text(language), 1, error, 512);
    if (!file) throw new Error(read(error));
    if (hint.trim()) speech.tinyasr_file_set_context(file, 0, text(hint), 0, 0);

    const words: HeardWord[] = [];
    const drain = () => {
      for (let next = speech.tinyasr_file_next(file); next; next = speech.tinyasr_file_next(file)) {
        words.push(...(JSON.parse(read(next)) as HeardWord[]).map(({ text, start, end }) => ({ text, start, end })));
      }
    };
    const pcm = speech.speech_alloc(SECOND * 4);
    held.push([pcm, SECOND * 4]);
    for (let at = 0; at < audio.length; at += SECOND) {
      const chunk = audio.subarray(at, at + SECOND);
      new Float32Array(speech.memory.buffer, pcm, chunk.length).set(chunk);
      speech.tinyasr_file_push(file, pcm, chunk.length);
      drain();
      onProgress?.(Math.min(1, (at + chunk.length) / audio.length));
    }
    speech.tinyasr_file_finish(file);
    drain();
    return words;
  } finally {
    if (file) speech.tinyasr_file_free(file);
    if (models) speech.tinyasr_free(models);
    for (const [p, n] of held) speech.speech_free(p, n);
  }
}
