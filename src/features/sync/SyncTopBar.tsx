import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/components/icons/Icon";
import { inTextBox, isCovered } from "@/lib/keys";
import { isSynced, lyrics, song, type SyncMode } from "@/models";
import { SaveDialog } from "@/features/save/SaveDialog";
import { SyncGuide } from "@/features/sync/SyncGuide";
import { Button } from "@/components/ui/button";

export function SyncTopBar({ mode }: { mode: SyncMode }) {
  const navigate = useNavigate();
  const title = song.use((s) => s.title);
  const total = lyrics.use((l) => l.lines.filter((line) => line.text !== "").length);
  const done = lyrics.use((l) => l.lines.filter((line) => line.text !== "" && isSynced(line, mode)).length);

  return (
    <header className="flex flex-col bg-page">
      <div className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-between gap-x-1 px-2 sm:px-4">
        <Button onClick={() => navigate("/", { viewTransition: true })} variant="ghost" size="icon" title="Back">
          <Icon name="arrow-back" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{title || "Sync lyrics"}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {done} of {total}
            <span className="hidden sm:inline"> lines</span>
          </p>
        </div>
        <div className="flex items-center">
          <UndoButtons />
          <SyncGuide mode={mode} />
          <SaveDialog
            trigger={
              <Button className="ml-1.5 px-4">
                <Icon name="download" className="hidden sm:inline-flex" />
                Save
              </Button>
            }
          />
        </div>
      </div>
      <div className="h-0.5 bg-secondary" aria-hidden>
        <div
          className="h-full bg-primary transition-[width] duration-300 ease-linear"
          style={{ width: `${total ? (done / total) * 100 : 0}%` }}
        />
      </div>
    </header>
  );
}

function UndoButtons() {
  const canUndo = lyrics.use((l) => l.canUndo);
  const canRedo = lyrics.use((l) => l.canRedo);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      // Text boxes have an undo of their own, and dialogs cover the lyrics.
      if (inTextBox(e) || isCovered()) return;
      e.preventDefault();
      if (key === "y" || e.shiftKey) lyrics.redo();
      else lyrics.undo();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Button variant="ghost" size="icon" title="Undo" disabled={!canUndo} onClick={lyrics.undo}>
        <Icon name="undo" />
      </Button>
      <Button variant="ghost" size="icon" title="Redo" disabled={!canRedo} onClick={lyrics.redo}>
        <Icon name="undo" className="-scale-x-100" />
      </Button>
    </>
  );
}
