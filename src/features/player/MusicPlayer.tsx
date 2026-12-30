import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons/Icon";
import { song } from "@/models";
import { isTyping } from "@/lib/keys";
import { formatClock } from "@/lib/time";
import { useEffect, useRef, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function MusicPlayer() {
  const playing = song.use((s) => s.playing);
  const songDuration = song.use((s) => s.duration);
  const currentTimeStamp = song.use((s) => s.position);
  const progress = song.use((s) => (s.duration ? (s.position / s.duration) * 100 : 0));

  const barRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragPercent, setDragPercent] = useState<number>(0);

  const getPercent = (clientX: number) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return 0;
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1) * 100;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setDragPercent(getPercent(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setDragPercent(getPercent(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    song.seek((getPercent(e.clientX) / 100) * songDuration);
    setIsDragging(false);
  };

  const displayProgress = isDragging ? dragPercent : progress;
  const displayTime = isDragging ? (dragPercent / 100) * songDuration : currentTimeStamp;

  useEffect(() => {
    const handleMusicControlsKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      // Someone moving by keyboard uses Enter to press the button they are on.
      if (e.key === "Enter" && e.target instanceof Element && e.target.matches("button:focus-visible, a:focus-visible"))
        return;
      if (e.key === "Enter" || e.key === "0") {
        e.preventDefault();
        song.toggle();
      }
    };

    const handleMusicTimeline = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      const { position, duration } = song.getState();

      if (e.key === "1" || e.code === "Numpad1") {
        e.preventDefault();
        song.seek(Math.max(position - 5, 0));
      } else if (e.key === "3" || e.code === "Numpad3") {
        e.preventDefault();
        song.seek(Math.min(duration, position + 5));
      }
    };

    document.addEventListener("keydown", handleMusicControlsKey);
    document.addEventListener("keydown", handleMusicTimeline);

    return () => {
      document.removeEventListener("keydown", handleMusicControlsKey);
      document.removeEventListener("keydown", handleMusicTimeline);
    };
  }, []);

  return (
    <div className="flex w-full items-center gap-x-1">
      <button
        onClick={song.toggle}
        title={playing ? "Pause" : "Play"}
        className="mr-2 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-160 ease-out active:scale-[0.97]"
      >
        <Icon name={playing ? "pause" : "play"} className="size-6" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          ref={barRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => setIsDragging(false)}
          className="group relative cursor-pointer touch-none py-2"
        >
          <div
            className={`h-1.5 overflow-hidden rounded-full bg-secondary transition-[scale] duration-150 ease-out ${isDragging ? "" : "scale-y-[0.67] group-hover:scale-y-100"}`}
          >
            <div className="h-full bg-primary" style={{ width: `${displayProgress}%` }} />
          </div>
          <div
            className={`pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary transition-[scale] duration-150 ease-out ${isDragging ? "" : "scale-[0.72]"}`}
            style={{ left: `${displayProgress}%` }}
          />
        </div>
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
            {formatClock(displayTime)}
          </p>
          <p className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
            {formatClock(songDuration)}
          </p>
        </div>
      </div>
      <Button
        title="-5s"
        onClick={() => song.seek(Math.max(currentTimeStamp - 5, 0))}
        variant="ghost"
        size="icon"
        className="ml-1"
      >
        <Icon name="rewind-5" />
      </Button>
      <Button
        title="+5s"
        onClick={() => song.seek(Math.min(songDuration, currentTimeStamp + 5))}
        variant="ghost"
        size="icon"
      >
        <Icon name="forward-5" />
      </Button>
      <PlaybackSpeedControl />
    </div>
  );
}

const PlaybackSpeedControl = () => {
  const playbackRates = [0.25, 0.5, 1, 1.5, 2];
  const playbackRate = song.use((s) => s.playbackRate);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            title="Playback speed"
            variant="ghost"
            size="sm"
            className="px-2 font-mono text-[13px] font-semibold tabular-nums"
          />
        }
      >
        {playbackRate}×
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup>
          <DropdownMenuLabel>Playback Speed</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={playbackRate} onValueChange={(v: number) => song.setPlaybackRate(v || 1)}>
            {playbackRates.map((rate) => (
              <DropdownMenuRadioItem key={rate} value={rate}>
                {rate}x
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
