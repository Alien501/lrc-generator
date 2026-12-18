import { isBackgroundLine, lyrics, song } from "@/models";
import { Icon } from "@/components/icons/Icon";
import { useEffect, useRef } from "react";
import { ButtonGroup } from "../ui/button-group";
import { Button } from "../ui/button";
import { formatLrcTime } from "@/lib/time";
import { Input } from "../ui/input";

interface LyricsCardProps {
  text: string;
  time?: number | null;
  index: number;
  isActive: boolean;
}

export default function LyricsCardV2({ text, time = null, isActive, index }: LyricsCardProps) {
  const singerName = lyrics.use((l) => l.singers.find((s) => s.id === l.lines[index]?.singer)?.name);
  const background = lyrics.use((l) => (l.lines[index] ? isBackgroundLine(l.lines[index]) : false));
  const editCardIndex: number | null = lyrics.use((l) => l.editCardIndex);
  const songDuration = song.use((s) => s.duration);
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isActive) {
      requestAnimationFrame(() => {
        cardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });

      // Reset Edit Card Index
      if(editCardIndex != null) {
        lyrics.setEditCardIndex(null);
      }
    }
  }, [isActive]);

  //   useEffect(() => {
  //     const handleLyricsAdjustKeys = (e: KeyboardEvent) => {
  //       if(e.key === "ArrowLeft") {
  //         e.preventDefault();
  //         adjustLyricTimeStamp(-.05);
  //       } else if(e.key === "ArrowRight") {
  //         e.preventDefault();
  //         adjustLyricTimeStamp(.05)
  //       }
  //     }

  //     document.addEventListener('keydown', handleLyricsAdjustKeys);

  //     return () => document.removeEventListener('keydown', handleLyricsAdjustKeys);
  //   }, []);

  const round2 = (n: number) => Math.round(n * 100) / 100;

  const adjustLyricTimeStamp = (number: number) => {
    if(time) {
      const lineTime = time;
  
      const target = Math.min(songDuration, Math.max(0, round2(time + number)));
      const delta = round2(target - lineTime);
  
      if (delta === 0) return;
  
      lyrics.adjustLine(index, delta);
      song.seek(target);
    }
  };

  const onCardClicked = () => {
    if(time) {
      // Just a workaround - Enough for now ig
      lyrics.adjustLine(index, 0);
      song.seek(time);
    };
  }

  const onLyricsEdited = (e: React.ChangeEvent<HTMLInputElement>) => {
    lyrics.renameLine(index, e.target.value);
  };

  return (
    <div
      onDoubleClick={() => lyrics.setEditCardIndex(index)}
      onClick={onCardClicked}
      ref={cardRef}
      className={`hover:cursor-pointer min-h-15 flex items-center justify-between px-2 py-4 bg-card border-2 rounded-sm duration-300 ease-in-out ${isActive ? "border-muted-foreground/50" : "border-card"} hover:bg-muted`}
    >
      {
        (editCardIndex != null && editCardIndex == index) ?
        <Input
          className="rounded-xs flex-1 min-w-0"
          value={text}
          onBlur={() => lyrics.setEditCardIndex(null)}
          onChange={onLyricsEdited}
          autoFocus
        />
        :
        <div>
          {singerName && <p className="text-[11px] font-bold text-muted-foreground">{singerName}</p>}
          <p className={background ? "text-[13px] font-semibold italic text-muted-foreground" : "text-sm font-semibold"}>{text}</p>
        </div>
      }
      <div>
        {(time !== null || time == 0) ? (
          <ButtonGroup>
            <Button
              onClick={(e) => {e.stopPropagation(); adjustLyricTimeStamp(-0.05)}}
              onDoubleClick={(e) => e.stopPropagation()}
              variant="secondary"
            >
              <Icon name="chevron-left" />
            </Button>
            <Button variant="ghost" disabled>
              <p className="font-mono tabular-nums">{formatLrcTime(time)}</p>
            </Button>
            <Button
              onClick={(e) => {e.stopPropagation(); adjustLyricTimeStamp(0.05)}}
              onDoubleClick={(e) => e.stopPropagation()}
              variant="secondary"
            >
              <Icon name="chevron-right" />
            </Button>
          </ButtonGroup>
        ): (
          <div className="w-34"></div>
        )}
      </div>
    </div>
  );
}