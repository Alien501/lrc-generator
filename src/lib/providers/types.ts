/** Where fetched lyrics came from. Shown wherever the lyrics are shown, as the providers ask. */
export interface LyricsCredit {
  source: string;
  url: string;
  contributor?: string;
  contributorUrl?: string;
}

export type ProviderId = "lrcred" | "unison" | "lrclib";

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  lrcred: "LRC.RED",
  unison: "Unison",
  lrclib: "LRCLIB",
};

/** How a result is timed, when the provider says so before downloading. */
export type ResultTiming = "word" | "line" | "plain" | "unknown";

export interface LyricsResult {
  provider: ProviderId;
  id: string;
  title: string;
  artist: string;
  album: string;
  timing: ResultTiming;
  credit: LyricsCredit;
  duration?: number;
}

/** Lyrics as downloaded: LRC, TTML or plain text, with the credit they need. */
export interface FetchedLyrics {
  content: string;
  extension: "lrc" | "ttml" | "txt";
  credit: LyricsCredit;
}

export interface LyricsProvider {
  id: ProviderId;
  search(query: string): Promise<LyricsResult[]>;
  fetch(result: LyricsResult): Promise<FetchedLyrics>;
}

/** Within the ±2 s the providers themselves use to match a recording. */
export const matchesLength = (result: LyricsResult, songDuration: number) =>
  result.duration != null && songDuration > 0 && Math.abs(result.duration - songDuration) <= 2;

/** Text for comparing: no case, punctuation or Latin accents. Vowel signs of other scripts are part of the word. */
export const plainWords = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .replace(/['’]/g, "")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

const words = (text: string) => plainWords(text).filter((w) => w.length > 1);

/** Share of the search words found in the result's title and artist, from 0 to 1. */
export const relevance = (result: LyricsResult, query: string) => {
  const wanted = words(query);
  if (!wanted.length) return 1;
  const found = new Set(words(`${result.title} ${result.artist}`));
  return wanted.filter((w) => found.has(w)).length / wanted.length;
};

/** The title without "(From …)", "(feat. …)" or "- Remastered" style additions, as plain words. */
export const bareTitle = (title: string) => title.replace(/\(.*?\)|\[.*?\]|\s-\s.*$/g, "").trim() || title;

const coreTitle = (title: string) => words(bareTitle(title)).join(" ");

/** Best first: the exact title searched for, then the closest matches, the right length, the richest timing. */
export const ranked = (results: LyricsResult[], songDuration: number, query = "") => {
  const timingScore: Record<ResultTiming, number> = { word: 0, unknown: 1, line: 2, plain: 3 };
  const wanted = words(query).join(" ");
  const match = (r: LyricsResult) =>
    coreTitle(r.title) === wanted || `${coreTitle(r.title)} ${words(r.artist).join(" ")}`.startsWith(wanted)
      ? 0
      : 1 + Math.round((1 - relevance(r, query)) * 4);
  const score = (r: LyricsResult) =>
    match(r) * 100 + (matchesLength(r, songDuration) ? 0 : 10) + timingScore[r.timing];
  return [...results].sort((a, b) => score(a) - score(b));
};
