import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/components/icons/Icon";
import { inTextBox, isCovered } from "@/lib/keys";
import { isSynced, lyrics, song, type SyncMode } from "@/models";
import SaveCard from "../SaveCard/SaveCard";
import SettingsDialog from "../Settings/SettingsDialog";
import SyncGuide from "../SyncGuide/SyncGuide";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";

/** Where you are in the song, a way back from mistakes, and saving. */
export default function TopBarV2({ mode }: { mode: SyncMode }) {
  const navigate = useNavigate();
  const title = song.use((s) => s.title);
  const total = lyrics.use((l) => l.lines.filter((line) => line.text !== "").length);
  const done = lyrics.use((l) => l.lines.filter((line) => line.text !== "" && isSynced(line, mode)).length);

  return (
    <header className="flex flex-col border-b bg-card shadow-md">
      <div className="flex flex-1 items-center justify-between gap-x-1.5 px-1.5 sm:gap-x-2 sm:px-4">
        <Button onClick={() => navigate("/")} variant="secondary" size="icon-lg" className="rounded-sm" title="Back">
          <Icon name="arrow-back" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title || "Sync lyrics"}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {done} of {total}<span className="hidden sm:inline"> lines</span>
          </p>
        </div>
        <div className="flex items-center gap-x-1">
          <UndoButtons />
          <SaveCard
            trigger={
              <Button className="rounded-sm" size="lg">
                <Icon name="download" className="hidden sm:inline-flex" />
                Save
              </Button>
            }
          />
          <SyncGuide mode={mode} />
          <SettingsDialog
            trigger={
              <Button className="rounded-sm" variant="secondary" size="icon-lg" title="Settings">
                <Icon name="settings" />
              </Button>
            }
          />
        </div>
      </div>
      <div className="h-0.5 bg-muted" aria-hidden>
        <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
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
    <ButtonGroup>
      <Button className="rounded-sm" variant="secondary" size="icon-lg" title="Undo" disabled={!canUndo} onClick={lyrics.undo}>
        <Icon name="undo" />
      </Button>
      <Button className="rounded-sm" variant="secondary" size="icon-lg" title="Redo" disabled={!canRedo} onClick={lyrics.redo}>
        <Icon name="undo" className="-scale-x-100" />
      </Button>
    </ButtonGroup>
  );
}
