import {
  BLANK_LINE,
  firstWordTime,
  singersFor,
  textOf,
  wordsOf,
  type Line,
  type SyncMode,
  type Word,
} from "@/lib/lyrics";
import { formatLrcTime } from "@/lib/time";
import { plainResult, type ParsedLyrics } from "@/lib/formats/plain";

const LEADING_TIME = /^\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/;
const WORD_TIME = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g;
const METADATA = /^\[(ti|ar|al|by|re|ve|lr|length|offset):.*\]$/i;
/** `v1: words…`, how some LRC files say who sings. */
const SINGER = /^(v\d{1,4}):\s*/i;
/** `[bg: <00:10.00>ooh…]`, background vocals on a row of their own. */
const BACKGROUND = /^\[bg:\s*(.*)\]$/i;
const OFFSET = /^\[offset:\s*([+-]?\d+)\s*\]$/i;

const toSeconds = (min: string, sec: string, frac?: string) =>
  parseInt(min, 10) * 60 + parseInt(sec, 10) + (frac ? parseInt(frac.padEnd(3, "0"), 10) : 0) / 1000;

/**
 * LRC with line timestamps and optional `<mm:ss.xx>` word timestamps (enhanced / A2).
 * Singer marks (`v1:`) and background rows (`[bg: …]`) are understood, not shown as words.
 * Text with no timestamps is read as plain lyrics, with LRC metadata rows dropped.
 */
export function parseLrc(content: string): ParsedLyrics {
  const rows = content.split(/\r?\n/);
  const entries: { time: number; text: string; words: Word[] | null; singer?: string }[] = [];
  let lastSinger: string | undefined;
  let offset = 0;

  for (const raw of rows) {
    const row = raw.trim();
    if (!row) continue;

    const offsetMatch = row.match(OFFSET);
    if (offsetMatch) {
      offset = parseInt(offsetMatch[1], 10) / 1000;
      continue;
    }

    const background = timedWords(row.match(BACKGROUND)?.[1] ?? "");
    const backgroundTime = background?.find((w) => w.time != null)?.time;
    if (background && backgroundTime != null) {
      const words = background.map((w) => ({ ...w, background: true }));
      entries.push({ time: backgroundTime, text: textOf(words), words, singer: lastSinger });
      continue;
    }

    const times: number[] = [];
    let rest = row;
    let m: RegExpMatchArray | null;
    while ((m = rest.match(LEADING_TIME))) {
      times.push(toSeconds(m[1], m[2], m[3]));
      rest = rest.slice(m[0].length);
    }
    if (times.length === 0) continue;

    const singer = rest.trimStart().match(SINGER)?.[1].toLowerCase();
    if (singer) rest = rest.trimStart().replace(SINGER, "");
    lastSinger = singer;

    const words = timedWords(rest);
    const text = words ? textOf(words) : rest.trim();
    for (const time of times) entries.push({ time, text, words, singer });
  }

  if (entries.length === 0) {
    return plainResult(
      rows
        .map((r) => r.trim())
        .filter((r) => r && !METADATA.test(r))
        .join("\n"),
    );
  }

  entries.sort((a, b) => a.time - b.time);
  const shift = (t: number | null) => (t == null ? null : Math.max(0, t + offset));

  const lines: Line[] = entries.map(({ time, text, words, singer }) => ({
    ...(singer && { singer }),
    text,
    time: shift(time),
    words: words ? words.map((w) => ({ ...w, time: shift(w.time), end: shift(w.end) })) : wordsOf(text),
  }));
  lines.push({ ...BLANK_LINE });

  const mode: SyncMode = entries.some((e) => e.words) ? "word" : "line";
  return { lines, mode, isSynced: true, singers: singersFor(entries.map((e) => e.singer)) };
}

/**
 * Splits `<t1>Hel<t2>lo <t3>world<t4>` into timed words. A tag with no text after it closes
 * the word before it; text glued to the next tag (no space) joins the next word.
 */
function timedWords(text: string): Word[] | null {
  const tags = [...text.matchAll(WORD_TIME)];
  if (tags.length === 0) return null;

  const words: Word[] = [];
  let spaceBefore = true;

  const add = (chunk: string, time: number | null) => {
    const parts = chunk.trim().split(/\s+/).filter(Boolean);
    parts.forEach((part, i) => {
      const startsFresh = i > 0 || spaceBefore || /^\s/.test(chunk);
      if (words.length && !startsFresh) words[words.length - 1].joinsNext = true;
      words.push({ text: part, time: i === 0 ? time : null, end: null });
    });
  };

  const lead = text.slice(0, tags[0].index);
  add(lead, null);
  spaceBefore = /\s$/.test(lead);

  tags.forEach((tag, i) => {
    const stop = i + 1 < tags.length ? tags[i + 1].index! : text.length;
    const chunk = text.slice(tag.index! + tag[0].length, stop);
    const time = toSeconds(tag[1], tag[2], tag[3]);
    if (!chunk.trim()) {
      const last = words[words.length - 1];
      if (last && last.end == null) last.end = time;
      spaceBefore = spaceBefore || chunk.length > 0;
      return;
    }
    add(chunk, time);
    spaceBefore = /\s$/.test(chunk);
  });

  words.forEach((w, i) => {
    if (w.time != null && w.end == null && i + 1 < words.length) w.end = words[i + 1].time;
  });
  return words.length ? words : null;
}

export interface LrcMeta {
  title: string;
  artist: string;
  album: string;
  lyricist: string;
  length: string;
  by: string;
}

const lineByLine = (lines: Line[]) =>
  lines.filter((line) => line.time !== null).map((line) => `[${formatLrcTime(line.time!)}]${line.text}`);

/**
 * Each timed word is written as `<start>word<end>`. The end is left out when the next word starts
 * right then, and syllables of one word are written with no space between them.
 */
const wordByWord = (lines: Line[]) =>
  lines
    .filter((line) => line.text !== "")
    .map((line) => {
      let out = `[${formatLrcTime(firstWordTime(line) ?? line.time ?? 0)}]`;
      line.words.forEach((word, i) => {
        const next = line.words[i + 1];
        if (word.time != null) out += `<${formatLrcTime(word.time)}>`;
        out += word.text;
        if (word.end != null && next?.time !== word.end) out += `<${formatLrcTime(word.end)}>`;
        if (next && !word.joinsNext) out += " ";
      });
      return out;
    });

export function buildLrc(lines: Line[], mode: SyncMode, meta: LrcMeta) {
  const header = [
    ...(meta.title ? [`[ti:${meta.title}]`] : []),
    ...(meta.artist ? [`[ar:${meta.artist}]`] : []),
    // Left out when unknown, or players would show the made-up value.
    ...(meta.album ? [`[al:${meta.album}]`] : []),
    ...(meta.lyricist ? [`[lr:${meta.lyricist}]`] : []),
    `[length:${meta.length || "00:00"}]`,
    `[by:${meta.by || "Generated with LRC Generator - Alien501"}]`,
    `[re:LRC Generator - ${mode === "word" ? "Word-by-Word" : "Line-by-Line"} Sync - Alien501]`,
    "",
  ];
  const body = mode === "word" ? wordByWord(lines) : lineByLine(lines);
  return [...header, ...body].join("\n");
}
