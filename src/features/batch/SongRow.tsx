import { Icon, type IconName } from "@/components/icons/Icon";
import { batch, type BatchSong, type BatchStatus } from "@/models";
import { Badge } from "@/components/ui/badge";
import { LyricsPreview } from "@/features/batch/LyricsPreview";

const LOOKS: Record<BatchStatus["state"], { icon: IconName; label: string; className?: string }> = {
  waiting: { icon: "circle", label: "Waiting", className: "opacity-40" },
  working: { icon: "loading", label: "Searching…", className: "animate-spin" },
  saved: { icon: "check", label: "Saved", className: "text-success" },
  review: { icon: "search", label: "To review" },
  missing: { icon: "close", label: "Not found", className: "opacity-50" },
  skipped: { icon: "close", label: "Skipped", className: "opacity-50" },
  failed: { icon: "warning", label: "Failed", className: "text-destructive" },
};

const describe = (status: BatchStatus) =>
  status.state === "saved" ? status.source : status.state === "failed" ? status.error : LOOKS[status.state].label;

/** One song in the batch: a checkbox while choosing, its result after that. */
export function SongRow({ song, choosing = false }: { song: BatchSong; choosing?: boolean }) {
  const slash = song.file.path.lastIndexOf("/");
  const name = song.file.path.slice(slash + 1).replace(/\.[^.]+$/, "");
  const look = LOOKS[song.status.state];
  const details = choosing ? song.file.path.slice(0, Math.max(slash, 0)) : describe(song.status);
  const Row = choosing ? "label" : "div";

  return (
    <li className="[contain-intrinsic-size:auto_52px] [content-visibility:auto]">
      <Row
        className={`flex min-h-16 items-center gap-x-4 rounded-2xl px-3 py-2.5 transition-colors duration-200 ${choosing ? "cursor-pointer hover:bg-secondary" : ""}`}
      >
        {choosing ? (
          <input
            type="checkbox"
            className="size-4 shrink-0 cursor-pointer accent-primary"
            checked={song.selected}
            onChange={() => batch.toggle(song.id)}
          />
        ) : (
          <Icon
            key={song.status.state}
            name={look.icon}
            className={`animate-in fade-in duration-200 ease-out ${look.className ?? ""}`}
          />
        )}
        <div className="min-w-0 flex-1">
          <MiddleTruncated text={name} className="text-[15px] font-semibold" />
          {details && (
            <p
              key={song.status.state}
              className="truncate text-[13px] text-muted-foreground animate-in fade-in duration-200 ease-out"
            >
              {details}
            </p>
          )}
        </div>
        {song.status.state === "saved" && (
          <LyricsPreview
            title={song.facts?.title ?? name}
            artist={song.facts?.artist ?? ""}
            load={async () => batch.savedText(song.id) ?? null}
          />
        )}
        {choosing && song.file.hasLyrics && <Badge variant="secondary">Has lyrics</Badge>}
      </Row>
    </li>
  );
}

/** Long file names keep their end in view: "Some very long na…ver (Live).mp3". */
function MiddleTruncated({ text, className }: { text: string; className?: string }) {
  const tail = text.length > 24 ? text.slice(-12) : "";
  return (
    <p className={`flex min-w-0 ${className ?? ""}`} title={text}>
      <span className="truncate">{tail ? text.slice(0, -12) : text}</span>
      {tail && <span className="shrink-0 whitespace-pre">{tail}</span>}
    </p>
  );
}
