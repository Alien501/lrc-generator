import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { BATCH_FORMATS } from "@/lib/batch/convert";
import { batch } from "@/models";
import { BatchFooter } from "./BatchFooter";
import { SongRow } from "./SongRow";

export function ChooseSongs() {
  const songs = batch.use((b) => b.songs);
  const format = batch.use((b) => b.format);
  const selected = songs.filter((s) => s.selected).length;
  const replacing = songs.filter((s) => s.selected && s.file.hasLyrics).length;

  return (
    <>
      <main className="overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-3 px-2 py-3 sm:px-4">
          <div className="flex flex-wrap items-end gap-1 px-2">
            <div className="mr-auto">
              <p className="text-2xl font-semibold tracking-tight">{selected} selected</p>
              <p className="text-[13px] text-muted-foreground">of {songs.length} songs</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => batch.selectWhere((s) => !s.file.hasLyrics)}>
              Without lyrics
            </Button>
            <Button size="sm" variant="ghost" onClick={() => batch.selectWhere(() => true)}>
              All
            </Button>
            <Button size="sm" variant="ghost" onClick={() => batch.selectWhere(() => false)}>
              None
            </Button>
          </div>
          <ul>
            {songs.map((song) => (
              <SongRow key={song.id} song={song} choosing />
            ))}
          </ul>
        </div>
      </main>
      <BatchFooter>
        <div className="space-y-1.5">
          <Segmented
            label="Format"
            className="w-full"
            value={format}
            onChange={batch.setFormat}
            options={BATCH_FORMATS.map(({ id, label }) => ({ value: id, label }))}
          />
          <p className="px-1 text-[13px] text-muted-foreground">{BATCH_FORMATS.find((f) => f.id === format)?.about}</p>
        </div>
        <Button size="lg" className="w-full" disabled={selected === 0} onClick={batch.start}>
          Find lyrics for {selected} {selected === 1 ? "song" : "songs"}
        </Button>
        {replacing > 0 && (
          <p className="text-center text-[13px] text-warning">
            {replacing} already {replacing === 1 ? "has" : "have"} lyrics, and a file with the same name will be
            replaced.
          </p>
        )}
      </BatchFooter>
    </>
  );
}
