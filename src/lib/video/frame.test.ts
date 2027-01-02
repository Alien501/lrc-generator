import { describe, expect, it } from "vitest";
import { untimedLine } from "@/lib/lyrics";
import { startOf, videoLines } from "./frame";

describe("lyric video lines", () => {
  it("shows the sung lines that have a time, from the line's own or its first word's", () => {
    const wordTimed = {
      ...untimedLine("by word"),
      words: [
        { text: "by", time: 7, end: 7.5 },
        { text: "word", time: null, end: null },
      ],
    };
    const lines = [{ ...untimedLine("one"), time: 2 }, untimedLine(""), untimedLine("not timed"), wordTimed];

    expect(videoLines(lines).map((l) => l.text)).toEqual(["one", "by word"]);
    expect(startOf(wordTimed)).toBe(7);
  });
});
