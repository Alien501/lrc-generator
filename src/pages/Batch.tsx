import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import ReviewCard from "@/components/Batch/ReviewCard";
import SongRow from "@/components/Batch/SongRow";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { BATCH_FORMATS } from "@/lib/batch/convert";
import { canSaveToFolder, pickFolder, songsFromFiles } from "@/lib/batch/folder";
import { downloadBlob } from "@/lib/download";
import { BATCH_PAGE } from "@/lib/seo";
import { batch } from "@/models";

/** Lyrics for a whole folder of songs: choose, download, then look over the unsure ones. */
export function BatchPage() {
  const navigate = useNavigate();
  const phase = batch.use((b) => b.phase);
  const isEmpty = batch.use((b) => b.songs.length === 0);
  const running = phase === "running";
  const unsaved = batch.use((b) => b.ready > 0);

  useEffect(() => {
    const before = document.title;
    document.title = BATCH_PAGE.title;
    return () => {
      document.title = before;
    };
  }, []);

  // Closing the tab would stop the run, and lose lyrics that are not downloaded yet.
  useEffect(() => {
    if (!running && !unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running, unsaved]);

  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[60px_1fr_auto] overflow-hidden bg-page">
      <header className="flex items-center gap-x-3 border-b bg-card px-2 shadow-md sm:px-4">
        <Button variant="secondary" size="icon-lg" className="rounded-sm" title="Back" onClick={() => navigate("/")}>
          <Icon name="arrow-back" />
        </Button>
        <h1 className="flex-1 text-sm font-semibold">Batch download</h1>
        {!isEmpty && !running && (
          <Button variant="secondary" className="rounded-sm" onClick={batch.reset}>
            Start over
          </Button>
        )}
      </header>
      {isEmpty ? <Pick /> : phase === "choose" ? <Choose /> : <Progress />}
    </div>
  );
}

function Pick() {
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
    <main className="row-span-2 flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-md border bg-card p-5 text-center shadow-sm">
        <Icon name="library" className="size-10" />
        <div className="space-y-1">
          <h2 className="font-semibold">{BATCH_PAGE.heading}</h2>
          <p className="text-sm text-muted-foreground">
            {direct
              ? "Lyrics are saved in the folder, beside each song."
              : "You get the lyrics as one ZIP. To save beside each song instead, use Chrome or Edge on a computer."}
          </p>
        </div>
        <div className="flex flex-col gap-y-2">
          <Button className="rounded-sm py-5" onClick={onFolder}>
            <Icon name="folder" /> Choose a folder
          </Button>
          <Button variant="secondary" className="rounded-sm py-5" onClick={() => files.current?.click()}>
            <Icon name="file-music" /> Choose songs
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Your songs stay on your device. Only their titles and artists are sent, to search for lyrics.
        </p>
        <input ref={files} type="file" accept="audio/*,.lrc,.ttml" multiple hidden onChange={(e) => take(e.target.files)} />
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

function Choose() {
  const songs = batch.use((b) => b.songs);
  const format = batch.use((b) => b.format);
  const selected = songs.filter((s) => s.selected).length;
  const replacing = songs.filter((s) => s.selected && s.file.hasLyrics).length;

  return (
    <>
      <main className="overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-3 p-3">
          <div className="flex flex-wrap items-center gap-1">
            <p className="mr-auto text-sm font-semibold">
              {selected} of {songs.length} selected
            </p>
            <Button size="sm" variant="outline" className="rounded-sm" onClick={() => batch.selectWhere((s) => !s.file.hasLyrics)}>
              Without lyrics
            </Button>
            <Button size="sm" variant="outline" className="rounded-sm" onClick={() => batch.selectWhere(() => true)}>All</Button>
            <Button size="sm" variant="outline" className="rounded-sm" onClick={() => batch.selectWhere(() => false)}>None</Button>
          </div>
          <ul className="divide-y rounded-sm border bg-card">
            {songs.map((song) => (
              <SongRow key={song.id} song={song} choosing />
            ))}
          </ul>
        </div>
      </main>
      <Footer>
        <div className="space-y-1.5">
          <ButtonGroup className="w-full">
            {BATCH_FORMATS.map(({ id, label }) => (
              <Button
                key={id}
                size="sm"
                className="flex-1 rounded-sm"
                variant={id === format ? "default" : "secondary"}
                onClick={() => batch.setFormat(id)}
              >
                {label}
              </Button>
            ))}
          </ButtonGroup>
          <p className="text-xs text-muted-foreground">{BATCH_FORMATS.find((f) => f.id === format)?.about}</p>
        </div>
        <Button className="w-full rounded-sm py-5" disabled={selected === 0} onClick={batch.start}>
          Find lyrics for {selected} {selected === 1 ? "song" : "songs"}
        </Button>
        {replacing > 0 && (
          <p className="text-center text-xs text-muted-foreground">
            {replacing} already {replacing === 1 ? "has" : "have"} lyrics, and a file with the same name will be replaced.
          </p>
        )}
      </Footer>
    </>
  );
}

function Progress() {
  const songs = batch.use((b) => b.songs);
  const phase = batch.use((b) => b.phase);
  const notice = batch.use((b) => b.notice);
  const ready = batch.use((b) => b.ready);

  const chosen = songs.filter((s) => s.selected);
  const count = (state: string) => chosen.filter((s) => s.status.state === state).length;
  const done = chosen.length - count("waiting") - count("working");
  const review = chosen.filter((s) => s.status.state === "review");
  const rest = chosen.filter((s) => s.status.state !== "review");
  const summary = [
    [count("saved"), "saved"],
    [review.length, "to review"],
    [count("missing"), "not found"],
    [count("failed"), "failed"],
    [count("skipped"), "skipped"],
  ].filter(([n, label]) => n || label === "saved");

  return (
    <>
      <main className="overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-4 p-3">
          <div className="space-y-2 rounded-sm border bg-card p-3" role="status">
            <div className="flex items-center justify-between text-sm font-semibold tabular-nums">
              <span>{summary.map(([n, label]) => `${n} ${label}`).join(" · ")}</span>
              <span className="text-muted-foreground">{done} / {chosen.length}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary transition-[width]" style={{ width: `${(done / Math.max(chosen.length, 1)) * 100}%` }} />
            </div>
            {notice && <p className="text-xs text-muted-foreground">{notice}</p>}
          </div>

          {review.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">Is this the right song?</h2>
              {review.map((song) => (
                <ReviewCard key={song.id} song={song} />
              ))}
            </section>
          )}

          <ul className="divide-y rounded-sm border bg-card empty:hidden">
            {rest.map((song) => (
              <SongRow key={song.id} song={song} />
            ))}
          </ul>
        </div>
      </main>
      <Footer>
        <div className="flex gap-x-2">
          {phase === "running" && <Action onClick={batch.pause} variant="secondary">Pause</Action>}
          {phase === "paused" && <Action onClick={batch.start}>Carry on</Action>}
          {phase !== "done" && <Action onClick={batch.stop} variant="secondary">Stop</Action>}
          {phase === "done" && count("waiting") > 0 && <Action onClick={batch.start} variant="secondary">Carry on with {count("waiting")}</Action>}
          {phase === "done" && count("failed") > 0 && <Action onClick={batch.retryFailed} variant="secondary">Try failed again</Action>}
          {ready > 0 && phase !== "running" && (
            <Action onClick={() => downloadBlob(batch.zip(), "lyrics.zip")}>
              <Icon name="download" /> Download {ready} as ZIP
            </Action>
          )}
        </div>
      </Footer>
    </>
  );
}

function Action(props: React.ComponentProps<typeof Button>) {
  return <Button className="flex-1 rounded-sm py-5" {...props} />;
}

function Footer({ children }: { children: React.ReactNode }) {
  return (
    <footer className="border-t bg-card shadow-md has-[>div>div:only-child:empty]:hidden">
      <div className="mx-auto max-w-2xl space-y-2 p-3 empty:hidden">{children}</div>
    </footer>
  );
}
