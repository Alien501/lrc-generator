import { firstWordTime, groupsOf, type Line, type Singer } from "@/lib/lyrics";
import { Icon } from "@/components/icons/Icon";
import { resolveWordTimings } from "@/lib/wordTiming";
import { lyrics, song } from "@/models";
import { useEffect, useRef } from "react";
import CreditLine from "../Credit/CreditLine";
import ShareCardDialog from "../ShareCard/ShareCardDialog";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";

const SHIFT_STEP = 0.05;

/** The lyrics played back the way a music player shows them, to check the sync by eye. */
export default function KaraokePreview() {
  const lines = lyrics.use((l) => l.lines);
  const singers = lyrics.use((l) => l.singers);
  const credit = lyrics.use((l) => l.credit);
  const mode = lyrics.use((l) => l.mode);
  const playing = song.use((s) => lyrics.getIndexBasedOnDuration(s.position, mode === "word"));
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    refs.current[playing]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [playing]);

  const solos = singers.filter((s) => !s.isGroup).map((s) => s.id);

  return (
    <div className="flex min-h-0 flex-col gap-y-3">
      <div className="max-h-[50vh] min-h-48 space-y-3 overflow-y-auto px-1 py-4 [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)]">
        {lines.map((line, i) => {
          if (!line.text) return null;
          const previous = lines.slice(0, i).reverse().find((l) => l.text)?.singer;
          return (
            <div key={i} ref={(el) => { refs.current[i] = el; }}>
              <PreviewLine
                line={line}
                singer={singers.find((s) => s.id === line.singer)}
                showSinger={!!line.singer && line.singer !== previous}
                alignEnd={solos.indexOf(line.singer ?? "") % 2 === 1}
                state={i === playing ? "playing" : i < playing ? "past" : "upcoming"}
              />
            </div>
          );
        })}
        {credit && <CreditLine credit={credit} className="pt-2 text-center" />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ShareCardDialog
          startLine={playing}
          trigger={
            <Button size="sm" variant="outline" className="rounded-sm">
              <Icon name="share" /> Share lyrics
            </Button>
          }
        />
        <p className="text-xs text-muted-foreground">Everything early or late? Shift all timings.</p>
        <ButtonGroup>
          <Button size="sm" variant="secondary" title="Earlier" onClick={() => lyrics.shiftAll(-SHIFT_STEP)}>
            <Icon name="chevron-left" /> 50 ms
          </Button>
          <Button size="sm" variant="secondary" title="Later" onClick={() => lyrics.shiftAll(SHIFT_STEP)}>
            <Icon name="chevron-right" /> 50 ms
          </Button>
        </ButtonGroup>
      </div>
    </div>
  );
}

interface PreviewLineProps {
  line: Line;
  singer?: Singer;
  showSinger: boolean;
  alignEnd: boolean;
  state: "past" | "playing" | "upcoming";
}

function PreviewLine({ line, singer, showSinger, alignEnd, state }: PreviewLineProps) {
  const start = line.time ?? firstWordTime(line);
  const main = line.words.map((_, i) => i).filter((i) => !line.words[i].background);
  const background = line.words.map((_, i) => i).filter((i) => line.words[i].background);
  const opacity = { playing: "opacity-100 scale-100", upcoming: "opacity-50 scale-95", past: "opacity-30 scale-95" }[state];

  return (
    <button
      onClick={() => start != null && song.seek(start)}
      className={`flex w-full flex-col gap-y-0.5 transition-all duration-300 ${opacity} ${
        alignEnd ? "origin-right items-end text-right" : "origin-left items-start text-left"
      }`}
    >
      {showSinger && singer && <span className="text-xs font-bold text-muted-foreground">{singer.name}</span>}
      {main.length > 0 && <Words line={line} indexes={main} playing={state === "playing"} />}
      {background.length > 0 && <Words line={line} indexes={background} playing={state === "playing"} background />}
    </button>
  );
}

function Words({ line, indexes, playing, background = false }: { line: Line; indexes: number[]; playing: boolean; background?: boolean }) {
  const size = background ? "text-lg italic" : "text-2xl";
  const timed = line.words.some((w) => w.time != null);
  if (!playing || !timed) {
    return <p className={`${size} font-extrabold text-foreground`}>{indexes.map((i) => line.words[i].text + (line.words[i].joinsNext ? "" : " "))}</p>;
  }
  return <FillingWords line={line} indexes={indexes} className={size} />;
}

/** Re-renders with the song position; only the playing line does this. */
function FillingWords({ line, indexes, className }: { line: Line; indexes: number[]; className: string }) {
  const position = song.use((s) => s.position);
  const timings = resolveWordTimings(line);
  const groups = groupsOf(line.words).map((g) => g.filter((i) => indexes.includes(i))).filter((g) => g.length);

  return (
    <p className={`${className} flex flex-wrap gap-x-2 font-extrabold`}>
      {groups.map((group) => (
        <span key={group[0]} className="inline-flex">
          {group.map((i) => {
            const t = timings[i];
            const fill = Math.min(Math.max((position - t.start) / (t.end - t.start), 0), 1) * 100;
            return (
              <span
                key={i}
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: `linear-gradient(to right, var(--foreground) ${fill}%, color-mix(in oklab, var(--muted-foreground) 45%, transparent) ${fill}%)` }}
              >
                {line.words[i].text}
              </span>
            );
          })}
        </span>
      ))}
    </p>
  );
}
