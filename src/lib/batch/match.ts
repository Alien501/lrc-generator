import { bareTitle, matchesLength, plainWords, ranked, relevance, type LyricsResult } from "@/lib/providers";

/** What is known about a song from its tags or, failing that, its file name. */
export interface SongFacts {
  title: string;
  artist: string;
  album: string;
  /** Seconds; 0 when unknown. */
  duration: number;
}

/** Reads "Artist - Title.mp3" and "03. Title.mp3" when a file has no tags. */
export function factsFromName(fileName: string): Pick<SongFacts, "title" | "artist"> {
  const name = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/_/g, " ")
    // Track numbers, but not the 99 of "99 Lanterns".
    .replace(/^(\d{1,3}\s*[.)-]\s*|0\d\s+)(?=\S)/, "")
    .trim();
  const [artist, ...title] = name.split(/\s+-\s+/);
  return title.length ? { artist: artist.trim(), title: title.join(" - ").trim() } : { artist: "", title: name };
}

export const queryFor = (song: SongFacts) =>
  `${bareTitle(song.title)} ${song.artist.split(/[,;&/]|\bfeat\b/i)[0]}`.trim();

const sameTitle = (a: string, b: string) => {
  const key = (title: string) => plainWords(bareTitle(title)).join(" ");
  return key(a) !== "" && key(a) === key(b);
};

const sharesArtist = (a: string, b: string) => {
  const mine = plainWords(a).filter((w) => w.length > 1 && !["the", "and", "feat"].includes(w));
  const theirs = new Set(plainWords(b));
  return mine.some((w) => theirs.has(w));
};

/** "Song (Live)" and "Song" share a title once brackets are dropped, but not their timing. */
const VERSIONS = ["live", "remix", "acoustic", "instrumental", "karaoke", "cover", "sped", "slowed", "demo"];
const versionOf = (title: string) => VERSIONS.filter((v) => plainWords(title).includes(v)).join(" ");

/** Safe to save without asking: the same title, version and artist, and the same length. */
export const isSure = (song: SongFacts, result: LyricsResult) =>
  sameTitle(song.title, result.title) &&
  versionOf(song.title) === versionOf(result.title) &&
  sharesArtist(song.artist, result.artist) &&
  matchesLength(result, song.duration);

export interface Matches {
  /** Best first. */
  sure: LyricsResult[];
  /** Worth showing to the user. */
  possible: LyricsResult[];
}

export function matchesFor(song: SongFacts, results: LyricsResult[]): Matches {
  const query = queryFor(song);
  const order = ranked(results, song.duration, query);
  return {
    sure: order.filter((r) => isSure(song, r) && r.timing !== "plain"),
    possible: order.filter((r) => relevance(r, query) >= 0.5).slice(0, 5),
  };
}
