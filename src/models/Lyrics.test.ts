import { describe, expect, it } from "vitest";
import { Lyrics } from "./Lyrics";

const wordMode = (text: string) => {
  const lyrics = new Lyrics();
  lyrics.setText(text);
  lyrics.setMode("word");
  return lyrics;
};

const current = (lyrics: Lyrics) => lyrics.getState().lines[lyrics.getState().activeLine];

describe("hold to sync", () => {
  it("press stamps the start, release stamps the end and moves to the next word", () => {
    const lyrics = wordMode("hi you");
    lyrics.holdStart(1);
    lyrics.holdEnd(1.4);

    expect(current(lyrics).words[0]).toMatchObject({ time: 1, end: 1.4 });
    expect(lyrics.nextHeldWord()).toBe(1);
  });

  it("releasing the last word moves to the next line", () => {
    const lyrics = wordMode("hi\nnext");
    lyrics.holdStart(1);
    lyrics.holdEnd(1.2);

    expect(lyrics.getState().activeLine).toBe(1);
  });

  it("a release at the same instant still gives the word a length", () => {
    const lyrics = wordMode("hi you");
    lyrics.holdStart(2);
    lyrics.holdEnd(2);

    expect(current(lyrics).words[0].end).toBeGreaterThan(2);
  });

  it("undo clears the last word, then steps back into the previous line", () => {
    const lyrics = wordMode("a\nb c");
    lyrics.holdStart(1);
    lyrics.holdEnd(1.5);
    lyrics.holdStart(2);
    lyrics.holdEnd(2.5);

    lyrics.undoHold();
    expect(lyrics.getState().activeLine).toBe(1);
    expect(current(lyrics).words[0].time).toBeNull();

    lyrics.undoHold();
    expect(lyrics.getState().activeLine).toBe(0);
    expect(current(lyrics).words[0].time).toBeNull();
  });
});

describe("singers", () => {
  it("tags a line, marks it as background and renames a singer", () => {
    const lyrics = new Lyrics();
    lyrics.setText("one\ntwo");
    lyrics.tagSinger(1, "v2");
    lyrics.toggleBackground(1);
    lyrics.renameSinger("v2", "Brian");

    const { lines, singers } = lyrics.getState();
    expect(lines[1].singer).toBe("v2");
    expect(lines[1].words.every((w) => w.background)).toBe(true);
    expect(singers.find((s) => s.id === "v2")?.name).toBe("Brian");
  });
});
