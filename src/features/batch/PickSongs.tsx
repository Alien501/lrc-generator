import { useRef } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { canSaveToFolder, pickFolder, songsFromFiles } from "@/lib/batch/folder";
import { BATCH_PAGE } from "@/lib/seo";
import { batch } from "@/models";

export function PickSongs() {
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const direct = canSaveToFolder();

  const take = (list: FileList | null) => {
    const songs = songsFromFiles([...(list ?? [])]);
    if (songs.length) batch.choose(songs);
    else toast.error("No songs in there.");
  };

  const onFolder = async () => {
    if (!direct) return folder.current?.click();
    try {
      const songs = await pickFolder();
      if (songs?.length) batch.choose(songs);
      else if (songs) toast.error("No songs in that folder.");
    } catch {
      toast.error("That folder could not be opened.");
    }
  };

  return (
    <main className="row-span-2 flex items-center justify-center p-5 animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out">
      <div className="w-full max-w-md space-y-6">
        <Icon name="library" className="size-12" />
        <div className="space-y-2">
          <h2 className="text-3xl font-semibold tracking-tight">{BATCH_PAGE.heading}</h2>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            {direct
              ? "Lyrics are saved in the folder, beside each song."
              : "You get the lyrics as one ZIP. To save beside each song instead, use Chrome or Edge on a computer."}
          </p>
        </div>
        <div className="flex flex-col gap-y-2">
          <Button size="lg" onClick={onFolder}>
            <Icon name="folder" /> Choose a folder
          </Button>
          <Button size="lg" variant="secondary" onClick={() => files.current?.click()}>
            <Icon name="file-music" /> Choose songs
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Your songs stay on your device. Only their titles and artists are sent, to search for lyrics.
        </p>
        <input
          ref={files}
          type="file"
          accept="audio/*,.lrc,.ttml"
          multiple
          hidden
          onChange={(e) => take(e.target.files)}
        />
        <input
          ref={folder}
          type="file"
          multiple
          hidden
          {...{ webkitdirectory: "" }}
          onChange={(e) => take(e.target.files)}
        />
      </div>
    </main>
  );
}
