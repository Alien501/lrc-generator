import { lyrics, song, stampTime } from "@/models";
import { Icon } from "@/components/icons/Icon";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";

/**
 * Word sync by holding: press when a word starts, release when it ends. Space works the same way,
 * so a keyboard can sync without looking. Undo steps back a word.
 */
export default function HoldTracker() {
  const [held, setHeld] = useState(false);
  const next = lyrics.use((l) => {
    const index = lyrics.nextHeldWord(l);
    return index == null ? null : l.lines[l.activeLine].words[index].text;
  });

  const press = () => {
    if (held || next == null) return;
    setHeld(true);
    lyrics.holdStart(stampTime());
  };

  const release = () => {
    if (!held) return;
    setHeld(false);
    lyrics.holdEnd(stampTime());
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      press();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      release();
    };
    document.addEventListener("keydown", down);
    document.addEventListener("keyup", up);
    return () => {
      document.removeEventListener("keydown", down);
      document.removeEventListener("keyup", up);
    };
  });

  const resetLine = () => {
    const start = lyrics.getState().lines[lyrics.getState().activeLine]?.words[0]?.time;
    if (start != null) song.seek(start);
    lyrics.resetWordByWord();
  };

  return (
    <div className="flex w-[320px] max-w-[calc(100vw-2rem)] items-center gap-x-2 sm:w-115">
      <Button variant="secondary" className="size-12 rounded-full" title="Undo last word" onClick={lyrics.undoHold}>
        <Icon name="undo" className="size-6" />
      </Button>
      <button
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        disabled={next == null}
        className={`h-12 flex-1 touch-none select-none truncate rounded-full border px-4 text-sm font-bold transition-colors ${
          held ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-foreground"
        } disabled:opacity-50`}
      >
        {held ? "Release when it ends" : next == null ? "Line done" : `Hold for "${next}" (or Space)`}
      </button>
      <Button className="size-12 rounded-full" title="Redo this line" onClick={resetLine}>
        <Icon name="restart-line" className="size-6" />
      </Button>
    </div>
  );
}
