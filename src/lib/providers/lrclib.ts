import { CLIENT_NAME, decodeEntities, getJson } from "@/lib/providers/remote";
import type { LyricsProvider, LyricsResult } from "@/lib/providers/types";

interface Row {
  id: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
}

const credit = { source: "Lyrics from LRCLIB", url: "https://lrclib.net" };

/** lrclib.net: free and open. Search results already carry the lyrics, so fetching needs no request. */
export function lrclib(): LyricsProvider {
  const lyrics = new Map<string, string>();

  return {
    id: "lrclib",
    async search(query) {
      const rows =
        (await getJson<Row[]>(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`, "LRCLIB", {
          "Lrclib-Client": CLIENT_NAME,
        })) ?? [];
      return rows.flatMap((row): LyricsResult[] => {
        const text = row.syncedLyrics || row.plainLyrics;
        if (row.instrumental || !text?.trim()) return [];
        lyrics.set(String(row.id), text);
        return [
          {
            provider: "lrclib",
            id: String(row.id),
            title: decodeEntities(row.trackName),
            artist: decodeEntities(row.artistName),
            album: decodeEntities(row.albumName),
            duration: row.duration,
            timing: row.syncedLyrics ? "line" : "plain",
            credit,
          },
        ];
      });
    },
    async fetch(result) {
      const content = lyrics.get(result.id);
      if (!content) throw new Error("Search again to load these lyrics.");
      return { content, extension: result.timing === "plain" ? "txt" : "lrc", credit: result.credit };
    },
  };
}
