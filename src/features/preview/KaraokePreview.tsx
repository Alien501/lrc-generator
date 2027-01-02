import { firstWordTime, groupsOf, type Line, type Singer } from "@/lib/lyrics";
import { Icon } from "@/components/icons/Icon";
import { resolveWordTimings } from "@/lib/wordTiming";
import { lyrics, song } from "@/models";
import { useEffect, useRef, useState } from "react";
import { CreditLine } from "@/features/lyrics/CreditLine";
import { ShareCardDialog } from "@/features/share/ShareCardDialog";
import { VideoDialog } from "@/features/video/VideoDialog";
import { Button } from "@/components/ui/button";

const SHIFT_MS = 50;

/**
 * The lyrics played back the way a music player shows them. In the drawer it checks the sync by eye, with tools to
 * share or shift it; as a page it is for singing along, lyrics only.
 */
export function KaraokePreview({ variant = "drawer" }: { variant?: "drawer" | "page" }) {
  const lines = lyrics.use((l) => l.lines);
  const singers = lyrics.use((l) => l.singers);
  const credit = lyrics.use((l) => l.credit);
  const mode = lyrics.use((l) => l.mode);
  const playing = song.use((s) => lyrics.getIndexBasedOnDuration(s.position, mode === "word"));
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const reading = useReading();

  useEffect(() => {
    if (!reading.active) follow(list.current, refs.current, playing);
  }, [playing, reading.active]);

  const solos = singers.filter((s) => !s.isGroup).map((s) => s.id);

  return (
    <div className={`flex min-h-0 flex-col gap-y-3 ${variant === "page" ? "flex-1" : ""}`}>
      <div
        ref={list}
        onWheel={reading.onTouch}
        onTouchMove={reading.onTouch}
        className={`relative space-y-3 overflow-y-auto px-1 py-4 [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)] ${
          variant === "page" ? "min-h-0 flex-1 space-y-5 py-[30vh]" : "max-h-[50vh] min-h-48"
        }`}
      >
        {lines.map((line, i) => {
          if (!line.text) return null;
          const previous = lines
            .slice(0, i)
            .reverse()
            .find((l) => l.text)?.singer;
          return (
            <div
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
            >
              <PreviewLine
                line={line}
                singer={singers.find((s) => s.id === line.singer)}
                showSinger={!!line.singer && line.singer !== previous}
                alignEnd={solos.indexOf(line.singer ?? "") % 2 === 1}
                state={i === playing ? "playing" : i < playing ? "past" : "upcoming"}
                blur={reading.active ? 0 : Math.min(Math.abs(i - Math.max(playing, 0)), 3) * 0.9}
              />
            </div>
          );
        })}
        {credit && <CreditLine credit={credit} className="pt-2 text-center" />}
      </div>
      {variant === "drawer" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <ShareCardDialog
              startLine={playing}
              trigger={
                <Button size="sm" variant="secondary">
                  <Icon name="share" className="size-4" /> Share lyrics
                </Button>
              }
            />
            <VideoDialog
              startLine={playing}
              trigger={
                <Button size="sm" variant="secondary">
                  <Icon name="video" className="size-4" /> Make a video
                </Button>
              }
            />
          </div>
          <ShiftAll />
        </div>
      )}
    </div>
  );
}

/** Apple's "move into place" spring, no bounce, as the nearest CSS curve; and the wave between lines. */
const SETTLE = { duration: 600, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
const STAGGER_MS = 35;
const DEEPEST = 8;

/**
 * Puts the sung line a third of the way down. The list jumps there and each nearby line then eases in on its own, a
 * little after the one above it, so the lyrics move as a wave, as in Apple Music. Each starts from where it is on
 * screen, so a new line arriving mid-move never makes one jump.
 */
function follow(list: HTMLDivElement | null, lines: (HTMLDivElement | null)[], playing: number) {
  const line = lines[playing];
  if (!list || !line) return;
  const target = Math.max(0, line.offsetTop + line.offsetHeight / 2 - list.clientHeight * 0.35);
  const shift = Math.min(target, list.scrollHeight - list.clientHeight) - list.scrollTop;
  if (Math.abs(shift) < 1) return;
  list.scrollTop += shift;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  lines.forEach((el, i) => {
    if (!el || Math.abs(i - playing) > 20) return;
    const now = new DOMMatrix(getComputedStyle(el).transform).m42;
    el.getAnimations().forEach((a) => a.cancel());
    const delay = Math.min(Math.max(i - playing + 1, 0), DEEPEST) * STAGGER_MS;
    el.animate([{ transform: `translateY(${now + shift}px)` }, { transform: "translateY(0)" }], {
      ...SETTLE,
      delay,
      fill: "backwards",
    });
  });
}

/** Scrolling by hand pauses following and sharpens every line for reading ahead; following comes back after a while. */
function useReading() {
  const [active, setActive] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onTouch = () => {
    setActive(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(false), 3000);
  };
  return { active, onTouch };
}

/** Moves every stamp at once, for lyrics that are all a little early or late. Shows how far, since nothing else on screen does. */
function ShiftAll() {
  const [shiftMs, setShiftMs] = useState(0);
  const shift = (ms: number) => {
    lyrics.shiftAll(ms / 1000);
    setShiftMs((total) => total + ms);
  };

  return (
    <div className="flex items-center gap-x-1">
      <p className="mr-1 text-[13px] text-muted-foreground">Shift all</p>
      <div className="flex items-center rounded-full bg-secondary p-0.5">
        <Button
          size="sm"
          variant="ghost"
          className="rounded-full"
          title="50 ms earlier"
          onClick={() => shift(-SHIFT_MS)}
        >
          −50
        </Button>
        <span aria-live="polite" className="w-16 text-center font-mono text-[13px] font-semibold tabular-nums">
          {shiftMs > 0 ? "+" : ""}
          {shiftMs} ms
        </span>
        <Button size="sm" variant="ghost" className="rounded-full" title="50 ms later" onClick={() => shift(SHIFT_MS)}>
          +50
        </Button>
      </div>
    </div>
  );
}

interface PreviewLineProps {
  line: Line;
  /** Blur in pixels: lines further from the sung one are softer, as in Apple Music. */
  blur: number;
  singer?: Singer;
  showSinger: boolean;
  alignEnd: boolean;
  state: "past" | "playing" | "upcoming";
}

function PreviewLine({ line, blur, singer, showSinger, alignEnd, state }: PreviewLineProps) {
  const start = line.time ?? firstWordTime(line);
  const main = line.words.map((_, i) => i).filter((i) => !line.words[i].background);
  const background = line.words.map((_, i) => i).filter((i) => line.words[i].background);
  const opacity = { playing: "opacity-100 scale-100", upcoming: "opacity-40 scale-95", past: "opacity-25 scale-95" }[
    state
  ];

  return (
    <button
      onClick={() => start != null && song.seek(start)}
      style={{ filter: blur ? `blur(${blur}px)` : undefined }}
      className={`flex w-full flex-col gap-y-0.5 transition-[opacity,scale,filter] duration-300 ease-out ${opacity} ${
        alignEnd ? "origin-right items-end text-right" : "origin-left items-start text-left"
      }`}
    >
      {showSinger && singer && <span className="text-xs font-semibold text-muted-foreground">{singer.name}</span>}
      {main.length > 0 && <Words line={line} indexes={main} playing={state === "playing"} />}
      {background.length > 0 && <Words line={line} indexes={background} playing={state === "playing"} background />}
    </button>
  );
}

function Words({
  line,
  indexes,
  playing,
  background = false,
}: {
  line: Line;
  indexes: number[];
  playing: boolean;
  background?: boolean;
}) {
  const size = background ? "text-xl italic" : "text-[28px] leading-tight tracking-tight";
  const timed = line.words.some((w) => w.time != null);
  if (!playing || !timed) {
    return (
      <p dir="auto" className={`${size} font-bold text-foreground wrap-anywhere`}>
        {indexes.map((i) => line.words[i].text + (line.words[i].joinsNext ? "" : " "))}
      </p>
    );
  }
  return <FillingWords line={line} indexes={indexes} className={size} />;
}

/** Re-renders with the song position; only the playing line does this. */
function FillingWords({ line, indexes, className }: { line: Line; indexes: number[]; className: string }) {
  const position = song.use((s) => s.position);
  const timings = resolveWordTimings(line);
  const groups = groupsOf(line.words)
    .map((g) => g.filter((i) => indexes.includes(i)))
    .filter((g) => g.length);

  return (
    <p dir="auto" className={`${className} flex flex-wrap gap-x-2 font-bold wrap-anywhere`}>
      {groups.map((group) => (
        <span key={group[0]} className="inline-flex">
          {group.map((i) => {
            const t = timings[i];
            const fill = Math.min(Math.max((position - t.start) / (t.end - t.start), 0), 1) * 100;
            return (
              <span
                key={i}
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(to right, var(--foreground) ${fill}%, color-mix(in oklab, var(--muted-foreground) 45%, transparent) ${fill}%)`,
                }}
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
