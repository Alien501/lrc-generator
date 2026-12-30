import {
  BLANK_LINE,
  DEFAULT_SINGERS,
  firstWordTime,
  textOf,
  wordsOf,
  type Line,
  type Singer,
  type SyncMode,
  type Word,
} from "@/lib/lyrics";
import { formatTtmlTime, parseTtmlTime } from "@/lib/time";
import { plainResult, type ParsedLyrics } from "@/lib/formats/plain";

const TTML_NS = "http://www.w3.org/ns/ttml";
const TTM_NS = "http://www.w3.org/ns/ttml#metadata";
const XML_NS = "http://www.w3.org/XML/1998/namespace";

export const looksLikeTtml = (content: string) => {
  const head = content.trimStart();
  return head.startsWith("<") && head.includes("<tt");
};

const attr = (el: Element, name: string) =>
  el.getAttribute(name) ?? el.getAttributeNS(TTM_NS, name.replace("ttm:", "")) ?? null;

/**
 * Apple Music / Better Lyrics style TTML: `<p>` lines, `<span>` words or syllables,
 * `ttm:agent` singers and `ttm:role="x-bg"` background vocals. Translations are skipped.
 */
export function parseTtml(content: string): ParsedLyrics {
  const doc = new DOMParser().parseFromString(content, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) return plainResult("");

  const lines: Line[] = [];
  let wordTimed = false;

  for (const p of Array.from(doc.getElementsByTagNameNS(TTML_NS, "p"))) {
    const words = readWords(p);
    const begin = parseTtmlTime(p.getAttribute("begin"));
    const singer = attr(p, "ttm:agent") ?? undefined;

    if (words.length) {
      wordTimed ||= words.some((w) => w.time != null);
      lines.push({ text: textOf(words), time: begin ?? words[0].time, words, singer });
    } else {
      const text = (p.textContent ?? "").replace(/\s+/g, " ").trim();
      lines.push({ text, time: begin, words: wordsOf(text), singer });
    }
  }

  const isSynced = lines.some((l) => l.time != null || firstWordTime(l) != null);
  lines.push({ ...BLANK_LINE });
  return { lines, mode: wordTimed ? "word" : "line", isSynced, singers: withDefaults(readSingers(doc), lines) };
}

/** Walks a line's spans in order. Spans with no whitespace between them are syllables of one word. */
function readWords(p: Element): Word[] {
  const words: Word[] = [];
  let gap = true;

  const read = (parent: Element, background: boolean) => {
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent && !node.textContent.trim()) gap = true;
        continue;
      }
      if (!(node instanceof Element) || node.localName !== "span") continue;

      const role = attr(node, "ttm:role");
      if (role === "x-translation" || role === "x-roman") continue;
      if (role === "x-bg") {
        gap = true;
        read(node, true);
        gap = true;
        continue;
      }

      const text = (node.textContent ?? "").trim();
      if (!text) continue;
      if (words.length && !gap) words[words.length - 1].joinsNext = true;
      words.push({
        text,
        time: parseTtmlTime(node.getAttribute("begin")),
        end: parseTtmlTime(node.getAttribute("end")),
        ...(background && { background: true }),
      });
      gap = false;
    }
  };

  read(p, false);
  return words;
}

const fallbackName = (id: string) => (id === "v1000" ? "Together" : `Singer ${id.replace("v", "")}`);

const readSingers = (doc: Document): Singer[] =>
  Array.from(doc.getElementsByTagNameNS(TTM_NS, "agent")).flatMap((agent) => {
    const id = agent.getAttributeNS(XML_NS, "id") ?? agent.getAttribute("xml:id");
    if (!id) return [];
    const name = agent.getElementsByTagNameNS(TTM_NS, "name")[0]?.textContent?.trim();
    return [{ id, name: name || fallbackName(id), isGroup: agent.getAttribute("type") === "group" }];
  });

/** Imported singers first, then the defaults the file did not define, so tagging still works. */
function withDefaults(found: Singer[], lines: Line[]): Singer[] {
  const ids = new Set(found.map((s) => s.id));
  const used = [...new Set(lines.map((l) => l.singer).filter((s): s is string => !!s))];
  return [
    ...found,
    ...used.filter((id) => !ids.has(id)).map((id) => ({ id, name: fallbackName(id), isGroup: id === "v1000" })),
    ...DEFAULT_SINGERS.filter((s) => !ids.has(s.id) && !used.includes(s.id)),
  ];
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const spans = (words: Word[]) =>
  words
    .map((w, i) => {
      const times = `${w.time != null ? ` begin="${formatTtmlTime(w.time)}"` : ""}${w.end != null ? ` end="${formatTtmlTime(w.end)}"` : ""}`;
      const gap = i + 1 < words.length && !w.joinsNext ? " " : "";
      return `<span${times}>${escape(w.text)}</span>${gap}`;
    })
    .join("");

/** Main words, then any background words grouped in one `x-bg` span. */
const lineBody = (words: Word[]) => {
  const main = words.filter((w) => !w.background);
  const background = words.filter((w) => w.background);
  if (!background.length) return spans(main);
  return `${spans(main)}${main.length ? " " : ""}<span ttm:role="x-bg">${spans(background)}</span>`;
};

/**
 * Apple Music style TTML, the format Better Lyrics reads: one `<p>` per line with its singer,
 * one `<span>` per word or syllable, and background vocals inside a `ttm:role="x-bg"` span.
 */
export function buildTtml(
  lines: Line[],
  mode: SyncMode,
  { singers, duration, language = "en" }: { singers: Singer[]; duration?: number; language?: string },
) {
  const startOf = (line: Line) => (mode === "word" ? (firstWordTime(line) ?? line.time) : line.time);
  const timed = lines.filter((l) => startOf(l) != null).sort((a, b) => startOf(a)! - startOf(b)!);
  const sung = timed.filter((l) => l.text !== "");
  const used = new Set(sung.map((l) => l.singer));

  const endOf = (line: Line, next: Line | undefined, fallback?: number) => {
    const start = startOf(line)!;
    const wordEnd = mode === "word" ? (line.words[line.words.length - 1]?.end ?? null) : null;
    const candidate = wordEnd ?? (next ? startOf(next) : null) ?? fallback ?? null;
    return candidate == null || candidate <= start ? start + 4 : candidate;
  };

  const end = duration || (sung.length ? endOf(sung[sung.length - 1], undefined) : 0);
  const agents = singers
    .filter((s) => used.has(s.id))
    .map(
      (s) =>
        `<ttm:agent type="${s.isGroup ? "group" : "person"}" xml:id="${escape(s.id)}"><ttm:name type="full">${escape(s.name)}</ttm:name></ttm:agent>`,
    )
    .join("");

  const paragraphs = timed
    .map((line, i) => {
      if (line.text === "") return "";
      const agent = line.singer ? ` ttm:agent="${escape(line.singer)}"` : "";
      const body = mode === "word" ? lineBody(line.words) : escape(line.text);
      return `<p begin="${formatTtmlTime(startOf(line)!)}" end="${formatTtmlTime(endOf(line, timed[i + 1], end))}"${agent}>${body}</p>`;
    })
    .join("");

  const div = sung.length ? ` begin="${formatTtmlTime(startOf(sung[0])!)}" end="${formatTtmlTime(end)}"` : "";
  return (
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<tt xmlns="${TTML_NS}" xmlns:ttm="${TTM_NS}" xmlns:itunes="http://music.apple.com/lyric-ttml-internal" ` +
    `itunes:timing="${mode === "word" ? "Word" : "Line"}" xml:lang="${language}">` +
    `<head><metadata>${agents}</metadata></head>` +
    `<body dur="${formatTtmlTime(end)}"><div${div}>${paragraphs}</div></body></tt>`
  );
}
