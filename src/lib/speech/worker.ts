/// <reference lib="webworker" />
import { recognize, type Recognition } from "./recognize";

export type Job = Omit<Recognition, "wasm" | "onProgress">;
export type Reply = { progress: number } | { words: import("./align").HeardWord[] } | { error: string };

// Listening takes a while and blocks, so it runs here, off the page's thread.
self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const reply = (message: Reply) => self.postMessage(message);
  try {
    const wasm = await WebAssembly.compileStreaming(fetch("/speech.wasm"));
    reply({ words: recognize({ ...data, wasm, onProgress: (progress) => reply({ progress }) }) });
  } catch (error) {
    reply({ error: error instanceof Error ? error.message : String(error) });
  }
};
