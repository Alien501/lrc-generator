import { isBackgroundLine, lyrics, song } from "@/models";
import { Icon } from "@/components/icons/Icon";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { formatLrcTime } from "@/lib/time";
import { Input } from "@/components/ui/input";

interface LyricRowProps {
  text: string;
  time?: number | null;
  index: number;
  isActive: boolean;
}

export function LyricRow({ text, time = null, isActive, index }: LyricRowProps) {
  const singerName = lyrics.use((l) => l.singers.find((s) => s.id === l.lines[index]?.singer)?.name);
  const background = lyrics.use((l) => (l.lines[index] ? isBackgroundLine(l.lines[index]) : false));
  const editCardIndex: number | null = lyrics.use((l) => l.editCardIndex);
  const songDuration = song.use((s) => s.duration || Infinity);
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isActive) {
      requestAnimationFrame(() => {
        cardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });

      lyrics.setEditCardIndex(null);
    }
  }, [isActive]);

  const round2 = (n: number) => Math.round(n * 100) / 100;

  const adjustLyricTimeStamp = (number: number) => {
    if (time != null) {
      const lineTime = time;

      const target = Math.min(songDuration, Math.max(0, round2(time + number)));
      const delta = round2(target - lineTime);

      if (delta === 0) return;

      lyrics.adjustLine(index, delta);
      song.seek(target);
    }
  };

  const onCardClicked = () => {
    if (time != null) {
      lyrics.adjustLine(index, 0);
      song.seek(time);
    }
  };

  const onLyricsEdited = (e: React.ChangeEvent<HTMLInputElement>) => {
    lyrics.renameLine(index, e.target.value);
  };

  const color = isActive ? "text-foreground" : time == null ? "text-muted-foreground" : "text-foreground/70";
  // The arrows only show on the line being worked on, but always take their room,
  // so a line keeps its width when it gets a time or becomes active.
  const arrow = isActive && time !== null ? "" : "invisible";

  return (
    <div
      onDoubleClick={() => lyrics.setEditCardIndex(index)}
      onClick={onCardClicked}
      ref={cardRef}
      className={`group flex min-h-16 cursor-pointer items-center justify-between gap-x-3 rounded-2xl py-3 pr-1.5 pl-5 transition-colors duration-150 ease ${isActive ? "bg-secondary" : "hover:bg-secondary/60"}`}
    >
      {editCardIndex != null && editCardIndex == index ? (
        <Input
          className="min-w-0 flex-1 bg-background"
          value={text}
          onBlur={() => lyrics.setEditCardIndex(null)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && lyrics.setEditCardIndex(null)}
          onChange={onLyricsEdited}
          autoFocus
        />
      ) : (
        <div className="min-w-0">
          {singerName && <p className="text-xs font-semibold text-muted-foreground">{singerName}</p>}
          <p
            dir="auto"
            title="Double-click to edit"
            className={
              background
                ? "text-[15px] font-semibold italic text-muted-foreground wrap-anywhere"
                : `text-[17px] leading-snug font-semibold wrap-anywhere transition-colors duration-150 ${color}`
            }
          >
            {text}
          </p>
        </div>
      )}
      <div className="flex shrink-0 items-center">
        <Button
          title="50 ms earlier"
          className={arrow}
          onClick={(e) => {
            e.stopPropagation();
            adjustLyricTimeStamp(-0.05);
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          variant="ghost"
          size="icon-sm"
        >
          <Icon name="chevron-left" className="size-4" />
        </Button>
        <span
          className={`w-20 text-center font-mono text-xs tabular-nums ${time === null ? "invisible" : isActive ? "text-foreground" : "text-muted-foreground"}`}
        >
          {formatLrcTime(time ?? 0)}
        </span>
        <Button
          title="50 ms later"
          className={arrow}
          onClick={(e) => {
            e.stopPropagation();
            adjustLyricTimeStamp(0.05);
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          variant="ghost"
          size="icon-sm"
        >
          <Icon name="chevron-right" className="size-4" />
        </Button>
      </div>
    </div>
  );
}
