import { describe, expect, it } from "vitest";
import { alignLines, confidenceOf, normalizeWord, similarity, type HeardWord } from "./align";

/** Words as the model reports them: `late` seconds after they were really sung. */
const sung = (words: [number, string][], late = 0.7): HeardWord[] =>
  words.flatMap(([time, line]) =>
    line.split(" ").map((text, i) => ({ text, start: time + late + i * 0.15, end: time + late + i * 0.15 + 0.1 })),
  );

/** The lyrics split into words, as a line's words are. */
const words = (lines: string[]) => lines.map((line) => (line ? line.split(" ") : []));

const lyrics = [
  "Lanterns on the harbour",
  "Quiet as the tide",
  "",
  "Evening bells across the water",
  "Carry every window home",
];

describe("alignLines", () => {
  it("starts lines the model heard where they were sung, less its lateness", () => {
    const result = alignLines(
      words(lyrics),
      sung([
        [4, lyrics[0]],
        [7.2, lyrics[1]],
        [12, lyrics[3]],
        [16, lyrics[4]],
      ]),
    );
    expect(result.times).toEqual([4, 7.2, null, 12, 16]);
    expect(confidenceOf(result)).toBe(1);
  });

  it("places a line nobody heard between its neighbours", () => {
    const result = alignLines(
      words(lyrics),
      sung([
        [4, lyrics[0]],
        [12, lyrics[3]],
        [16, lyrics[4]],
      ]),
    );
    expect(result.heard).toEqual(new Set([0, 3, 4]));
    expect(result.times[1]).toBeCloseTo(8, 2);
    expect(confidenceOf(result)).toBe(0.75);
  });

  it("matches a misheard letter, but one short word alone doesn't time a line", () => {
    const result = alignLines(words(["Evening bells across the water", "on"]), [
      { text: "evenin", start: 12.7, end: 13 },
      { text: "bels", start: 12.85, end: 13.2 },
      { text: "on", start: 20.7, end: 20.8 },
    ]);
    expect(result.times[0]).toBe(12);
    expect(result.heard).toEqual(new Set([0]));
  });

  it("matches a chorus sung once to the repeat it was sung at", () => {
    const song = ["Every road is one we know", "Lanterns on the harbour", "Every road is one we know"];
    const result = alignLines(
      words(song),
      sung([
        [10, song[1]],
        [30, song[2]],
      ]),
    );
    expect(result.heard).toEqual(new Set([1, 2]));
    expect(result.times).toEqual([7, 10, 30]);
  });

  it("starts words it heard where they were sung, and fills the gaps by length", () => {
    const heardWords = sung([
      [4, lyrics[0]],
      [7.2, lyrics[1]],
      [12, lyrics[3]],
      [16, lyrics[4]],
    ]).filter((w) => w.text !== "the" && w.text !== "across");
    const result = alignLines(words(lyrics), heardWords);

    const first = result.words[0]!;
    expect(first.map((w) => w[0])).toEqual([4, 4.15, 4.27, 4.45]);
    expect(first[0][1]).toBe(first[1][0]);
    expect(result.words[2]).toBeNull();
    expect(result.words[3]![0][0]).toBe(12);
    expect(result.words[4]!.at(-1)![1]).toBeLessThanOrEqual(16 + 4 * 0.6);
  });

  it("trusts nothing when nothing was heard", () => {
    const result = alignLines(words(lyrics), []);
    expect(confidenceOf(result)).toBe(0);
    expect(result.heard.size).toBe(0);
  });

  it("compares words without case, punctuation or apostrophes, in any script", () => {
    expect(normalizeWord("Don't,")).toBe("dont");
    expect(normalizeWord("வானிலே")).toBe("வானிலே");
    expect(similarity("harbour", "harbor")).toBeGreaterThan(0.7);
    expect(similarity("tide", "home")).toBeLessThan(0.7);
  });
});
