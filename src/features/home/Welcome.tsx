import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FileInput } from "@/components/FileInput";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { song } from "@/models";

export function Welcome() {
  const navigate = useNavigate();
  const pick = useRef<HTMLInputElement>(null!);

  return (
    <section className="flex flex-1 flex-col justify-center gap-y-10 py-12 animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out">
      <div className="space-y-4">
        <Icon name="file-music" className="size-12" />
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Sync lyrics to any song</h1>
        <p className="max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
          Make LRC and TTML files, line by line or word by word. Your music never leaves your browser.
        </p>
      </div>
      <div className="flex flex-col gap-y-2">
        <Button size="lg" onClick={() => pick.current?.click()}>
          <Icon name="music-note" /> Choose a song
        </Button>
        <Button
          size="lg"
          variant="ghost"
          className="text-muted-foreground"
          onClick={() => navigate("/batch", { viewTransition: true })}
        >
          Lyrics for many songs? Batch download
          <Icon name="chevron-right" className="size-4" />
        </Button>
      </div>
      <FileInput inputRef={pick} id="upload-song" accept="audio/*" onFile={song.load} />
    </section>
  );
}
