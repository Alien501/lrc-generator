import { CLIENT_NAME, decodeEntities, getJson, getText } from "@/lib/providers/remote";
import type { LyricsProvider } from "@/lib/providers/types";

interface Hit {
  isrc: string;
  title?: string;
  artist?: string;
  album?: string;
  duration?: number;
}

const headers = { "X-User-Agent": CLIENT_NAME };

/** lrc.red: every song lives at its ISRC and is stored as TTML, word-timed where possible. */
export function lrcRed(): LyricsProvider {
  return {
    id: "lrcred",
    async search(query) {
      const body = await getJson<{ hits?: Hit[] }>(
        `https://lrc.red/search.json?q=${encodeURIComponent(query)}`,
        "LRC.RED",
        headers,
      );
      return (body?.hits ?? []).map((hit) => ({
        provider: "lrcred",
        id: hit.isrc,
        title: decodeEntities(hit.title),
        artist: decodeEntities(hit.artist),
        album: decodeEntities(hit.album),
        duration: hit.duration,
        timing: "unknown",
        credit: { source: "Lyrics from LRC.RED", url: `https://lrc.red/s/${hit.isrc}` },
      }));
    },
    async fetch(result) {
      const content = await getText(`https://lrc.red/s/${result.id}.ttml`, "LRC.RED", headers);
      if (!content) throw new Error("LRC.RED has no lyrics for this song.");
      return { content, extension: "ttml", credit: result.credit };
    },
  };
}
