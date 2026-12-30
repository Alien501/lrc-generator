import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { settings, type SyncMode, type WordSyncMethod } from "@/models";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const STEPS: Record<"line" | WordSyncMethod, string[]> = {
  line: [
    "Press play.",
    "Tap the down arrow the moment each line starts.",
    "Missed one? Tap the up arrow, or use the arrows beside a line to move it. Double-tap a line to edit its text.",
  ],
  hold: [
    "Press play.",
    "Hold the big button while each word is sung. Let go when it ends.",
    "Missed one? Undo, or tap the word to fix its time or split it into syllables.",
  ],
  slide: [
    "Press play.",
    "Slide along the bar as the line is sung. The dots are where words start.",
    "Missed one? Slide back, or tap a word to fix its time or split it into syllables.",
  ],
};

const METHODS: { id: WordSyncMethod; label: string; about: string }[] = [
  { id: "hold", label: "Hold", about: "Press once for each word" },
  { id: "slide", label: "Slide", about: "Follow the line with a slider" },
];

const KEYS: Record<SyncMode, [string, string][]> = {
  line: [
    ["↓ or 2", "Stamp the next line"],
    ["↑ or 5", "Go back a line"],
  ],
  word: [["Space", "Hold for each word"]],
};

const COMMON_KEYS: [string, string][] = [
  ["Enter or 0", "Play or pause"],
  ["1 / 3", "Back or forward 5 s"],
  ["Ctrl Z", "Undo (Shift for redo)"],
];

/** How to sync, in three steps. Opens by itself the first time in word by word, and from the top bar after that. */
export function SyncGuide({ mode }: { mode: SyncMode }) {
  const seen = settings.use((s) => s.guidesSeen);
  const method = settings.use((s) => s.wordSyncMethod);
  const [open, setOpen] = useState(mode === "word" && !seen.includes(mode));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next && !seen.includes(mode)) settings.change({ guidesSeen: [...seen, mode] });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="ghost" size="icon" title="How to sync" />}>
        <Icon name="info" />
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{mode === "line" ? "Sync line by line" : "Sync word by word"}</DialogTitle>
          <DialogDescription className="sr-only">Three steps to sync lyrics</DialogDescription>
        </DialogHeader>

        {mode === "word" && (
          <div className="grid grid-cols-2 gap-2">
            {METHODS.map(({ id, label, about }) => (
              <button
                key={id}
                aria-pressed={id === method}
                onClick={() => settings.change({ wordSyncMethod: id })}
                className={`rounded-xl p-3 text-left transition-colors duration-150 ${id === method ? "bg-primary text-primary-foreground [&_p]:text-primary-foreground/70" : "bg-secondary hover:bg-accent"}`}
              >
                <p className="text-sm font-bold">{label}</p>
                <p className="text-xs text-muted-foreground">{about}</p>
              </button>
            ))}
          </div>
        )}

        <ol className="space-y-3">
          {STEPS[mode === "line" ? "line" : method].map((step, i) => (
            <li key={i} className="flex gap-x-3 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>

        {/* Keys are only worth reading about where there is a keyboard. */}
        <dl className="hidden grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t pt-3 text-xs pointer-fine:grid">
          {[...KEYS[mode], ...COMMON_KEYS].map(([key, action]) => (
            <div key={key} className="contents">
              <dt className="font-mono font-semibold">{key}</dt>
              <dd className="text-muted-foreground">{action}</dd>
            </div>
          ))}
        </dl>

        <Button size="lg" onClick={() => onOpenChange(false)}>
          Got it
        </Button>
      </DialogContent>
    </Dialog>
  );
}
