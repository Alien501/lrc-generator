import { Icon, type IconName } from "@/components/icons/Icon";
import { batch, type BatchSong, type BatchStatus } from "@/models";
import { Badge } from "../ui/badge";
import LyricsPreview from "./LyricsPreview";

const LOOKS: Record<BatchStatus["state"], { icon: IconName; label: string; className?: string }> = {
  waiting: { icon: "circle", label: "Waiting", className: "opacity-40" },
  working: { icon: "loading", label: "Searching…", className: "animate-spin" },
  saved: { icon: "check", label: "Saved", className: "text-green-700 dark:text-green-400" },
  review: { icon: "search", label: "To review" },
  missing: { icon: "close", label: "Not found", className: "opacity-50" },
  skipped: { icon: "close", label: "Skipped", className: "opacity-50" },
  failed: { icon: "warning", label: "Failed", className: "text-destructive" },
};

const describe = (status: BatchStatus) =>
  status.state === "saved" ? status.source : status.state === "failed" ? status.error : LOOKS[status.state].label;

/** One song in the batch: a checkbox while choosing, its result after that. */
export default function SongRow({ song, choosing = false }: { song: BatchSong; choosing?: boolean }) {
  const slash = song.file.path.lastIndexOf("/");
  const name = song.file.path.slice(slash + 1).replace(/\.[^.]+$/, "");
  const look = LOOKS[song.status.state];
  const details = choosing ? song.file.path.slice(0, Math.max(slash, 0)) : describe(song.status);
  const Row = choosing ? "label" : "div";

  return (
    <li className="[contain-intrinsic-size:auto_52px] [content-visibility:auto]">
      <Row className={`flex min-h-13 items-center gap-x-3 px-3 py-2 ${choosing ? "cursor-pointer hover:bg-muted" : ""}`}>
        {choosing ? (
          <input type="checkbox" className="size-4 accent-primary" checked={song.selected} onChange={() => batch.toggle(song.id)} />
        ) : (
          <Icon name={look.icon} className={look.className} />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          {details && <p className="truncate text-xs text-muted-foreground">{details}</p>}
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
