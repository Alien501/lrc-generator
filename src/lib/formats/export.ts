import type { Line, Singer, SyncMode } from "@/lib/lyrics";
import { buildLrc, type LrcMeta } from "@/lib/formats/lrc";
import { buildSrt } from "@/lib/formats/srt";
import { buildTtml } from "@/lib/formats/ttml";

export type ExportFormat = "lrc" | "ttml" | "srt";

export const EXPORT_FORMATS: { id: ExportFormat; label: string; about: string }[] = [
  { id: "lrc", label: "LRC", about: "Works in most music players." },
  {
    id: "ttml",
    label: "TTML",
    about: "The Apple Music / Better Lyrics format. Keeps singers, background vocals and syllables.",
  },
  {
    id: "srt",
    label: "SRT",
    about: "Subtitles for lyric videos: each line stays on screen until the next one starts.",
  },
];

export interface LyricsDocument {
  lines: Line[];
  mode: SyncMode;
  singers: Singer[];
}

export function renderLyrics(format: ExportFormat, doc: LyricsDocument, meta: LrcMeta, duration?: number) {
  switch (format) {
    case "lrc":
      return buildLrc(doc.lines, doc.mode, meta);
    case "ttml":
      return buildTtml(doc.lines, doc.mode, { singers: doc.singers, duration });
    case "srt":
      return buildSrt(doc.lines, doc.mode);
  }
}

export const mimeTypeOf = (format: ExportFormat) =>
  format === "ttml" ? "application/ttml+xml;charset=utf-8" : "text/plain;charset=utf-8";
