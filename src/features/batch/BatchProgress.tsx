import { Icon } from "@/components/icons/Icon";
import { downloadBlob } from "@/lib/download";
import { batch } from "@/models";
import { BatchAction as Action, BatchFooter } from "./BatchFooter";
import { ReviewCard } from "./ReviewCard";
import { SongRow } from "./SongRow";

export function BatchProgress() {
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
        <div className="mx-auto max-w-2xl space-y-6 px-2 py-3 sm:px-4">
          <div className="space-y-2.5 px-2" role="status">
            <div className="flex items-end justify-between">
              <h2 className="text-3xl font-semibold tracking-tight">
                {phase === "running" ? "Finding lyrics" : phase === "paused" ? "Paused" : "Finished"}
              </h2>
              <span className="font-mono text-sm text-muted-foreground tabular-nums">
                {done} / {chosen.length}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full bg-primary transition-[width] duration-300 ease-linear"
                style={{ width: `${(done / Math.max(chosen.length, 1)) * 100}%` }}
              />
            </div>
            <p className="text-sm font-medium tabular-nums">
              {summary.map(([n, label]) => `${n} ${label}`).join(" · ")}
            </p>
            {notice && <p className="text-[13px] text-muted-foreground">{notice}</p>}
          </div>

          {review.length > 0 && (
            <section className="space-y-2">
              <h2 className="px-2 text-lg font-bold">Pick the right lyrics</h2>
              {review.map((song) => (
                <ReviewCard key={song.id} song={song} />
              ))}
            </section>
          )}

          <ul className="empty:hidden">
            {rest.map((song) => (
              <SongRow key={song.id} song={song} />
            ))}
          </ul>
        </div>
      </main>
      <BatchFooter>
        <div className="flex gap-x-2">
          {phase === "running" && (
            <Action onClick={batch.pause} variant="secondary">
              Pause
            </Action>
          )}
          {phase === "paused" && <Action onClick={batch.start}>Carry on</Action>}
          {phase !== "done" && (
            <Action onClick={batch.stop} variant="secondary">
              Stop
            </Action>
          )}
          {phase === "done" && count("waiting") > 0 && (
            <Action onClick={batch.start} variant="secondary">
              Carry on with {count("waiting")}
            </Action>
          )}
          {phase === "done" && count("failed") > 0 && (
            <Action onClick={batch.retryFailed} variant="secondary">
              Try failed again
            </Action>
          )}
          {ready > 0 && phase !== "running" && (
            <Action onClick={() => downloadBlob(batch.zip(), "lyrics.zip")}>
              <Icon name="download" /> Download {ready} as ZIP
            </Action>
          )}
        </div>
      </BatchFooter>
    </>
  );
}
