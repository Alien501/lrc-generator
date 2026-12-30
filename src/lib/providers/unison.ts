import { decodeEntities, getJson } from "@/lib/providers/remote";
import type { LyricsProvider, ResultTiming } from "@/lib/providers/types";

const HOST = "https://unison.betterlyrics.org";

interface Row {
  id: number;
  videoId?: string | null;
  song?: string;
  artist?: string;
  album?: string;
  duration?: number;
  syncType?: string;
  submitter?: { keyId?: string; displayName?: string };
}

const timingOf = (syncType?: string): ResultTiming =>
  syncType === "richsync" ? "word" : syncType === "linesync" ? "line" : "plain";

/**
 * Unison, Better Lyrics' community database. Its license asks that both Unison and the person
 * who submitted the lyrics are credited next to them.
 */
export function unison(): LyricsProvider {
  return {
    id: "unison",
    async search(query) {
      const body = await getJson<{ data?: Row[] }>(`${HOST}/lyrics/search?q=${encodeURIComponent(query)}`, "Unison");
      return (body?.data ?? []).map((row) => ({
        provider: "unison",
        id: String(row.id),
        title: decodeEntities(row.song),
        artist: decodeEntities(row.artist),
        album: decodeEntities(row.album),
        duration: row.duration,
        timing: timingOf(row.syncType),
        credit: {
          source: "Lyrics from Unison",
          url: row.videoId ? `${HOST}/song/${row.videoId}` : HOST,
          contributor: row.submitter?.displayName,
          contributorUrl: row.submitter?.keyId ? `${HOST}/curator/${row.submitter.keyId}` : undefined,
        },
      }));
    },
    async fetch(result) {
      const body = await getJson<{ data?: { lyrics?: string; format?: string } }>(
        `${HOST}/lyrics/${result.id}`,
        "Unison",
      );
      const content = body?.data?.lyrics;
      if (!content?.trim()) throw new Error("Unison has no lyrics for this.");
      const format = body?.data?.format;
      return {
        content,
        extension: format === "ttml" ? "ttml" : format === "lrc" ? "lrc" : "txt",
        credit: result.credit,
      };
    },
  };
}
