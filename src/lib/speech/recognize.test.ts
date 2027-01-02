import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { recognize } from "./recognize";

// The models are too big for the repo: point SPEECH_MODELS at a folder with en-ru-uk.tzf and silero_vad.onnx to run.
const models = process.env.SPEECH_MODELS;

describe.skipIf(!models)("recognize", () => {
  it("hears words in a recording, with their times", () => {
    const wasm = new WebAssembly.Module(readFileSync(join(__dirname, "../../../public/speech.wasm")));
    const raw = readFileSync(join(models!, "sample.f32"));
    const audio = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
    const started = performance.now();
    const words = recognize({
      wasm,
      model: readFileSync(join(models!, "en-ru-uk.tzf")),
      voiceDetection: readFileSync(join(models!, "silero_vad.onnx")),
      language: "en",
      hint: "",
      audio,
    });
    console.log(
      `${(audio.length / 16000).toFixed(0)} s in ${((performance.now() - started) / 1000).toFixed(1)} s:`,
      words
        .slice(0, 12)
        .map((w) => w.text)
        .join(" "),
    );
    expect(words.length).toBeGreaterThan(10);
    expect(words.every((w) => w.end >= w.start)).toBe(true);
  });
});
