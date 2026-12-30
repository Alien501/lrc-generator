import { isSynced, lyrics, stampTime } from "@/models";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { isBusy } from "@/lib/keys";

/**
 * Word sync by holding: press when a word starts, release when it ends. Space works the same way,
 * so a keyboard can sync without looking.
 */
export function HoldPad() {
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
      if (e.code !== "Space" || isBusy(e)) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space" || !held) return;
      e.preventDefault();
      release();
    };
    document.addEventListener("keydown", down);
    document.addEventListener("keyup", up);
    // The key or finger can come up where the page cannot see it.
    window.addEventListener("blur", release);
    return () => {
      document.removeEventListener("keydown", down);
      document.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  });

  if (next == null && !held) return <NextLine />;

  return (
    <button
      onPointerDown={(e) => {
        // Captured, so a thumb that wanders off the pad still holds the word.
        e.currentTarget.setPointerCapture(e.pointerId);
        press();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      className={`flex h-[72px] w-full touch-none select-none flex-col items-center justify-center rounded-full px-6 transition-[transform,background-color] duration-150 ease-out ${
        held ? "scale-[0.97] bg-success text-background" : "bg-primary text-primary-foreground"
      }`}
    >
      <span className="text-xs font-medium opacity-70">{held ? "Let go when it ends" : "Hold while you hear"}</span>
      {next != null && <span className="max-w-full truncate text-xl leading-tight font-bold">{next}</span>}
    </button>
  );
}

/** On a line that is done, the way to the next one that is not. */
function NextLine() {
  const next = lyrics.use((l) =>
    l.lines.findIndex((line, i) => i > l.activeLine && line.text !== "" && !isSynced(line, "word")),
  );
  const text = lyrics.use((l) => l.lines[next]?.text);

  return (
    <Button
      variant="secondary"
      disabled={text == null}
      onClick={() => lyrics.goToLine(next)}
      className="h-[72px] w-full flex-col gap-y-0.5 rounded-full"
    >
      <span className="text-xs font-medium opacity-70">
        {text == null ? "All done from here. Save it above." : "This line is done. Next:"}
      </span>
      {text != null && <span className="max-w-full truncate text-sm font-bold">{text}</span>}
    </Button>
  );
}
