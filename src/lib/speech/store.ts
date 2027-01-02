import { modelUrl, type SpeechModel } from "./catalog";

/** Downloaded models live in the browser's Cache Storage, unpacked, under their download address. */
const CACHE = "speech-models";

/** The downloaded models, by file, with their unpacked size. */
export async function installedModels(): Promise<Map<string, number>> {
  if (!("caches" in globalThis)) return new Map();
  const cache = await caches.open(CACHE);
  const installed = new Map<string, number>();
  for (const request of await cache.keys()) {
    const response = await cache.match(request);
    installed.set(request.url.split("/").pop()!, Number(response?.headers.get("content-length") ?? 0));
  }
  return installed;
}

/** Downloads, checks and unpacks one model, reporting the share downloaded. */
export async function downloadModel(model: SpeechModel, onProgress: (share: number) => void, signal: AbortSignal) {
  const response = await fetch(modelUrl(model), { signal });
  if (!response.ok || !response.body) throw new Error(`The download failed (${response.status}).`);
  const chunks: Uint8Array[] = [];
  let received = 0;
  const reader = response.body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    chunks.push(part.value);
    received += part.value.length;
    onProgress(Math.min(1, received / model.size));
  }
  const packed = new Blob(chunks as BlobPart[]);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await packed.arrayBuffer()));
  if ([...digest].map((b) => b.toString(16).padStart(2, "0")).join("") !== model.sha256) {
    throw new Error("The download was damaged. Try again.");
  }
  const unpacked = await new Response(packed.stream().pipeThrough(new DecompressionStream("gzip"))).blob();
  const cache = await caches.open(CACHE);
  await cache.put(modelUrl(model), new Response(unpacked, { headers: { "content-length": String(unpacked.size) } }));
}

export async function readModel(model: SpeechModel): Promise<Uint8Array | null> {
  const response = await (await caches.open(CACHE)).match(modelUrl(model));
  return response ? new Uint8Array(await response.arrayBuffer()) : null;
}

export async function deleteModel(model: SpeechModel) {
  await (await caches.open(CACHE)).delete(modelUrl(model));
}
