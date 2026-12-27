import { lineLength, lyrics, settings, stampTime, wordSpans } from "@/models";
import { Icon, type IconName } from "@/components/icons/Icon";
import EditLineMenu from "../EditLineMenu/EditLineMenu";
import VoiceMenu from "../VoiceMenu/VoiceMenu";
import HoldTracker from "../HoldTracker/HoldTracker";
import PreviewDrawer from "../Preview/PreviewDrawer";
import { useEffect } from "react";
import { isBusy } from "@/lib/keys";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "../ui/button-group";
import { cn } from "cn";
import { Slider } from "../ui/slider";

const NEXT_KEYS = ["ArrowDown", "Numpad2", "Digit2"];
const BACK_KEYS = ["ArrowUp", "Numpad5", "Digit5"];

/** Line by line: down stamps the next line, up steps back. */
export function LineByLineControl() {
  const atStart = lyrics.use((l) => l.activeLine < 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isBusy(e)) return;
      if (NEXT_KEYS.includes(e.code)) lyrics.next(stampTime());
      else if (BACK_KEYS.includes(e.code)) lyrics.prev();
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <SyncCard>
      <LineTools />
      <VoiceMenu />
      <ButtonGroup className="mx-auto">
        <Button disabled={atStart} onClick={lyrics.prev} title="Move up" className="rounded-sm px-14 py-6">
          <Icon name="chevron-up" className="size-6" />
        </Button>
        <ButtonGroupSeparator />
        <Button onClick={() => lyrics.next(stampTime())} title="Move down" className="rounded-sm px-14 py-6">
          <Icon name="chevron-down" className="size-6" />
        </Button>
      </ButtonGroup>
    </SyncCard>
  );
}

function LineTools() {
  const index = lyrics.use((l) => l.activeLine);
  const tools: { icon: IconName; title: string; onClick: () => void; needsLine?: boolean }[] = [
    { icon: "music-note", title: "Insert instrumental line below", onClick: () => lyrics.upsertLine(index, "♪", "insert") },
    { icon: "line-add", title: "Insert blank line below", onClick: () => lyrics.upsertLine(index, "", "insert") },
    { icon: "duplicate", title: "Duplicate this line", onClick: () => lyrics.upsertLine(index, "", "duplicate"), needsLine: true },
    { icon: "line-remove", title: "Remove this line", onClick: () => lyrics.upsertLine(index, "", "remove"), needsLine: true },
  ];

  return (
    <div className="flex w-full items-center justify-center gap-x-2">
      <ButtonGroup>
        {tools.map(({ icon, title, onClick, needsLine }) => (
          <Button key={icon} title={title} aria-label={title} disabled={needsLine && index < 0} onClick={onClick} variant="secondary" size="icon-lg">
            <Icon name={icon} />
          </Button>
        ))}
      </ButtonGroup>
      <PreviewDrawer trigger={<Button variant="outline" size="icon-lg" title="Lyrics preview" />} />
    </div>
  );
}

/** Word by word: hold the big button for each word, or slide along the line. */
export function WordByWordControl() {
  const method = settings.use((s) => s.wordSyncMethod);
  return (
    <SyncCard>
      <div className="flex w-full items-center justify-between gap-x-1">
        <VoiceMenu />
        <EditLineMenu />
        <PreviewDrawer />
      </div>
      {method === "slide" ? <SlideTracker /> : <HoldTracker />}
    </SyncCard>
  );
}

function SlideTracker() {
  const words = lyrics.use((s) => s.lines[s.activeLine]?.words);
  const tracker = lyrics.use((s) => s.tracker);

  const length = words ? lineLength(words) : 0;
  // An empty line still needs some room to slide through.
  const max = Math.max(length, 1);
  const spans = words ? wordSpans(words) : [];

  const first = (v: number | readonly number[]) => (typeof v === "number" ? v : v[0]);

  return (
    <div className="relative w-full py-3">
      {/* Word start markers, behind the slider */}
      <div className="absolute inset-y-0 left-5 right-5 pointer-events-none">
        {spans.map((span, i) => (
          <div
            key={i}
            className="absolute top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/40"
            style={{ left: `${(span.start / max) * 100}%` }}
          />
        ))}
      </div>

      <div className="flex items-center justify-between space-x-1.5">
        <Slider
          value={[tracker]}
          min={0}
          max={max}
          step={0.01}
          disabled={!words}
          onValueChange={(v) => lyrics.track(first(v), stampTime())}
          onValueCommitted={lyrics.finishTrack}
          className={cn(
            "relative",
            "[&_[data-slot=slider-track]]:h-6",
            "[&_[data-slot=slider-track]]:rounded-full",
            "[&_[data-slot=slider-track]]:bg-foreground/10",
            "[&_[data-slot=slider-range]]:rounded-full",
            "[&_[data-slot=slider-range]]:bg-foreground/20",
            "[&_[data-slot=slider-thumb]]:h-8",
            "[&_[data-slot=slider-thumb]]:w-8",
            "[&_[data-slot=slider-thumb]]:rounded-full",
            "[&_[data-slot=slider-thumb]]:border-0",
            "[&_[data-slot=slider-thumb]]:bg-primary",
            "[&_[data-slot=slider-thumb]]:shadow-lg",
            "[&_[data-slot=slider-thumb]]:hover:shadow-xl",
            "[&_[data-slot=slider-thumb]]:cursor-grab",
            "[&_[data-slot=slider-thumb]]:active:cursor-grabbing",
            // hamburger glyph painted with a ::before + box-shadow trick
            "[&_[data-slot=slider-thumb]]:before:content-['']",
            "[&_[data-slot=slider-thumb]]:before:absolute",
            "[&_[data-slot=slider-thumb]]:before:left-1/2",
            "[&_[data-slot=slider-thumb]]:before:top-1/2",
            "[&_[data-slot=slider-thumb]]:before:h-0.5",
            "[&_[data-slot=slider-thumb]]:before:w-4",
            "[&_[data-slot=slider-thumb]]:before:-translate-x-1/2",
            "[&_[data-slot=slider-thumb]]:before:-translate-y-1/2",
            "[&_[data-slot=slider-thumb]]:before:rounded-full",
            "[&_[data-slot=slider-thumb]]:before:bg-primary-foreground",
            "[&_[data-slot=slider-thumb]]:before:shadow-[0_-6px_0_0_var(--primary-foreground),0_6px_0_0_var(--primary-foreground)]",
          )}
        />
      </div>
    </div>
  );
}

function SyncCard({ children }: { children: React.ReactNode }) {
  return (
    <Card className="w-full max-w-lg rounded-md border-border py-3 shadow-xl">
      <CardContent className="flex flex-col items-center gap-y-3 px-3">{children}</CardContent>
    </Card>
  );
}
