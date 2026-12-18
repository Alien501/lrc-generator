import { downloadText } from "@/lib/download";
import { parseLyrics } from "@/lib/formats/parse";
import { matchesLength, PROVIDER_LABELS, ranked, type FetchedLyrics, type LyricsResult, type ProviderId } from "@/lib/providers";
import { formatClock } from "@/lib/time";
import { fetchLyrics, lyrics, song } from "@/models";
import { useState, type FormEvent } from "react";
import CreditLine from "../Credit/CreditLine";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Input } from "../ui/input";

const PROVIDERS = Object.keys(PROVIDER_LABELS) as ProviderId[];
const TIMING_LABELS = { word: "Word", line: "Line", plain: "Plain", unknown: "" };

/** Searches LRC.RED, Unison and LRCLIB at once for lyrics to download or start from. */
export default function FetchLyricsDialog({ trigger }: { trigger: React.JSX.Element }) {
  const [open, setOpen] = useState(false);
  const opened = fetchLyrics.use((f) => f.open);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && !fetchLyrics.getState().query) fetchLyrics.search(song.baseName);
    if (!next) fetchLyrics.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent className="rounded-sm sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{opened ? opened.result.title : "Fetch lyrics"}</DialogTitle>
        </DialogHeader>
        {opened ? <Preview onUse={() => setOpen(false)} /> : <Search />}
      </DialogContent>
    </Dialog>
  );
}

function Search() {
  const query = fetchLyrics.use((f) => f.query);
  const results = fetchLyrics.use((f) => f.results);
  const duration = song.use((s) => s.duration);
  const [text, setText] = useState(query || song.baseName);
  const [only, setOnly] = useState<ProviderId | null>(null);

  const shown = PROVIDERS.filter((p) => !only || p === only);
  const list = ranked(
    shown.flatMap((p) => (results[p]?.state === "done" ? results[p].value : [])),
    duration,
    query,
  );
  const loading = shown.some((p) => results[p]?.state === "loading");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchLyrics.search(text);
  };

  return (
    <div className="flex min-h-0 flex-col gap-y-3">
      <form onSubmit={onSubmit} className="flex gap-x-2">
        <Input className="rounded-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder="Song and artist" />
        <Button type="submit" className="rounded-sm">Search</Button>
      </form>
      <div className="flex flex-wrap gap-1">
        {[null, ...PROVIDERS].map((p) => (
          <Button key={p ?? "all"} size="sm" className="rounded-sm" variant={p === only ? "default" : "outline"} onClick={() => setOnly(p)}>
            {p ? PROVIDER_LABELS[p] : "All"}
          </Button>
        ))}
      </div>
      {loading && <p className="text-xs text-muted-foreground">Searching…</p>}
      {shown.map((p) => {
        const status = results[p];
        return status?.state === "failed" ? (
          <p key={p} className="text-xs text-destructive">{PROVIDER_LABELS[p]}: {status.error}</p>
        ) : null;
      })}
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
        {list.map((result) => (
          <ResultRow key={`${result.provider}-${result.id}`} result={result} matches={matchesLength(result, duration)} />
        ))}
        {!loading && list.length === 0 && query && (
          <p className="py-6 text-center text-sm text-muted-foreground">Nothing found for "{query}".</p>
        )}
      </div>
      {query && <WebSearch query={query} />}
    </div>
  );
}

function ResultRow({ result, matches }: { result: LyricsResult; matches: boolean }) {
  const details = [result.artist, result.album, result.duration != null && formatClock(result.duration)].filter(Boolean).join(" · ");
  return (
    <button
      onClick={() => fetchLyrics.open(result)}
      className={`flex w-full items-center gap-x-3 rounded-sm border bg-card p-2.5 text-left hover:bg-muted ${matches ? "border-green-600/40" : "border-border"}`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{result.title}</p>
        <p className="truncate text-xs text-muted-foreground">{details}</p>
        {matches && <p className="text-[11px] font-semibold text-green-700 dark:text-green-400">Same length as your song</p>}
      </div>
      <div className="flex flex-col items-end gap-1">
        <Badge variant="secondary">{PROVIDER_LABELS[result.provider]}</Badge>
        {result.timing !== "unknown" && <Badge variant="outline">{TIMING_LABELS[result.timing]}</Badge>}
      </div>
    </button>
  );
}

function Preview({ onUse }: { onUse: () => void }) {
  const opened = fetchLyrics.use((f) => f.open)!;
  const status = opened.lyrics;

  return (
    <div className="flex min-h-0 flex-col gap-y-3">
      <p className="text-sm text-muted-foreground">{opened.result.artist}</p>
      <CreditLine credit={opened.result.credit} />
      {status.state === "loading" && <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>}
      {status.state === "failed" && <p className="text-sm text-destructive">{status.error}</p>}
      {status.state === "done" && <FetchedText fetched={status.value} />}
      <div className="flex justify-between gap-x-2">
        <Button variant="ghost" className="rounded-sm" onClick={fetchLyrics.close}>Back</Button>
        {status.state === "done" && (
          <div className="flex gap-x-2">
            <Button
              variant="secondary"
              className="rounded-sm"
              onClick={() => downloadText(status.value.content, `${song.baseName || "lyrics"}.${status.value.extension}`)}
            >
              Download .{status.value.extension}
            </Button>
            <Button
              className="rounded-sm"
              onClick={() => {
                lyrics.useFetched(status.value);
                onUse();
              }}
            >
              Use these
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function FetchedText({ fetched }: { fetched: FetchedLyrics }) {
  const parsed = parseLyrics(fetched.content);
  const lines = parsed.lines.filter((l) => l.text !== "");
  const timing = !parsed.isSynced ? "Plain" : parsed.mode === "word" ? "Word timed" : "Line timed";

  return (
    <>
      <div className="flex gap-1">
        <Badge>{timing}</Badge>
        <Badge variant="secondary">{lines.length} lines</Badge>
        {lines.some((l) => l.singer) && <Badge variant="outline">Singers</Badge>}
      </div>
      <div className="max-h-80 min-h-0 overflow-y-auto rounded-sm bg-muted p-3 text-sm">
        {lines.map((line, i) => {
          const start = line.time ?? line.words.find((w) => w.time != null)?.time ?? null;
          return (
            <p key={i} className="flex gap-x-3 py-0.5">
              {parsed.isSynced && <span className="w-10 shrink-0 text-xs text-muted-foreground">{start != null ? formatClock(start) : ""}</span>}
              <span>{line.text}</span>
            </p>
          );
        })}
      </div>
    </>
  );
}

const WEB_SEARCHES = [
  { name: "Google", url: (q: string) => `https://www.google.com/search?q=${encodeURIComponent(`${q} lyrics`)}` },
  { name: "Genius", url: (q: string) => `https://genius.com/search?q=${encodeURIComponent(q)}` },
  { name: "Musixmatch", url: (q: string) => `https://www.musixmatch.com/search?query=${encodeURIComponent(q)}` },
];

/** For songs the providers do not have: look them up on the web, then paste the lyrics in. */
function WebSearch({ query }: { query: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
      <span>Not here? Search the web, then paste the lyrics in:</span>
      {WEB_SEARCHES.map(({ name, url }) => (
        <a
          key={name}
          href={url(query)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-sm border px-2 py-1 font-semibold text-foreground hover:bg-muted"
        >
          {name}
        </a>
      ))}
    </div>
  );
}
