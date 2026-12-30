import { firstWordTime, type Line, type SyncMode } from "@/lib/lyrics";

const MAX_CUE = 8;

const pad = (n: number, len = 2) => n.toString().padStart(len, "0");

/** `00:01:05,043` */
const srtTime = (seconds: number) => {
  const ms = Math.round(seconds * 1000);
  return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
};

/**
 * Subtitles for lyric videos. Each line shows until the next timed line starts
 * (in word mode, until its last word ends), and never longer than 8 seconds.
 */
export function buildSrt(lines: Line[], mode: SyncMode) {
  const startOf = (line: Line) => (mode === "word" ? (firstWordTime(line) ?? line.time) : line.time);
  const timed = lines
    .filter((line) => startOf(line) != null)
    .map((line) => ({
      text: line.text,
      start: startOf(line)!,
      end: mode === "word" ? (line.words[line.words.length - 1]?.end ?? null) : null,
    }))
    .sort((a, b) => a.start - b.start);

  const cues: string[] = [];
  timed.forEach((cue, i) => {
    if (!cue.text.trim()) return;
    const next = timed[i + 1]?.start ?? null;
    let end = cue.end ?? next ?? cue.start + MAX_CUE;
    if (next != null && end > next) end = next;
    end = Math.min(end, cue.start + MAX_CUE);
    cues.push(`${cues.length + 1}\n${srtTime(cue.start)} --> ${srtTime(end)}\n${cue.text}\n`);
  });
  return cues.join("\n");
}
