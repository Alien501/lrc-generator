import { cn } from "cn";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AutoSyncDialog } from "@/features/autoSync/AutoSyncDialog";
import { PreviewDrawer } from "@/features/preview/PreviewDrawer";
import { lineLength, lyrics, settings, stampTime, wordSpans } from "@/models";
import { EditLineMenu } from "./EditLineMenu";
import { HoldPad } from "./HoldPad";
import { VoiceMenu } from "./VoiceMenu";

export function WordControls() {
  const method = settings.use((s) => s.wordSyncMethod);
  return (
    <div className="space-y-3">
      <div className="flex w-full items-center justify-between gap-x-1">
        <VoiceMenu />
        <AutoSyncDialog
          trigger={
            <Button variant="ghost">
              <Icon name="auto-sync" /> Auto-sync
            </Button>
          }
        />
        <EditLineMenu />
        <PreviewDrawer />
      </div>
      {method === "slide" ? <SlideBar /> : <HoldPad />}
    </div>
  );
}

function SlideBar() {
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
