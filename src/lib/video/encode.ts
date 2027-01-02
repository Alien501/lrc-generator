import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { drawVideoFrame, makeBackdrop, VIDEO_SIZES, type VideoScene } from "./frame";

const FPS = 30;
const AUDIO_RATE = 48000;
const VIDEO_CODEC = "avc1.640028";
const AUDIO_CODEC = "mp4a.40.2";
/** The part fades in and out this long, so it doesn't start or stop with a click. */
const FADE = 0.4;

export interface VideoJob {
  scene: VideoScene;
  song: Blob;
  /** Seconds into the song. */
  start: number;
  end: number;
  onProgress: (share: number) => void;
  signal: AbortSignal;
}

/**
 * Whether this browser can make an MP4 with H.264 and AAC on its own, the pair every app that plays videos takes.
 * Chrome and Edge can; Firefox has no AAC encoder, and older Safari none at all.
 */
export async function canMakeVideos() {
  if (!("VideoEncoder" in globalThis) || !("AudioEncoder" in globalThis)) return false;
  const [video, audio] = await Promise.all([
    VideoEncoder.isConfigSupported(videoConfig(1080, 1920)),
    AudioEncoder.isConfigSupported(audioConfig(2)),
  ]);
  return !!video.supported && !!audio.supported;
}

const videoConfig = (width: number, height: number): VideoEncoderConfig => ({
  codec: VIDEO_CODEC,
  width,
  height,
  bitrate: 8_000_000,
  framerate: FPS,
});

const audioConfig = (channels: number): AudioEncoderConfig => ({
  codec: AUDIO_CODEC,
  sampleRate: AUDIO_RATE,
  numberOfChannels: channels,
  bitrate: 192_000,
});

/** Draws every frame, encodes it with the song's audio for that part, and returns the MP4. */
export async function makeVideo({ scene, song, start, end, onProgress, signal }: VideoJob): Promise<Blob> {
  const { width, height } = VIDEO_SIZES[scene.shape];
  const audio = await new OfflineAudioContext(2, 1, AUDIO_RATE).decodeAudioData(await song.arrayBuffer());
  const channels = Math.min(2, audio.numberOfChannels);

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: "avc", width, height, frameRate: FPS },
    audio: { codec: "aac", sampleRate: AUDIO_RATE, numberOfChannels: channels },
    fastStart: "in-memory",
  });
  let failure: unknown = null;
  const fail = (error: unknown) => (failure ??= error);
  const video = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: fail });
  video.configure(videoConfig(width, height));
  const sound = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: fail });
  sound.configure(audioConfig(channels));

  try {
    encodeAudio(sound, audio, channels, start, end);

    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d")!;
    const backdrop = makeBackdrop(scene);
    const frames = Math.ceil((end - start) * FPS);
    for (let i = 0; i < frames; i++) {
      if (signal.aborted) throw new DOMException("Stopped", "AbortError");
      if (failure) throw failure;
      drawVideoFrame(ctx, scene, backdrop, start + i / FPS);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      video.encode(frame, { keyFrame: i % (FPS * 2) === 0 });
      frame.close();
      // Let the encoder catch up, and the page breathe, instead of queueing hundreds of frames.
      while (video.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0));
      if (i % 10 === 0) {
        onProgress(i / frames);
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    await Promise.all([video.flush(), sound.flush()]);
    if (failure) throw failure;
    muxer.finalize();
    onProgress(1);
    return new Blob([muxer.target.buffer], { type: "video/mp4" });
  } finally {
    if (video.state !== "closed") video.close();
    if (sound.state !== "closed") sound.close();
  }
}

function encodeAudio(encoder: AudioEncoder, audio: AudioBuffer, channels: number, start: number, end: number) {
  const from = Math.round(start * AUDIO_RATE);
  const to = Math.min(audio.length, Math.round(end * AUDIO_RATE));
  const fade = FADE * AUDIO_RATE;
  const chunk = 1024 * 8;
  for (let at = from; at < to; at += chunk) {
    const frames = Math.min(chunk, to - at);
    const planar = new Float32Array(frames * channels);
    for (let c = 0; c < channels; c++) {
      const source = audio.getChannelData(c);
      for (let i = 0; i < frames; i++) {
        const n = at + i;
        const gain = Math.min(1, (n - from) / fade, (to - n) / fade);
        planar[c * frames + i] = source[n] * Math.max(0, gain);
      }
    }
    const data = new AudioData({
      format: "f32-planar",
      sampleRate: AUDIO_RATE,
      numberOfFrames: frames,
      numberOfChannels: channels,
      timestamp: Math.round(((at - from) * 1e6) / AUDIO_RATE),
      data: planar,
    });
    encoder.encode(data);
    data.close();
  }
}
