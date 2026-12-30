import { useState, type FormEvent } from "react";
import { PROVIDER_LABELS, type LyricsResult } from "@/lib/providers";
import { queryFor } from "@/lib/batch/match";
import { formatClock } from "@/lib/time";
import { batch, type BatchSong } from "@/models";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LyricsPreview } from "@/features/batch/LyricsPreview";

const TIMING_LABELS = { word: "Word by word", line: "Synced", plain: "Plain" };

/** A song the batch was not sure about, beside what it found, for the user to decide. */
export function ReviewCard({ song }: { song: BatchSong }) {
  const facts = song.facts!;
  const options = song.status.state === "review" ? song.status.options : [];
  const [query, setQuery] = useState(queryFor(facts));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  };

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim()) attempt(() => batch.searchAgain(song.id, query.trim()));
  };

  return (
    <article className="space-y-3 rounded-xl bg-secondary p-4">
      <div className="flex items-start justify-between gap-x-2">
        <div className="min-w-0">
          <p className="truncate text-base font-bold">{facts.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {[facts.artist || "Unknown artist", facts.duration > 0 && formatClock(facts.duration)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => batch.skip(song.id)}>
          Skip
        </Button>
      </div>

      <ul className="space-y-1.5">
        {options.map((option) => (
          <Option
            key={`${option.provider}-${option.id}`}
            option={option}
            songDuration={facts.duration}
            disabled={busy}
            onUse={() => attempt(() => batch.accept(song.id, option))}
          />
        ))}
        {options.length === 0 && (
          <li className="py-2 text-center text-xs text-muted-foreground">Nothing found. Try other words.</li>
        )}
      </ul>

      <form onSubmit={onSearch} className="flex gap-x-2">
        <Input
          className="h-10 bg-background dark:bg-page"
          value={query}
          aria-label="Search for other lyrics"
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" className="h-10" disabled={busy}>
          Search
        </Button>
      </form>
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}

interface OptionProps {
  option: LyricsResult;
  songDuration: number;
  disabled: boolean;
  onUse: () => void;
}

function Option({ option, songDuration, disabled, onUse }: OptionProps) {
  return (
    <li className="rounded-lg bg-background p-3 dark:bg-page">
      <div className="flex items-center gap-x-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{option.title}</p>
          <p className="truncate text-xs text-muted-foreground">{option.artist}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Badge variant="secondary">{PROVIDER_LABELS[option.provider]}</Badge>
            {option.timing !== "unknown" && <Badge variant="outline">{TIMING_LABELS[option.timing]}</Badge>}
            <Length option={option.duration} song={songDuration} />
          </div>
        </div>
        <LyricsPreview
          title={option.title}
          artist={option.artist}
          load={async () => (await batch.lookUp(option))?.content ?? null}
          action={(close) => (
            <Button
              size="lg"
              disabled={disabled || option.timing === "plain"}
              onClick={() => {
                close();
                onUse();
              }}
            >
              Use these lyrics
            </Button>
          )}
        />
        <Button size="sm" disabled={disabled || option.timing === "plain"} onClick={onUse}>
          Use
        </Button>
      </div>
    </li>
  );
}

/** A different length usually means a different recording, whose timing will not fit. */
function Length({ option, song }: { option?: number; song: number }) {
  if (option == null || !song) return null;
  const difference = Math.round(option - song);
  return (
    <span className="text-[11px] text-muted-foreground">
      {Math.abs(difference) <= 2 ? "Same length" : `${Math.abs(difference)} s ${difference > 0 ? "longer" : "shorter"}`}
    </span>
  );
}
