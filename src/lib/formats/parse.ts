import { parseLrc } from "@/lib/formats/lrc";
import type { ParsedLyrics } from "@/lib/formats/plain";
import { looksLikeTtml, parseTtml } from "@/lib/formats/ttml";

export { parsePlain, textOfLines, type ParsedLyrics } from "@/lib/formats/plain";

/** Reads TTML, LRC (with or without word timing) or plain text, whichever `content` is. */
export const parseLyrics = (content: string): ParsedLyrics =>
  looksLikeTtml(content) ? parseTtml(content) : parseLrc(content);
