import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { BatchProgress } from "@/features/batch/BatchProgress";
import { ChooseSongs } from "@/features/batch/ChooseSongs";
import { PickSongs } from "@/features/batch/PickSongs";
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
      <header className="mx-auto flex w-full max-w-2xl items-center gap-x-2 px-2 sm:px-4">
        <Button variant="ghost" size="icon" title="Back" onClick={() => navigate("/", { viewTransition: true })}>
          <Icon name="arrow-back" />
        </Button>
        <h1 className="flex-1 text-[15px] font-semibold">Batch download</h1>
        {!isEmpty && !running && (
          <Button variant="ghost" onClick={batch.reset}>
            Start over
          </Button>
        )}
      </header>
      {isEmpty ? <PickSongs /> : phase === "choose" ? <ChooseSongs /> : <BatchProgress />}
    </div>
  );
}
