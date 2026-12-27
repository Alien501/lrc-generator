import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { parseLyrics } from "@/lib/formats/parse";
import { firstWordTime } from "@/lib/lyrics";
import { formatClock } from "@/lib/time";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";

interface LyricsPreviewProps {
  title: string;
  artist: string;
  /** Called when opened. Null when the lyrics could not be loaded. */
  load: () => Promise<string | null>;
  /** Shown under the lyrics, such as a button to use them. */
  action?: (close: () => void) => React.ReactNode;
}

/** The whole lyrics, with their times or as plain text. */
export default function LyricsPreview({ title, artist, load, action }: LyricsPreviewProps) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState<string | null>();

  const onOpenChange = async (next: boolean) => {
    setOpen(next);
    if (next && !content) {
      setContent(undefined);
      setContent(await load().catch(() => null));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={<Button size="icon-sm" variant="ghost" className="rounded-sm" title="Preview lyrics" aria-label="Preview lyrics" />}
      >
        <Icon name="preview" />
      </DialogTrigger>
      <DialogContent className="grid-cols-[minmax(0,1fr)] rounded-sm">
        <DialogHeader className="pr-8">
          <DialogTitle className="truncate">{title}</DialogTitle>
          <DialogDescription className="truncate">{artist || "Unknown artist"}</DialogDescription>
        </DialogHeader>
        {content ? (
          <Lyrics content={content} />
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground" role="status">
            {content === undefined ? "Loading…" : "Could not load these lyrics."}
          </p>
        )}
        {action?.(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

const KINDS = { word: "Synced word by word", line: "Synced line by line" };

function Lyrics({ content }: { content: string }) {
  const { lines, isSynced, mode } = parseLyrics(content);
  const [timed, setTimed] = useState(isSynced);

  return (
    <>
      <div className="flex items-center justify-between gap-x-2">
        <Badge variant={isSynced ? "secondary" : "outline"}>{isSynced ? KINDS[mode] : "Plain, no timing"}</Badge>
        {isSynced && (
          <ButtonGroup>
            {[true, false].map((value) => (
              <Button
                key={String(value)}
                size="sm"
                className="rounded-sm"
                aria-pressed={value === timed}
                variant={value === timed ? "default" : "secondary"}
                onClick={() => setTimed(value)}
              >
                {value ? "Synced" : "Plain"}
              </Button>
            ))}
          </ButtonGroup>
        )}
      </div>
      <div className="h-[50dvh] overflow-y-auto rounded-sm bg-muted p-3 text-sm" tabIndex={0}>
        {lines.map((line, i) => {
          const time = line.time ?? firstWordTime(line);
          return (
            <p key={i} className="flex min-h-6 gap-x-3">
              {timed && (
                <span className="w-10 shrink-0 font-mono text-xs leading-5 text-muted-foreground tabular-nums">
                  {line.text && time != null ? formatClock(time) : ""}
                </span>
              )}
              <span className="min-w-0 break-words">{line.text}</span>
            </p>
          );
        })}
      </div>
    </>
  );
}
