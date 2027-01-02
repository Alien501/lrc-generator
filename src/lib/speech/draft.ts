import { untimedLine, type Line } from "@/lib/lyrics";
import { SPEECH_LATENESS, type HeardWord } from "./align";

/** A singer breathes between lines: a pause this long starts a new one. */
const PAUSE = 0.5;

/** Past this many words a line breaks at the next small pause, and past MOST_WORDS at any word. */
const MANY_WORDS = 7;
const SMALL_PAUSE = 0.15;
const MOST_WORDS = 12;

/** Lyrics written from what the speech model heard, one line per sung phrase, each timed from its first word. */
export function draftLyrics(heard: HeardWord[]): Line[] {
  const words = heard.filter((w) => w.text.trim()).sort((a, b) => a.start - b.start);
  const phrases: HeardWord[][] = [];
  for (const word of words) {
    const phrase = phrases.at(-1);
    const gap = phrase ? word.start - phrase.at(-1)!.end : Infinity;
    const full = !!phrase && (phrase.length >= MOST_WORDS || (phrase.length >= MANY_WORDS && gap >= SMALL_PAUSE));
    if (!phrase || gap >= PAUSE || full) phrases.push([word]);
    else phrase.push(word);
  }
  return phrases.map((phrase) => ({
    ...untimedLine(phrase.map((w) => w.text.trim()).join(" ")),
    time: Math.max(0, phrase[0].start - SPEECH_LATENESS),
  }));
}
