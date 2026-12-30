import { firstWordTime, type Line } from "@/lib/lyrics";

const DEFAULT_WORD_DURATION = 0.3;
const MIN_WORD_DURATION = 0.05;

export interface WordTiming {
  start: number;
  end: number;
}

/**
 * Fills the gaps in a line's word stamps so every word can be animated during playback:
 * a word without a start begins where the previous one ended; without an end, it runs to the next stamp.
 */
export function resolveWordTimings(line: Line): WordTiming[] {
  const lineStart = line.time ?? firstWordTime(line) ?? 0;
  const out: WordTiming[] = [];
  line.words.forEach((word, i) => {
    const start = word.time ?? out[i - 1]?.end ?? lineStart;
    const nextStamp = line.words.slice(i + 1).find((w) => w.time != null)?.time ?? null;
    const end = word.end ?? nextStamp ?? start + DEFAULT_WORD_DURATION;
    out.push({ start, end: Math.max(end, start + MIN_WORD_DURATION) });
  });
  return out;
}
