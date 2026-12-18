export type SyncMode = "line" | "word";

/** Times are in seconds. A word that `joinsNext` runs straight into the next one, like syllables: fan|ta|sy. */
export interface Word {
  text: string;
  time: number | null;
  end: number | null;
  joinsNext?: boolean;
  background?: boolean;
}

export interface Line {
  text: string;
  time: number | null;
  words: Word[];
  /** Id of the singer this line belongs to, if tagged. */
  singer?: string;
}

/** A voice a line can be tagged with. Ids follow TTML agents: v1, v2, … and v1000 for everyone. */
export interface Singer {
  id: string;
  name: string;
  isGroup?: boolean;
}

export const DEFAULT_SINGERS: Singer[] = [
  { id: "v1", name: "Singer 1" },
  { id: "v2", name: "Singer 2" },
  { id: "v1000", name: "Together", isGroup: true },
];

export const wordsOf = (text: string): Word[] =>
  text.split(" ").map((word) => ({ text: word, time: null, end: null }));

export const textOf = (words: Word[]) =>
  words.map((w, i) => (w.joinsNext || i === words.length - 1 ? w.text : `${w.text} `)).join("");

export const untimedLine = (text: string): Line => ({ text, time: null, words: wordsOf(text) });

export const BLANK_LINE: Line = { text: "", time: null, words: [] };

export const isBackgroundLine = (line: Line) => line.words.length > 0 && line.words.every((w) => w.background);

export const firstWordTime = (line: Line) => line.words.find((w) => w.time != null)?.time ?? null;

/** Character range each word covers in the line's text. The word-by-word tracker slides over these. */
export const wordSpans = (words: Word[]) => {
  let offset = 0;
  return words.map((word) => {
    const span = { start: offset, end: offset + word.text.length };
    offset = span.end + (word.joinsNext ? 0 : 1);
    return span;
  });
};

export const lineLength = (words: Word[]) => (words.length ? wordSpans(words)[words.length - 1].end : 0);

/** Indexes of `words` grouped into whole words: syllables that join stay together. */
export const groupsOf = (words: Word[]) => {
  const groups: number[][] = [];
  words.forEach((_, i) => {
    if (i === 0 || !words[i - 1].joinsNext) groups.push([]);
    groups[groups.length - 1].push(i);
  });
  return groups;
};
