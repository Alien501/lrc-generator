import { useState, FormEvent, ChangeEvent, useId } from "react";
import { lyrics, resetSession, song } from "@/models";
import { downloadText } from "@/lib/download";
import { EXPORT_FORMATS, mimeTypeOf, renderLyrics, type ExportFormat } from "@/lib/formats/export";
import type { LrcMeta } from "@/lib/formats/lrc";
import { ButtonGroup } from "@/components/ui/button-group";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { copyToClipboard } from "@/lib/utils";

const fields: {
  name: keyof LrcMeta;
  label: string;
  placeholder: string;
  required?: boolean;
}[] = [
  {
    name: "title",
    label: "Title",
    placeholder: "Enter track title",
    required: true,
  },
  { name: "artist", label: "Artist", placeholder: "Enter artist name" },
  { name: "album", label: "Album", placeholder: "Enter album name" },
  { name: "lyricist", label: "Lyricist", placeholder: "Enter lyricist name" },
  {
    name: "length",
    label: "Length",
    placeholder: "Enter song length (e.g., 3:45)",
  },
  { name: "by", label: "By", placeholder: "Enter 'by' information" },
];

const SaveCard = ({ trigger }: { trigger: React.JSX.Element }) => {
  const formId = useId();
  const songName = song.baseName;
  const songDuration = song.use((s) => s.duration);

  const [meta, setMeta] = useState<LrcMeta>({
    title: songName || "",
    artist: "",
    album: "",
    lyricist: "",
    length: songDuration.toString() || "",
    by: "",
  });

  const [format, setFormat] = useState<ExportFormat>("lrc");

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setMeta({ ...meta, [e.target.name]: e.target.value });
  };

  const render = () => renderLyrics(format, lyrics.getState(), meta, songDuration);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    downloadText(render(), `${song.baseName || "lyrics"}.${format}`, mimeTypeOf(format));
  };

  const onSyncAnother = () => {
    resetSession();
    window.location.pathname = "/";
  };

  const onCopy = () => copyToClipboard(render());

  return (
    <Dialog>
      <DialogTrigger>{trigger}</DialogTrigger>

      <DialogContent className="rounded-sm">
        <DialogHeader>
          <DialogTitle>Save/Download</DialogTitle>
        </DialogHeader>

        <ButtonGroup className="w-full">
          {EXPORT_FORMATS.map(({ id, label }) => (
            <Button
              key={id}
              type="button"
              className="flex-1 rounded-sm"
              variant={id === format ? "default" : "secondary"}
              onClick={() => setFormat(id)}
            >
              {label}
            </Button>
          ))}
        </ButtonGroup>
        <p className="text-xs text-muted-foreground">{EXPORT_FORMATS.find((f) => f.id === format)?.about}</p>

        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
          {format === "lrc" && fields.map((field) => (
            <div key={field.name} className="grid gap-2">
              <Label htmlFor={field.name}>{field.label}</Label>
              <Input
                required={field.required}
                id={field.name}
                name={field.name}
                type="text"
                placeholder={field.placeholder}
                value={meta[field.name]}
                onChange={handleChange}
                className="rounded-sm"
              />
            </div>
          ))}
        </form>

        <DialogFooter className="!flex-row items-center justify-between gap-2 sm:justify-between border-t-2 border-t-zinc-200 pt-2">
        <Button onClick={onCopy} type="button" variant="secondary" className="rounded-sm">
            Copy
        </Button>

        <div className="flex items-center gap-2">
            <Button type="submit" form={formId} className="rounded-sm">
            Save
            </Button>
            <Button type="button" variant="outline" className="rounded-sm" onClick={onSyncAnother}>
            Sync Another!
            </Button>
        </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SaveCard;
