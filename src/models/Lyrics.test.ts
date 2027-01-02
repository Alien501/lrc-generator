import { describe, expect, it } from "vitest";
import { Lyrics } from "@/models/Lyrics";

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

  it("undo takes back the last word, then steps back into the previous line", () => {
    const lyrics = wordMode("a\nb c");
    lyrics.holdStart(1);
    lyrics.holdEnd(1.5);
    lyrics.holdStart(2);
    lyrics.holdEnd(2.5);

    lyrics.undo();
    expect(lyrics.getState().activeLine).toBe(1);
    expect(current(lyrics).words[0].time).toBeNull();

    lyrics.undo();
    expect(lyrics.getState().activeLine).toBe(0);
    expect(current(lyrics).words[0].time).toBeNull();
  });
});

describe("blank lines", () => {
  it("are skipped, and never asked for", () => {
    const lyrics = wordMode("hi\n\nnext");
    lyrics.holdStart(1);
    lyrics.holdEnd(1.2);
    expect(current(lyrics).text).toBe("next");
    expect(wordMode("\nfirst").getState().activeLine).toBe(1);
  });
});

describe("undo and redo", () => {
  it("one slide is one step, and redo brings it back", () => {
    const lyrics = wordMode("hi you");
    for (const [pos, time] of [
      [1, 1],
      [2.5, 1.3],
      [4, 1.6],
    ])
      lyrics.track(pos, time);
    lyrics.finishTrack();
    lyrics.undo();
    expect(current(lyrics).words.every((w) => w.time == null)).toBe(true);
    expect(lyrics.getState().canUndo).toBe(false);

    lyrics.redo();
    expect(current(lyrics).words[0].time).toBe(1);
    expect(lyrics.getState()).toMatchObject({ canUndo: true, canRedo: false });
  });

  it("brings back a removed line with its timing", () => {
    const lyrics = new Lyrics();
    lyrics.loadText("[00:01.00]one\n[00:02.00]two\n[00:03.00]three");
    lyrics.upsertLine(1, "", "remove");
    expect(lyrics.getState().lines.map((l) => l.text)).toEqual(["one", "three", ""]);
    lyrics.undo();
    expect(lyrics.getState().lines[1]).toMatchObject({ text: "two", time: 2 });
  });

  it("a new change ends redo, and loading lyrics starts afresh", () => {
    const lyrics = wordMode("hi you");
    lyrics.holdStart(1);
    lyrics.holdEnd(1.2);
    lyrics.undo();
    lyrics.tagSinger(0, "v1");
    expect(lyrics.getState().canRedo).toBe(false);
    lyrics.loadText("[00:01.00]other");
    expect(lyrics.getState().canUndo).toBe(false);
  });

  it("typing in a line is one step, and keeps the timing of words left alone", () => {
    const lyrics = new Lyrics();
    lyrics.loadText("[00:01.00]<00:01.00>good <00:02.00>mornin <00:03.00>all<00:04.00>");
    lyrics.renameLine(0, "good morning");
    lyrics.renameLine(0, "good morning all");
    expect(current(lyrics).words.map((w) => w.time)).toEqual([1, 2, 3]);
    lyrics.undo();
    expect(current(lyrics).text).toBe("good mornin all");
    lyrics.renameLine(0, "good day mornin all");
    expect(current(lyrics).words.map((w) => w.time)).toEqual([1, null, 2, 3]);
  });
});

describe("syllables and word timing", () => {
  const timed = () => {
    const lyrics = new Lyrics();
    lyrics.loadText("[00:01.00]<00:01.00>beautiful <00:01.90>day<00:02.50>");
    return lyrics;
  };
  const words = (lyrics: Lyrics) => current(lyrics).words;

  it("a cut shares the time out, and joining puts it back", () => {
    const lyrics = timed();
    lyrics.splitWord(0, 4);
    lyrics.splitWord(1, 2);
    expect(words(lyrics).map((w) => [w.text, w.time, w.end, !!w.joinsNext])).toEqual([
      ["beau", 1, 1.4, true],
      ["ti", 1.4, 1.6, true],
      ["ful", 1.6, 1.9, false],
      ["day", 1.9, 2.5, false],
    ]);
    expect(current(lyrics).text).toBe("beautiful day");

    lyrics.joinWord(1);
    lyrics.joinWord(0);
    expect(words(lyrics)[0]).toMatchObject({ text: "beautiful", time: 1, end: 1.9 });
    expect(words(lyrics)[0].joinsNext).toBeFalsy();
  });

  it("cuts between letters as people see them", () => {
    const lyrics = wordMode("வணக்கம்");
    lyrics.splitWord(0, 2);
    expect(words(lyrics)[0].text).toBe("வண");
    lyrics.splitWord(1, 1);
    expect(words(lyrics)[1].text).toMatch(/^க்/);
  });

  it("an untimed word is cut into parts that are held one by one", () => {
    const lyrics = wordMode("fantasy");
    lyrics.splitWord(0, 3);
    lyrics.holdStart(1);
    lyrics.holdEnd(1.2);
    expect(words(lyrics)[lyrics.nextHeldWord()!].text).toBe("tasy");
  });

  it("words that touch move together, and never pass each other", () => {
    const lyrics = timed();
    lyrics.nudgeWord(1, "time", 0.05);
    expect(words(lyrics)[0].end).toBe(1.95);
    lyrics.nudgeWord(1, "time", 5);
    expect(words(lyrics)[1].time).toBe(2.48);
    lyrics.nudgeWord(1, "time", -5);
    expect(words(lyrics)[1].time).toBe(1.02);
    lyrics.nudgeWord(0, "time", -0.5);
    expect(current(lyrics).time).toBe(0.5);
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

describe("auto-sync", () => {
  it("fills in line times as one step undo takes back", () => {
    const lyrics = new Lyrics();
    lyrics.setText("one\n\ntwo");
    lyrics.useLineTimes([1.5, null, 4]);

    expect(lyrics.getState().lines.map((l) => l.time)).toEqual([1.5, null, 4, null]);
    lyrics.undo();
    expect(lyrics.getState().lines.every((l) => l.time == null)).toBe(true);
  });

  it("writes lyrics into an empty song, and undo takes them away", () => {
    const lyrics = new Lyrics();
    lyrics.useDraft([{ text: "la la", time: 2, words: [] }]);

    expect(lyrics.getState().text).toBe("la la");
    lyrics.undo();
    expect(lyrics.getState().text).toBe("");
  });
});

describe("word-by-word auto-sync", () => {
  it("times every word, starts each line with its first, as one undo step", () => {
    const lyrics = wordMode("hello there\nagain");
    lyrics.useWordTimes([
      [
        [1, 1.4],
        [1.4, 2],
      ],
      null,
    ]);

    const [first, second] = lyrics.getState().lines;
    expect(first.words.map((w) => [w.time, w.end])).toEqual([
      [1, 1.4],
      [1.4, 2],
    ]);
    expect(first.time).toBe(1);
    expect(second.words[0].time).toBeNull();
    lyrics.undo();
    expect(lyrics.getState().lines[0].words[0].time).toBeNull();
  });
});
