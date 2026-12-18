import { lineLength, lyrics, settings, song, stampTime, wordSpans } from "@/models";
import { Icon } from "@/components/icons/Icon";
import VoiceMenu from "../VoiceMenu/VoiceMenu";
import HoldTracker from "../HoldTracker/HoldTracker";
import KaraokePreview from "../Preview/KaraokePreview";
import { useEffect } from "react";
import { Card, CardContent } from "../ui/card";
import { ButtonGroup, ButtonGroupSeparator } from "../ui/button-group";
import { Button } from "../ui/button";
import { cn } from "cn";
import { Slider } from "../ui/slider";
import { Drawer, DrawerContent, DrawerHeader, DrawerTrigger, DrawerTitle, DrawerDescription, DrawerFooter } from "../ui/drawer";
import MusicPlayer from "../MusicPlayer/MusicPlayer";

export function LineByLineControl() {
  const atStart = lyrics.use((l) => l.activeLine < 0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        lyrics.prev();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        lyrics.next(stampTime());
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const moveToNextLine = () => {
    lyrics.next(stampTime());
  };

  const moveToPrevLine = () => {
    lyrics.prev();
  };

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "2" || e.code == "Numpad2") {
        e.preventDefault();
        moveToNextLine();
      } else if (e.key == "5" || e.code == "Numpad5") {
        e.preventDefault();
        moveToPrevLine();
      }
    };

    document.addEventListener("keydown", handleKeyPress);

    return () => document.removeEventListener("keydown", handleKeyPress);
  }, []);

  return (
    <SyncControls
      control={
        <ButtonGroup className="mx-auto">
          <Button
            disabled={atStart}
            onClick={moveToPrevLine}
            title="Move UP"
            className="px-14 py-6 rounded-sm"
          >
            <Icon name="chevron-up" className="size-6" />
          </Button>
          <ButtonGroupSeparator />
          <Button title="Move Down" onClick={moveToNextLine} className="px-14 py-6 rounded-sm">
            <Icon name="chevron-down" className="size-6" />
          </Button>
        </ButtonGroup>
      }
    />
  );
}

export function WordByWordControl() {
  const method = settings.use((s) => s.wordSyncMethod);

  return (
    <SyncControls
      control={
        <div className="flex flex-col items-center gap-y-3">
          <ButtonGroup>
            {(["slide", "hold"] as const).map((m) => (
              <Button
                key={m}
                size="sm"
                className="rounded-sm capitalize"
                variant={m === method ? "default" : "secondary"}
                onClick={() => settings.change({ wordSyncMethod: m })}
              >
                {m}
              </Button>
            ))}
          </ButtonGroup>
          {method === "slide" ? <SlideTracker /> : <HoldTracker />}
        </div>
      }
    />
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

  const resetThisLineSync = () => {
    if(length > 0) {
      const startTime = words[0].time;
      if(startTime != null) song.seek(startTime);
    }
    // Reset line sync
    lyrics.resetWordByWord();
    // Seek song back
  }

  return (
    <div className="relative sm:w-115 w-[320px] max-w-[calc(100vw-2rem)]">
      {/* Word start markers, behind the slider */}
      <div className="absolute inset-y-0 left-5 right-5 pointer-events-none">
        {spans.map((span, i) => (
          <div
            key={i}
            className="absolute top-4 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/40"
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
        <Button className="rounded-sm size-8" onClick={resetThisLineSync}>
          <Icon name="restart-line" />
        </Button>
      </div>
    </div>
  );
}

function SyncControls({ control }: { control: React.JSX.Element }) {
  return (
    <Card className="w-full max-w-lg rounded-md border-border py-3 shadow-xl">
      <CardContent className="flex flex-col items-center gap-y-3 px-3">
        <LyricUtils />
        <VoiceMenu />
        {control}
      </CardContent>
    </Card>
  );
}

function LyricUtils() {
  const activeLine = lyrics.use((l) => l.activeLine);
  return (
    <div className="flex items-center justify-center w-full gap-x-2">
      <ButtonGroup>
        <Button
          onClick={() => lyrics.upsertLine(activeLine, "♪", "insert")}
          aria-label="Insert instrumental line below"
          title="Insert instrumental line below"
          variant="secondary"
          size="icon-lg"
        >
          <Icon name="music-note" />
        </Button>
        <Button
          onClick={() => lyrics.upsertLine(activeLine, "", "insert")}
          aria-label="Insert blank line below"
          title="Insert blank line below"
          variant="secondary"
          size="icon-lg"
        >
          <Icon name="line-add" />
        </Button>
        <Button
          onClick={() => lyrics.upsertLine(activeLine, "", "duplicate")}
          aria-label="Duplicate line below"
          title="Duplicate line below"
          variant="secondary"
          size="icon-lg"
        >
          <Icon name="duplicate" />
        </Button>
        <Button
          onClick={() => lyrics.upsertLine(activeLine, "", "remove")}
          aria-label="Remove line below"
          title="Remove line below"
          variant="secondary"
          size="icon-lg"
        >
          <Icon name="line-remove" />
        </Button>
      </ButtonGroup>
      <ButtonGroup>
        <LyricsPreview />
      </ButtonGroup>
    </div>
  );
}

function LyricsPreview() {
  const songName = song.baseName;
  return(
    <Drawer showSwipeHandle>
      <DrawerTrigger
        render={<Button variant="outline" size="icon-lg" title="Lyrics preview" />}
      >
        <Icon name="preview" />
      </DrawerTrigger>
      <DrawerContent className="rounded-sm max-h-dvh min-h-75 duration-300">
        <DrawerHeader>
          <DrawerTitle>
            Lyrics Preview
          </DrawerTitle>
          <DrawerDescription>
            <p className="text-sm animate-marquee font-medium mask-[linear-gradient(to_right,transparent,black_15%,black_85%,transparent)] text-nowrap">
                {songName}
            </p>
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex-1 p-4 sm:w-[80%] w-[95%] mx-auto">
          <KaraokePreview />
        </div>
        <DrawerFooter className="flex items-center justify-center">
          <MusicPlayer />
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}