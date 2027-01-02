import { describe, expect, it } from "vitest";
import { SPEECH_LATENESS, type HeardWord } from "./align";
import { draftLyrics } from "./draft";

/** Words sung one after another, `gap` seconds of silence after each, starting at `from`. */
const sung = (text: string, from: number, gap = 0.05): HeardWord[] =>
  text.split(" ").map((word, i) => ({ text: word, start: from + i * (0.3 + gap), end: from + i * (0.3 + gap) + 0.3 }));

describe("draftLyrics", () => {
  it("starts a new line at a pause, timed from its first word", () => {
    const lines = draftLyrics([...sung("I walked along the road", 10), ...sung("thinking of you", 13)]);
    expect(lines.map((l) => l.text)).toEqual(["I walked along the road", "thinking of you"]);
    expect(lines[0].time).toBeCloseTo(10 - SPEECH_LATENESS);
    expect(lines[1].time).toBeCloseTo(13 - SPEECH_LATENESS);
  });

  it("still breaks a long run of singing into lines", () => {
    const lines = draftLyrics(sung(Array.from({ length: 30 }, (_, i) => `w${i}`).join(" "), 5, 0.02));
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.every((l) => l.words.length <= 12)).toBe(true);
    expect(lines.flatMap((l) => l.words)).toHaveLength(30);
  });

  it("takes words in any order, never times before the song, and writes nothing from nothing", () => {
    const words = sung("one two three", 0.2);
    expect(draftLyrics([...words].reverse())[0].text).toBe("one two three");
    expect(draftLyrics(words)[0].time).toBe(0);
    expect(draftLyrics([])).toEqual([]);
  });
});
