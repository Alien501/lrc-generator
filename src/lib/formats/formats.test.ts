import { describe, expect, it } from "vitest";
import { DEFAULT_SINGERS, groupsOf, untimedLine, type Line } from "@/lib/lyrics";
import { formatTtmlTime, parseTtmlTime } from "@/lib/time";
import { buildLrc } from "@/lib/formats/lrc";
import { parseLyrics } from "@/lib/formats/parse";
import { buildSrt } from "@/lib/formats/srt";
import { buildTtml } from "@/lib/formats/ttml";

const LRC_RED_SAMPLE = `
<tt xmlns="http://www.w3.org/ns/ttml" xmlns:ttm="http://www.w3.org/ns/ttml#metadata">
<head><metadata><ttm:agent type="person" xml:id="v1"><ttm:name type="full">Freddie</ttm:name></ttm:agent></metadata></head>
<body dur="5:54.320"><div begin="0.000" end="50.701">
<p begin="0.000" end="2.906" ttm:agent="v1"><span begin="0.000" end="0.458">Is</span> <span begin="0.458" end="0.806">this</span> <span begin="0.806" end="1.224">the</span> <span begin="1.224" end="2.057">real</span> <span begin="2.057" end="2.906">life?</span></p>
<p begin="3.725" end="6.373" ttm:agent="v2"><span begin="4.526" end="4.891">just</span> <span begin="4.891" end="5.274">fan</span><span begin="5.274" end="5.527">ta</span><span begin="5.527" end="6.373">sy?</span> <span ttm:role="x-bg"><span begin="6.0" end="6.3">(ooh)</span></span><span ttm:role="x-translation">ignored</span></p>
</div></body></tt>`;

const meta = { title: "Song", artist: "Band", album: "", lyricist: "", length: "", by: "" };

describe("TTML", () => {
  const parsed = parseLyrics(LRC_RED_SAMPLE);

  it("reads word timing, singers and the line text", () => {
    expect(parsed.isSynced).toBe(true);
    expect(parsed.mode).toBe("word");
    expect(parsed.lines[0].text).toBe("Is this the real life?");
    expect(parsed.lines[0].singer).toBe("v1");
    expect(parsed.lines[0].words[3].time).toBeCloseTo(1.224);
    expect(parsed.singers[0].name).toBe("Freddie");
    expect(parsed.singers.map((s) => s.id)).toEqual(expect.arrayContaining(["v1", "v2", "v1000"]));
  });

  it("joins syllables, keeps background vocals and skips translations", () => {
    const second = parsed.lines[1];
    expect(second.text).toBe("just fantasy? (ooh)");
    expect(groupsOf(second.words).map((g) => g.length)).toEqual([1, 3, 1]);
    expect(second.words[second.words.length - 1].background).toBe(true);
  });

  it("reads line-timed TTML", () => {
    const lines = parseLyrics(
      '<tt xmlns="http://www.w3.org/ns/ttml"><body><div><p begin="1:02.5" end="1:04">Hello there</p></div></body></tt>',
    );
    expect(lines.mode).toBe("line");
    expect(lines.lines[0].time).toBe(62.5);
  });

  it("writes TTML that reads back the same", () => {
    const singers = [{ id: "v1", name: "Freddie" }, ...DEFAULT_SINGERS.slice(1)];
    const ttml = buildTtml(parsed.lines, "word", { singers, duration: 354.32 });
    const again = parseLyrics(ttml);

    expect(ttml).toContain('ttm:role="x-bg"');
    expect(again.lines.map((l) => l.text)).toEqual(parsed.lines.map((l) => l.text));
    expect(again.lines[1].singer).toBe("v2");
    expect(again.lines[1].words.map((w) => !!w.joinsNext)).toEqual(parsed.lines[1].words.map((w) => !!w.joinsNext));
    expect(again.singers[0].name).toBe("Freddie");
  });

  it("ends each line where the next starts in line mode", () => {
    const lines: Line[] = [
      { ...untimedLine("One"), time: 1 },
      { ...untimedLine("Two"), time: 3 },
    ];
    const ttml = buildTtml(lines, "line", { singers: DEFAULT_SINGERS, duration: 10 });
    expect(ttml).toContain('<p begin="0:01.000" end="0:03.000">One</p>');
    expect(ttml).toContain('<p begin="0:03.000" end="0:10.000">Two</p>');
  });

  it("reads and writes TTML time expressions", () => {
    expect(parseTtmlTime("65.043")).toBeCloseTo(65.043);
    expect(parseTtmlTime("1:05.043")).toBeCloseTo(65.043);
    expect(parseTtmlTime("0:01:05.043")).toBeCloseTo(65.043);
    expect(parseTtmlTime("65.043s")).toBeCloseTo(65.043);
    expect(formatTtmlTime(65.043)).toBe("1:05.043");
  });
});

describe("LRC", () => {
  it("reads line timestamps, sorted, and skips metadata", () => {
    const parsed = parseLyrics("[ti:Song]\n[00:12.50]Second\n[00:01.00]First");
    expect(parsed.lines.map((l) => l.text)).toEqual(["First", "Second", ""]);
  });

  it("keeps explicit word ends", () => {
    const words = parseLyrics("[00:01.00]<00:01.00>Hi<00:01.20> <00:02.00>there<00:02.50>").lines[0].words;
    expect(words[0].end).toBe(1.2);
    expect(words[1].end).toBe(2.5);
  });

  it("joins syllables glued to the next tag and writes them back the same", () => {
    const line = parseLyrics("[00:01.00]<00:01.00>fan<00:01.20>ta<00:01.40>sy <00:02.00>yes").lines[0];
    expect(line.text).toBe("fantasy yes");
    expect(line.words.map((w) => !!w.joinsNext)).toEqual([true, true, false, false]);
    expect(buildLrc([line], "word", meta)).toContain(
      "[00:01.000]<00:01.000>fan<00:01.200>ta<00:01.400>sy <00:02.000>yes",
    );
  });

  it("falls back to plain text without timestamps", () => {
    const parsed = parseLyrics("[ar:Someone]\nJust words");
    expect(parsed.isSynced).toBe(false);
    expect(parsed.lines[0].text).toBe("Just words");
  });
});

describe("SRT", () => {
  it("shows each line until the next one, capped at 8 seconds", () => {
    const lines: Line[] = [
      { ...untimedLine("One"), time: 1 },
      { ...untimedLine(""), time: 3.5 },
      { ...untimedLine("Two"), time: 65.043 },
    ];
    expect(buildSrt(lines, "line")).toBe(
      "1\n00:00:01,000 --> 00:00:03,500\nOne\n\n2\n00:01:05,043 --> 00:01:13,043\nTwo\n",
    );
  });

  it("reads who sings from v1: marks instead of showing them", () => {
    const { lines, singers } = parseLyrics(
      "[00:01.00]v1: Hello there\n[00:02.00]v2: <00:02.00>Hi<00:02.50>\n[00:03.00]V3:Hey\n[00:04.00]version: 1",
    );
    expect(lines.slice(0, 4).map((l) => [l.singer, l.text])).toEqual([
      ["v1", "Hello there"],
      ["v2", "Hi"],
      ["v3", "Hey"],
      [undefined, "version: 1"],
    ]);
    expect(singers.find((s) => s.id === "v3")?.name).toBe("Singer 3");
  });

  it("reads background rows as background vocals", () => {
    const { lines } = parseLyrics(
      "[00:01.00]v2: <00:01.00>Stay<00:02.00>\n[bg: <00:01.50>ooh <00:01.80>ooh<00:02.10>]",
    );
    expect(lines[1]).toMatchObject({ text: "ooh ooh", singer: "v2", time: 1.5 });
    expect(lines[1].words.every((w) => w.background)).toBe(true);
  });
});
