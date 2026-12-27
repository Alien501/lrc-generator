import { groupsOf, lettersOf, lyrics, song } from "@/models";
import { Icon } from "@/components/icons/Icon";
import { formatLrcTime } from "@/lib/time";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";

const STEP = 0.05;
/** How long to play a word that has no end yet. */
const UNKNOWN_LENGTH = 0.8;

interface WordEditorProps {
  /** Index of the word, or syllable, being edited in the active line. */
  index: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}

/** One word up close: fix when it starts and ends, hear it, and cut it into syllables. */
export default function WordEditor({ index, onSelect, onClose }: WordEditorProps) {
  const words = lyrics.use((l) => l.lines[l.activeLine]?.words);
  const word = words?.[index];
  if (!words || !word) return null;

  const group = groupsOf(words).find((g) => g.includes(index)) ?? [index];
  const { time, end } = word;

  return (
    <section aria-label={`Edit "${word.text}"`} className="space-y-3 border-t px-1 pt-3 pb-3">
      <div className="flex items-center justify-between">
        <Button
          size="sm"
          variant="secondary"
          className="rounded-sm"
          disabled={time == null}
          onClick={() => time != null && song.playPart(time, end ?? time + UNKNOWN_LENGTH)}
        >
          <Icon name="play" /> Play
        </Button>
        <p className="truncate px-2 text-sm font-bold">{word.text}</p>
        <Button size="icon-sm" variant="ghost" className="rounded-sm" aria-label="Close word editor" onClick={onClose}>
          <Icon name="close" />
        </Button>
      </div>

      {time == null ? (
        <p className="text-center text-xs text-muted-foreground">Not synced yet.</p>
      ) : (
        <div className="space-y-1.5">
          <Edge label="Starts" time={time} onNudge={(delta) => lyrics.nudgeWord(index, "time", delta)} />
          {end != null && <Edge label="Ends" time={end} onNudge={(delta) => lyrics.nudgeWord(index, "end", delta)} />}
        </div>
      )}

      <Syllables group={group} selected={index} onSelect={onSelect} />
    </section>
  );
}

function Edge({ label, time, onNudge }: { label: string; time: number; onNudge: (delta: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-x-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <ButtonGroup>
        <Button size="sm" variant="secondary" aria-label={`${label} 50 ms earlier`} onClick={() => onNudge(-STEP)}>
          <Icon name="chevron-left" />
        </Button>
        <span className="flex w-24 items-center justify-center bg-secondary font-mono text-xs tabular-nums">{formatLrcTime(time)}</span>
        <Button size="sm" variant="secondary" aria-label={`${label} 50 ms later`} onClick={() => onNudge(STEP)}>
          <Icon name="chevron-right" />
        </Button>
      </ButtonGroup>
    </div>
  );
}

/** The word's letters with a gap between each: tap a gap to cut there, tap a cut to join it again. */
function Syllables({ group, selected, onSelect }: { group: number[]; selected: number; onSelect: (index: number) => void }) {
  const words = lyrics.use((l) => l.lines[l.activeLine].words);
  const parts = group.map((i) => ({ index: i, letters: lettersOf(words[i].text) }));
  if (parts.length === 1 && parts[0].letters.length < 2) return null;

  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">
        {parts.length > 1 ? "Tap a line to join" : "Tap between letters to split into syllables"}
      </p>
      <div className="flex flex-wrap items-center justify-center rounded-sm bg-muted px-1 py-1">
        {parts.map(({ index, letters }, p) => (
          <span key={index} className="contents">
            {letters.map((letter, i) => (
              <span key={i} className="contents">
                {i > 0 && (
                  <Gap
                    label={`Split after "${letters.slice(0, i).join("")}"`}
                    onClick={() => {
                      lyrics.splitWord(index, i);
                      onSelect(index);
                    }}
                  />
                )}
                <button
                  onClick={() => onSelect(index)}
                  className={`text-xl font-extrabold ${index === selected ? "" : "text-muted-foreground"}`}
                >
                  {letter}
                </button>
              </span>
            ))}
            {p < parts.length - 1 && (
              <Gap
                cut
                label={`Join "${letters.join("")}" and "${parts[p + 1].letters.join("")}"`}
                onClick={() => {
                  lyrics.joinWord(index);
                  onSelect(index);
                }}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

function Gap({ label, cut = false, onClick }: { label: string; cut?: boolean; onClick: () => void }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`group flex h-10 items-center justify-center ${cut ? "w-6" : "w-4"}`}
    >
      <span
        className={`w-0.5 rounded-full transition-all ${
          cut ? "h-7 bg-foreground" : "h-3 bg-foreground/20 group-hover:h-7 group-hover:bg-foreground/60"
        }`}
      />
    </button>
  );
}
