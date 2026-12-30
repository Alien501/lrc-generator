import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { CreditLine } from "@/features/lyrics/CreditLine";
import { groupsOf, lyrics, song, wordSpans, type Line } from "@/models";
import { WordEditor } from "./WordEditor";

/** The active line, big, between its neighbours. Words fill as they are synced; tap one to edit it. */
export function WordFocus() {
  const lines = lyrics.use((l) => l.lines);
  const activeLine = lyrics.use((l) => l.activeLine);
  const tracker = lyrics.use((l) => l.tracker);
  const credit = lyrics.use((l) => l.credit);
  const [editing, setEditing] = useState<{ line: number; word: number } | null>(null);

  const mainLine = lines[activeLine];
  if (!mainLine) return null;

  // Lines with words, so that stepping skips the blank ones.
  const real = lines.map((_, i) => i).filter((i) => lines[i].text !== "");
  const before = real.filter((i) => i < activeLine);
  const after = real.filter((i) => i > activeLine);
  const selected = editing?.line === activeLine && editing.word < mainLine.words.length ? editing.word : null;

  const goTo = (index: number | undefined) => {
    if (index == null) return;
    const start = lines[index].words[0]?.time;
    if (start != null) song.seek(start);
    lyrics.goToLine(index);
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center py-4">
      <div className="w-full max-w-xl space-y-2">
        <Neighbours lines={lines} indexes={before.slice(-2)} nearest="last" onSelect={goTo} />
        <div className="py-2">
          <div className="px-2 sm:px-4">
            <Button
              className="w-full"
              variant="ghost"
              title="Previous line"
              disabled={!before.length}
              onClick={() => goTo(before[before.length - 1])}
            >
              <Icon name="chevron-up" className="size-6" />
            </Button>
            <TrackedLine
              key={activeLine}
              line={mainLine}
              tracker={tracker}
              selected={selected}
              onSelect={(word) => setEditing({ line: activeLine, word })}
            />
            <Button
              className="w-full"
              variant="ghost"
              title="Next line"
              disabled={!after.length}
              onClick={() => goTo(after[0])}
            >
              <Icon name="chevron-down" className="size-6" />
            </Button>
            {selected != null && (
              <WordEditor
                index={selected}
                onSelect={(word) => setEditing({ line: activeLine, word })}
                onClose={() => setEditing(null)}
              />
            )}
          </div>
        </div>
        <Neighbours lines={lines} indexes={after.slice(0, 4)} nearest="first" onSelect={goTo} />
        {credit && <CreditLine credit={credit} className="px-4 text-center" />}
      </div>
    </div>
  );
}

interface NeighboursProps {
  lines: Line[];
  indexes: number[];
  /** Which end of the list sits next to the active line. The rest only show where there is room. */
  nearest: "first" | "last";
  onSelect: (index: number) => void;
}

function Neighbours({ lines, indexes, nearest, onSelect }: NeighboursProps) {
  const near = nearest === "first" ? 0 : indexes.length - 1;
  return (
    <div className="min-h-7">
      {indexes.map((index, i) => (
        <button
          key={index}
          onClick={() => onSelect(index)}
          className={`w-full truncate px-4 py-0.5 text-center font-semibold text-faded hover:text-foreground ${
            i === near ? "text-lg" : "hidden text-base opacity-60 sm:[@media(min-height:760px)]:block"
          }`}
        >
          {lines[index].text}
        </button>
      ))}
    </div>
  );
}

// Each word fills left-to-right as the tracker passes over it; a word that has been left stays filled.
// Syllables of one word sit together, and background vocals are smaller and italic. Tap a word to edit it.
interface TrackedLineProps {
  line: Line;
  tracker: number;
  selected: number | null;
  onSelect: (index: number) => void;
}

function TrackedLine({ line, tracker, selected, onSelect }: TrackedLineProps) {
  const spans = wordSpans(line.words);

  const fillOf = (i: number) => {
    const word = line.words[i];
    if (word.end !== null) return 100;
    if (word.time === null) return 0;
    const { start, end } = spans[i];
    return Math.min(Math.max((tracker - start) / Math.max(end - start, 1), 0), 1) * 100;
  };

  return (
    <p
      dir="auto"
      className="flex flex-wrap justify-center gap-x-1 py-3 text-3xl wrap-anywhere font-bold tracking-tight animate-in fade-in duration-150 ease-out sm:text-4xl"
    >
      {groupsOf(line.words).map((group) => (
        <span key={group[0]} className="inline-flex">
          {group.map((i) => {
            const word = line.words[i];
            const fill = fillOf(i);
            return (
              <button
                key={i}
                aria-label={`Edit "${word.text}"`}
                aria-pressed={i === selected}
                onClick={() => {
                  if (word.time != null) song.seek(word.time);
                  onSelect(i);
                }}
                className={`relative rounded-lg px-1 transition-colors duration-150 hover:bg-secondary ${i === selected ? "bg-raised shadow-sm" : ""} ${word.background ? "text-xl italic" : ""}`}
              >
                <span
                  className="bg-clip-text text-transparent relative z-1 leading-relaxed"
                  style={{
                    backgroundImage: `linear-gradient(to right, var(--foreground) ${fill}%, var(--faded) ${fill}%)`,
                  }}
                >
                  <span
                    style={{ left: `${fill}%` }}
                    className={`h-8 w-0.75 rounded-full absolute z-5 top-1/2 -translate-1/2 ${fill % 100 === 0 ? "bg-transparent" : "bg-foreground"}`}
                  />
                  {word.text}
                </span>
              </button>
            );
          })}
        </span>
      ))}
    </p>
  );
}
