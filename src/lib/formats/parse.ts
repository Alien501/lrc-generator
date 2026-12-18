import { parseLrc } from "./lrc";
import type { ParsedLyrics } from "./plain";
import { looksLikeTtml, parseTtml } from "./ttml";

export { parsePlain, textOfLines, type ParsedLyrics } from "./plain";

/** Reads TTML, LRC (with or without word timing) or plain text, whichever `content` is. */
export const parseLyrics = (content: string): ParsedLyrics =>
  looksLikeTtml(content) ? parseTtml(content) : parseLrc(content);

export const hasTimestamps = (content: string) => parseLyrics(content).isSynced;
