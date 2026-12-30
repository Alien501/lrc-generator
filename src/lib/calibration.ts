/** A metronome to tap along with: `countIn` accented clicks to find the beat, then the ones that count. */
export interface ClickTrack {
  interval: number;
  countIn: number;
  clicks: number;
  leadIn: number;
}

export const CLICK_TRACK: ClickTrack = { interval: 0.6, countIn: 4, clicks: 16, leadIn: 1 };

export const clickTimes = (t: ClickTrack) => Array.from({ length: t.clicks }, (_, i) => t.leadIn + i * t.interval);

export const trackDuration = (t: ClickTrack) => t.leadIn + t.clicks * t.interval + 0.5;

/** 16-bit mono PCM WAV: a short decaying tone per click, higher for the count-in. */
export function clickTrackWav(t: ClickTrack, sampleRate = 44100): Uint8Array {
  const samples = new Int16Array(Math.ceil(trackDuration(t) * sampleRate));
  const length = Math.round(0.035 * sampleRate);
  clickTimes(t).forEach((start, i) => {
    const pitch = i < t.countIn ? 1500 : 1000;
    const first = Math.round(start * sampleRate);
    for (let n = 0; n < length && first + n < samples.length; n++) {
      const time = n / sampleRate;
      samples[first + n] = Math.round(Math.sin(2 * Math.PI * pitch * time) * Math.exp(-time * 90) * 30000);
    }
  });

  const data = new Uint8Array(samples.buffer);
  const header = new DataView(new ArrayBuffer(44));
  const text = (offset: number, value: string) =>
    [...value].forEach((c, i) => header.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF");
  header.setUint32(4, 36 + data.length, true);
  text(8, "WAVE");
  text(12, "fmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  text(36, "data");
  header.setUint32(40, data.length, true);

  const wav = new Uint8Array(44 + data.length);
  wav.set(new Uint8Array(header.buffer), 0);
  wav.set(data, 44);
  return wav;
}

export interface CalibrationResult {
  /** How late taps land, on average (median). Positive means late. */
  offsetMs: number;
  /** How much taps wander around that; small means a trustworthy result. */
  spreadMs: number;
  taps: number;
}

export const MINIMUM_TAPS = 6;

export const isReliable = (r: CalibrationResult) => r.taps >= MINIMUM_TAPS && r.spreadMs <= 60;

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Matches each tap to the nearest beat after the count-in and takes the median delay,
 * so a stray or missed tap does not skew the result.
 */
export function measureTaps(t: ClickTrack, tapTimes: number[]): CalibrationResult | null {
  const beats = clickTimes(t).slice(t.countIn);
  const delays = tapTimes
    .map((tap) => tap - beats.reduce((a, b) => (Math.abs(tap - a) <= Math.abs(tap - b) ? a : b)))
    .filter((delay) => Math.abs(delay) < t.interval / 2);
  if (delays.length < MINIMUM_TAPS) return null;

  const offset = median(delays);
  return {
    offsetMs: Math.round(offset * 1000),
    spreadMs: Math.round(median(delays.map((d) => Math.abs(d - offset))) * 1000),
    taps: delays.length,
  };
}
