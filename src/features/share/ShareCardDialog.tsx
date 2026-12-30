import { CARD_WIDTH, cardHeight, drawLyricsCard, MAX_CARD_LINES, type CardStyle } from "@/lib/shareCard";
import { lyrics, settings, song } from "@/models";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const useCover = (url: string | null) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) return setImage(null);
    const img = new Image();
    img.onload = () => setImage(img);
    img.src = url;
  }, [url]);
  return image;
};

/** Pick a few lines and share them as a picture. The look is saved for next time. */
export function ShareCardDialog({ trigger, startLine }: { trigger: React.JSX.Element; startLine: number }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      const lines = lyrics.getState().lines;
      const from = Math.max(startLine, 0);
      setSelected(
        lines
          .map((_, i) => i)
          .filter((i) => i >= from && lines[i].text)
          .slice(0, 2),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Share lyrics</DialogTitle>
        </DialogHeader>
        {open && <ShareCardEditor selected={selected} onSelect={setSelected} />}
      </DialogContent>
    </Dialog>
  );
}

function ShareCardEditor({ selected, onSelect }: { selected: number[]; onSelect: (lines: number[]) => void }) {
  const style = settings.use((s) => s.shareCard);
  const lines = lyrics.use((l) => l.lines);
  const credit = lyrics.use((l) => l.credit);
  const title = song.use((s) => s.title);
  const artist = song.use((s) => s.artist);
  const cover = useCover(song.use((s) => s.coverUrl));
  const canvas = useRef<HTMLCanvasElement>(null);

  const restyle = (patch: Partial<CardStyle>) => settings.change({ shareCard: { ...style, ...patch } });

  useEffect(() => {
    let cancelled = false;
    document.fonts.load('800 78px "Geist Variable"').finally(() => {
      const ctx = canvas.current?.getContext("2d");
      if (cancelled || !ctx) return;
      const chosen = [...selected].sort((a, b) => a - b).map((i) => lines[i]);
      drawLyricsCard(ctx, { lines: chosen, title, artist, cover, credit }, style);
    });
    return () => {
      cancelled = true;
    };
  }, [selected, lines, style, title, artist, cover, credit]);

  const toggle = (i: number) =>
    onSelect(
      selected.includes(i)
        ? selected.filter((s) => s !== i)
        : selected.length < MAX_CARD_LINES
          ? [...selected, i]
          : selected,
    );

  const share = () =>
    canvas.current?.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `${song.baseName || "lyrics"}-lyrics.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => undefined);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement("a"), { href: url, download: file.name });
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");

  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_16rem]">
      <canvas
        ref={canvas}
        width={CARD_WIDTH}
        height={cardHeight(style)}
        className="mx-auto max-h-[60vh] w-full max-w-sm object-contain"
        style={{ aspectRatio: `${CARD_WIDTH} / ${cardHeight(style)}` }}
      />
      <div className="space-y-3 text-sm">
        <Choice
          label="Shape"
          value={style.shape}
          options={[
            ["square", "Square"],
            ["story", "Story"],
          ]}
          onChange={(shape) => restyle({ shape })}
        />
        <Choice
          label="Background"
          value={style.background}
          options={[
            ["blurredArt", "Blurred art"],
            ["solid", "Solid"],
          ]}
          onChange={(background) => restyle({ background })}
        />
        <Check label="Album art" checked={style.showArtwork} onChange={(showArtwork) => restyle({ showArtwork })} />
        <Check
          label="Song title and artist"
          checked={style.showDetails}
          onChange={(showDetails) => restyle({ showDetails })}
        />
        {credit && (
          <p className="text-xs text-muted-foreground">The lyrics credit is always shown, as the provider asks.</p>
        )}
        <div>
          <p className="mb-1 font-semibold">
            Lines ({selected.length} of {MAX_CARD_LINES})
          </p>
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-secondary p-2">
            {lines.map((line, i) =>
              line.text ? (
                <label key={i} className="flex cursor-pointer items-start gap-x-2 text-xs">
                  <input
                    type="checkbox"
                    checked={selected.includes(i)}
                    onChange={() => toggle(i)}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  {line.text}
                </label>
              ) : null,
            )}
          </div>
        </div>
        <Button className="w-full" disabled={selected.length === 0} onClick={share}>
          Share
        </Button>
      </div>
    </div>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-x-2">
      <span className="font-semibold">{label}</span>
      <Segmented
        label={label}
        value={value}
        onChange={onChange}
        options={options.map(([id, text]) => ({ value: id, label: text }))}
      />
    </div>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-semibold">{label}</span>
      <Switch label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
