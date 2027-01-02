import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileInput } from "@/components/FileInput";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { LyricInput } from "@/features/lyrics/LyricInput";
import { MusicPlayer } from "@/features/player/MusicPlayer";
import { lyrics, song, type SyncMode } from "@/models";

export function Workspace() {
  const title = song.use((s) => s.title || song.baseName);
  const artist = song.use((s) => s.artist);
  const cover = song.use((s) => s.coverUrl);
  const change = useRef<HTMLInputElement>(null!);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-y-5 pt-2 typing:pt-3 typing:pb-3 animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out">
      <div className="flex items-center gap-x-3 typing:hidden">
        <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondary">
          {cover ? (
            <img src={cover} alt="" className="size-full object-cover" />
          ) : (
            <Icon name="music-note" className="size-5 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] leading-tight font-semibold tracking-tight">{title}</h1>
          {artist && <p className="truncate text-sm text-muted-foreground">{artist}</p>}
        </div>
        <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => change.current?.click()}>
          Change
        </Button>
        <FileInput inputRef={change} id="upload-song" accept="audio/*" onFile={song.load} />
      </div>
      <MusicPlayer />
      <LyricInput />
      <StartSync />
    </div>
  );
}

function StartSync() {
  const navigate = useNavigate();
  const hasLyrics = lyrics.use((l) => l.text.trim().length > 0);
  const detected = lyrics.use((l) => (l.uploadedFile ? l.mode : null));
  const synced = lyrics.use((l) => l.lines.some((line) => line.time != null || line.words.some((w) => w.time != null)));
  const [chosen, setChosen] = useState<SyncMode | null>(null);
  const mode = chosen ?? detected ?? "line";
  const label = (value: SyncMode, text: string) => (
    <>
      {text}
      {value === detected && <span className="font-medium opacity-70"> · found</span>}
    </>
  );

  return (
    <div className="space-y-3 pb-5 typing:hidden">
      <Segmented
        label="How to sync"
        className="w-full"
        value={mode}
        onChange={setChosen}
        options={[
          { value: "line", label: label("line", "Line by line") },
          { value: "word", label: label("word", "Word by word") },
        ]}
      />
      <div className="flex gap-x-2">
        {synced && (
          <Button size="lg" variant="secondary" onClick={() => navigate("/sing", { viewTransition: true })}>
            <Icon name="mic" className="size-4" /> Sing along
          </Button>
        )}
        <Button
          size="lg"
          className="flex-1"
          disabled={!hasLyrics}
          onClick={() => navigate(mode === "line" ? "/line" : "/word", { viewTransition: true })}
        >
          Start syncing
        </Button>
      </div>
    </div>
  );
}
