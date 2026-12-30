import { describe, expect, it, vi } from "vitest";
import { Batch } from "@/models/Batch";
import { ProviderBusyError, type LyricsProvider, type LyricsResult } from "@/lib/providers";
import { convertLyrics } from "@/lib/batch/convert";
import { listSongs, songsFromFiles, type SongFile } from "@/lib/batch/folder";
import { factsFromName, isSure, matchesFor, queryFor } from "@/lib/batch/match";
import { zipTexts } from "@/lib/batch/zip";

const song = { title: "Evening Bells", artist: "The Harbour", album: "", duration: 200 };
const result = (patch: Partial<LyricsResult> = {}): LyricsResult => ({
  provider: "lrclib",
  id: "1",
  title: "Evening Bells",
  artist: "Harbour",
  album: "",
  duration: 201,
  timing: "line",
  credit: { source: "Lyrics from LRCLIB", url: "" },
  ...patch,
});

describe("matching", () => {
  it("is only sure of the same title, artist, version and length", () => {
    expect(isSure(song, result())).toBe(true);
    expect(isSure(song, result({ title: "Evening Bells (feat. Mira)" }))).toBe(true);
    expect(isSure(song, result({ duration: 240 }))).toBe(false);
    expect(isSure(song, result({ duration: undefined }))).toBe(false);
    expect(isSure(song, result({ artist: "Someone Else" }))).toBe(false);
    expect(isSure(song, result({ title: "Evening Bells (Live)" }))).toBe(false);
    expect(isSure({ ...song, artist: "" }, result())).toBe(false);
  });

  it("compares titles in any script, vowel signs included", () => {
    const tamil = { ...song, title: "கண்ணே", artist: "Harbour" };
    expect(isSure(tamil, result({ title: "கண்ணே" }))).toBe(true);
    expect(isSure(tamil, result({ title: "கண்ணா" }))).toBe(false);
    expect(isSure({ ...song, title: "Café" }, result({ title: "Cafe" }))).toBe(true);
  });

  it("never saves untimed lyrics unasked, but offers them", () => {
    const { sure, possible } = matchesFor(song, [result({ timing: "plain" })]);
    expect(sure).toHaveLength(0);
    expect(possible).toHaveLength(1);
  });

  it("reads file names when there are no tags", () => {
    expect(factsFromName("The Harbour - Evening Bells.mp3")).toEqual({ artist: "The Harbour", title: "Evening Bells" });
    expect(factsFromName("03. Evening_Bells.flac")).toEqual({ artist: "", title: "Evening Bells" });
    expect(factsFromName("99 Lanterns.mp3").title).toBe("99 Lanterns");
    expect(factsFromName("07 Lanterns.mp3").title).toBe("Lanterns");
    expect(queryFor({ ...song, artist: "The Harbour, Mira" })).toBe("Evening Bells The Harbour");
  });
});

describe("converting", () => {
  const credit = { source: "Lyrics from Unison", url: "", contributor: "Mira" };
  const word = { content: "[00:01.00]<00:01.00>Slow<00:01.50>", extension: "lrc" as const, credit };

  it("gives players plain line times, with the credit", () => {
    const { content, extension } = convertLyrics(word, song, "line")!;
    expect(extension).toBe("lrc");
    expect(content).toContain("[by:Lyrics from Unison, by Mira]");
    expect(content).toContain("[00:01.000]Slow");
    expect(content).not.toContain("<");
  });

  it("keeps word times when asked, makes TTML, and refuses untimed text", () => {
    expect(convertLyrics(word, song, "word")!.content).toContain("<00:01.000>Slow");
    expect(convertLyrics(word, song, "ttml")!.content).toContain("<tt");
    expect(convertLyrics({ ...word, content: "Slow", extension: "txt" }, song, "line")).toBeNull();
  });
});

describe("a batch", () => {
  const file = (name: string, saved?: Map<string, string>): SongFile => ({
    path: name,
    hasLyrics: false,
    getFile: async () => new File([], name),
    ...(saved && { save: async (ext, content) => void saved.set(name.replace(/\.\w+$/, `.${ext}`), content) }),
  });
  const provider = (search: LyricsProvider["search"]): LyricsProvider => ({
    id: "lrclib",
    search,
    fetch: async (r) => ({
      content: r.id === "plain" ? "No times" : "[00:01.00]Hi",
      extension: "lrc",
      credit: r.credit,
    }),
  });
  const wait = vi.fn(async () => {});
  const batchWith = (search: LyricsProvider["search"]) =>
    new Batch({
      providers: [provider(search)],
      wait,
      readTags: async (f) => ({ ...factsFromName(f.name), duration: 200 }),
    });
  const states = (batch: Batch) => batch.getState().songs.map((s) => s.status.state);

  it("saves sure matches, asks about others, and reports the rest", async () => {
    const saved = new Map<string, string>();
    const batch = batchWith(async (query) => {
      if (query.startsWith("Evening Bells")) return [result()];
      if (query.startsWith("Unsure")) return [result({ title: "Unsure", artist: "Harbour", duration: 100 })];
      return [];
    });
    batch.choose(
      ["Harbour - Evening Bells.mp3", "Harbour - Unsure.mp3", "Harbour - Nothing.mp3"].map((n) => file(n, saved)),
    );
    await batch.start();

    expect(states(batch)).toEqual(["saved", "review", "missing"]);
    expect([...saved.keys()]).toEqual(["Harbour - Evening Bells.lrc"]);
    expect(batch.savedText(0)).toBe(saved.get("Harbour - Evening Bells.lrc"));
    expect(batch.getState().ready).toBe(0);
    expect(batch.getState().phase).toBe("done");

    const second = batch.getState().songs[1];
    if (second.status.state === "review") await batch.accept(second.id, second.status.options[0]);
    expect(saved.has("Harbour - Unsure.lrc")).toBe(true);
  });

  it("tries the next sure match when the first has no timing after all", async () => {
    const batch = batchWith(async () => [result({ id: "plain", timing: "unknown" }), result({ id: "ok" })]);
    batch.choose([file("Harbour - Evening Bells.mp3")]);
    await batch.start();
    expect(states(batch)).toEqual(["saved"]);
    expect(batch.getState().ready).toBe(1);
  });

  it("waits when a server is busy, and says failed rather than not found when it cannot be reached", async () => {
    let calls = 0;
    const busy = batchWith(async () => {
      if (++calls === 1) throw new ProviderBusyError("busy");
      return [result()];
    });
    busy.choose([file("Harbour - Evening Bells.mp3")]);
    await busy.start();
    expect(wait).toHaveBeenCalledWith(30_000);
    expect(states(busy)).toEqual(["saved"]);

    const down = batchWith(async () => {
      throw new Error("could not be reached.");
    });
    down.choose([file("Harbour - Evening Bells.mp3")]);
    await down.start();
    expect(states(down)).toEqual(["failed"]);
  });

  it("pauses after the song it is on, and carries on from there", async () => {
    const batch: Batch = batchWith(async () => {
      if (states(batch)[0] === "working") batch.pause();
      return [result()];
    });
    batch.choose([file("Harbour - Evening Bells.mp3"), file("Harbour - Evening Bells (2).mp3")]);
    await batch.start();
    expect(states(batch)).toEqual(["saved", "waiting"]);
    await batch.start();
    expect(states(batch)).toEqual(["saved", "saved"]);
  });

  it("leaves songs that have lyrics alone unless they are selected", async () => {
    const batch = batchWith(async () => [result()]);
    batch.choose([{ ...file("Harbour - Evening Bells.mp3"), hasLyrics: true }]);
    await batch.start();
    expect(states(batch)).toEqual(["waiting"]);
  });
});

describe("files", () => {
  it("knows which picked songs already have lyrics", () => {
    const songs = songsFromFiles([
      new File([], "b.mp3"),
      new File([], "a.flac"),
      new File([], "b.lrc"),
      new File([], "cover.jpg"),
    ]);
    expect(songs.map((s) => [s.path, s.hasLyrics])).toEqual([
      ["a.flac", false],
      ["b.mp3", true],
    ]);
  });

  it("walks a folder and saves beside each song", async () => {
    const written: string[] = [];
    const handle = (name: string) => ({ kind: "file", name, getFile: async () => new File([], name) });
    const folder = (name: string, entries: object[]) => ({
      kind: "directory",
      name,
      async *values() {
        yield* entries;
      },
      getFileHandle: async (file: string) => ({
        createWritable: async () => ({
          write: async (text: string) => void written.push(`${name}/${file}: ${text}`),
          close: async () => {},
        }),
      }),
    });
    const root = folder("Music", [
      handle("one.mp3"),
      handle("one.ttml"),
      folder("Album", [handle("two.m4a"), handle("art.png")]),
    ]);
    const songs = await listSongs(root as unknown as Parameters<typeof listSongs>[0]);
    expect(songs.map((s) => [s.path, s.hasLyrics])).toEqual([
      ["Album/two.m4a", false],
      ["one.mp3", true],
    ]);
    await songs[0].save!("lrc", "hi");
    expect(written).toEqual(["Album/two.lrc: hi"]);
  });

  it("writes a ZIP", async () => {
    const blob = zipTexts([{ path: "Album/கண்ணே.lrc", content: "[00:01.00]Hi" }]);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(String.fromCharCode(...bytes.slice(0, 2))).toBe("PK");
    expect(new TextDecoder().decode(bytes)).toContain("Album/கண்ணே.lrc[00:01.00]Hi");
  });
});
