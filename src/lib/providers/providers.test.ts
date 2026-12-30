import { afterEach, describe, expect, it, vi } from "vitest";
import { lrclib } from "@/lib/providers/lrclib";
import { lrcRed } from "@/lib/providers/lrcred";
import { CLIENT_NAME } from "@/lib/providers/remote";
import { ranked, type LyricsResult } from "@/lib/providers/types";
import { unison } from "@/lib/providers/unison";

function serve(routes: Record<string, unknown>) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const path = new URL(url).pathname;
    const body = routes[path];
    if (body === undefined) return new Response("", { status: 404 });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200 });
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("lyrics providers", () => {
  it("LRCLIB: results carry their lyrics and the app names itself", async () => {
    const calls = serve({
      "/api/search": [
        { id: 7, trackName: "Song", artistName: "Band", duration: 200, syncedLyrics: "[00:01.00]Hi" },
        { id: 8, trackName: "Intro", instrumental: true },
      ],
    });
    const provider = lrclib();
    const [result, ...rest] = await provider.search("song band");
    const fetched = await provider.fetch(result);

    expect(rest).toHaveLength(0);
    expect(result.timing).toBe("line");
    expect(fetched).toMatchObject({ content: "[00:01.00]Hi", extension: "lrc" });
    expect(calls[0].headers["Lrclib-Client"]).toBe(CLIENT_NAME);
  });

  it("LRC.RED: found by ISRC, downloaded as TTML, credited with a link to the song", async () => {
    serve({
      "/search.json": {
        hits: [{ isrc: "GBUM71029604", title: "Bohemian Rhapsody", artist: "Queen", duration: 356.52 }],
      },
      "/s/GBUM71029604.ttml": '<tt xmlns="http://www.w3.org/ns/ttml"></tt>',
    });
    const provider = lrcRed();
    const [result] = await provider.search("bohemian");
    const fetched = await provider.fetch(result);

    expect(result.credit.url).toBe("https://lrc.red/s/GBUM71029604");
    expect(fetched.extension).toBe("ttml");
  });

  it("Unison: credits Unison and the person who submitted the lyrics", async () => {
    serve({
      "/lyrics/search": {
        success: true,
        data: [
          {
            id: 26067,
            videoId: "BSTsnWoslP4",
            song: "Bohemian Rhapsody",
            syncType: "richsync",
            submitter: { keyId: "abc", displayName: "NooBot" },
          },
        ],
      },
      "/lyrics/26067": { success: true, data: { lyrics: "<tt></tt>", format: "ttml" } },
    });
    const provider = unison();
    const [result] = await provider.search("bohemian");
    const fetched = await provider.fetch(result);

    expect(result.timing).toBe("word");
    expect(result.credit).toEqual({
      source: "Lyrics from Unison",
      url: "https://unison.betterlyrics.org/song/BSTsnWoslP4",
      contributor: "NooBot",
      contributorUrl: "https://unison.betterlyrics.org/curator/abc",
    });
    expect(fetched.extension).toBe("ttml");
  });

  it("ranks the right length first, then the richest timing", () => {
    const result = (id: string, timing: LyricsResult["timing"], duration: number): LyricsResult => ({
      provider: "lrclib",
      id,
      title: id,
      artist: "",
      album: "",
      timing,
      duration,
      credit: { source: "", url: "" },
    });
    const order = ranked(
      [result("plain-right", "plain", 200), result("word-wrong", "word", 150), result("word-right", "word", 201)],
      200,
    );
    expect(order.map((r) => r.id)).toEqual(["word-right", "plain-right", "word-wrong"]);
  });

  it("puts the exact title first, ahead of results that only share its words", () => {
    const result = (title: string, artist: string, timing: LyricsResult["timing"]): LyricsResult => ({
      provider: "lrclib",
      id: title + artist,
      title,
      artist,
      album: "",
      timing,
      credit: { source: "", url: "" },
    });
    const order = ranked(
      [
        result("No One", "The Sun and Moon", "word"),
        result("One Moon, One Sun", "T-STONE", "word"),
        result('One Sun One Moon (From "Jailer 2")', "Anirudh Ravichander", "line"),
      ],
      0,
      "One Sun One Moon",
    );
    expect(order[0].artist).toBe("Anirudh Ravichander");
  });
});
