import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { MusicPlayer } from "@/features/player/MusicPlayer";
import { KaraokePreview } from "@/features/preview/KaraokePreview";
import { ANDROID_APP_URL } from "@/lib/seo";
import { lyrics, song } from "@/models";

/** The song and its synced lyrics, big, to sing along to. Over the cover when the song has one. */
export function SingAlongPage() {
  const navigate = useNavigate();
  const title = song.use((s) => s.title || song.baseName);
  const artist = song.use((s) => s.artist);
  const cover = song.use((s) => s.coverUrl);
  const ready = song.use((s) => s.file !== null) && lyrics.use((l) => l.lines.length > 0);

  useEffect(() => {
    if (!ready) navigate("/");
    else if (!song.getState().playing) song.play();
  }, [ready, navigate]);

  return (
    <div className={`relative flex h-dvh flex-col overflow-hidden bg-page select-none ${cover ? "dark" : ""}`}>
      {cover && (
        <div aria-hidden className="absolute inset-0 -z-0">
          <img src={cover} alt="" className="size-full scale-125 object-cover blur-3xl" />
          <div className="absolute inset-0 bg-black/50" />
        </div>
      )}
      <header className="relative mx-auto flex h-16 w-full max-w-3xl items-center gap-x-2 px-2 text-foreground sm:px-4">
        <Button variant="ghost" size="icon" title="Back" onClick={() => navigate("/", { viewTransition: true })}>
          <Icon name="arrow-back" />
        </Button>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{artist ? `${artist} · Sing along` : "Sing along"}</p>
        </div>
      </header>
      <main className="relative mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-5 text-foreground">
        <KaraokePreview variant="page" />
      </main>
      <footer className="relative mx-auto w-full max-w-3xl space-y-2 px-4 pt-2 pb-4 text-foreground sm:px-5">
        <MusicPlayer />
        <a
          href={ANDROID_APP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center text-xs text-muted-foreground hover:text-foreground"
        >
          Lyrics like this for Spotify and any player, on your phone: get the Android app
        </a>
      </footer>
    </div>
  );
}
