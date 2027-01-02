const RATE = 16000;

/**
 * The song as the speech model reads it: mono, 16 kHz, bass under 200 Hz cut (it hears voices better without the
 * kick drum) and brought up to full level, the same as the Android app does.
 */
export async function decodeForSpeech(file: Blob): Promise<Float32Array> {
  // Decoding in a 16 kHz context resamples too, with the browser's own filter.
  const decoded = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer());
  const context = new OfflineAudioContext(1, decoded.length, RATE);
  const source = new AudioBufferSourceNode(context, { buffer: decoded });
  const bass = new BiquadFilterNode(context, { type: "highpass", frequency: 200, Q: Math.SQRT1_2 });
  source.connect(bass).connect(context.destination);
  source.start();
  const samples = (await context.startRendering()).getChannelData(0);

  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const gain = peak > 0 ? Math.min(20, 0.9 / peak) : 1;
  for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  return samples;
}
