import { renderLyrics } from "@/lib/formats/export";
import { parseLyrics } from "@/lib/formats/parse";
import { firstWordTime } from "@/lib/lyrics";
import type { FetchedLyrics } from "@/lib/providers";
import { formatClock } from "@/lib/time";
import type { SongFacts } from "@/lib/batch/match";

export type BatchFormat = "line" | "word" | "ttml";

export const BATCH_FORMATS: { id: BatchFormat; label: string; about: string }[] = [
  { id: "line", label: "LRC", about: "Line by line. Works in every player that shows lyrics." },
  {
    id: "word",
    label: "LRC, word by word",
    about: "Words light up one by one where the lyrics have it. Some players show the word times as text.",
  },
  {
    id: "ttml",
    label: "TTML",
    about: "Apple Music style. Keeps singers, background vocals and syllables, for players that read it.",
  },
];

/** Downloaded lyrics in the chosen format, credited to where they came from. Null when they are not timed. */
export function convertLyrics(fetched: FetchedLyrics, song: SongFacts, format: BatchFormat) {
  const parsed = parseLyrics(fetched.content);
  if (!parsed.isSynced) return null;
  if (format === "ttml" && fetched.extension === "ttml") return { extension: "ttml", content: fetched.content };

  const mode = format === "line" ? "line" : parsed.mode;
  const lines = parsed.lines.map((line) => ({ ...line, time: line.time ?? firstWordTime(line) }));
  const extension = format === "ttml" ? "ttml" : "lrc";
  const { source, contributor } = fetched.credit;
  const content = renderLyrics(
    extension,
    { lines, mode, singers: parsed.singers },
    {
      title: song.title,
      artist: song.artist,
      album: song.album,
      lyricist: "",
      length: song.duration ? formatClock(song.duration) : "",
      by: contributor ? `${source}, by ${contributor}` : source,
    },
    song.duration || undefined,
  );
  return { extension, content };
}
