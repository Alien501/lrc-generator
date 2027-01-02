import { useEffect } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { AutoSyncDialog } from "@/features/autoSync/AutoSyncDialog";
import { PreviewDrawer } from "@/features/preview/PreviewDrawer";
import { isBusy } from "@/lib/keys";
import { cn } from "@/lib/utils";
import { lyrics, stampTime } from "@/models";
import { VoiceMenu } from "./VoiceMenu";

const NEXT_KEYS = ["ArrowDown", "Numpad2", "Digit2"];
const BACK_KEYS = ["ArrowUp", "Numpad5", "Digit5"];

export function LineControls() {
  const atStart = lyrics.use((l) => l.activeLine < 0);
  const hasText = lyrics.use((l) => l.text.trim().length > 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isBusy(e)) return;
      if (NEXT_KEYS.includes(e.code)) lyrics.next(stampTime());
      else if (BACK_KEYS.includes(e.code)) lyrics.prev();
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="space-y-3">
      <LineTools />
      <div className="flex gap-x-2">
        {/* Before the first line, auto-sync takes the place of Back. The dialog stays when the button goes, so it
            can show how it went. */}
        <AutoSyncDialog
          trigger={
            <Button
              variant="secondary"
              className={cn("h-13 rounded-full px-5 text-[15px]", !(atStart && hasText) && "hidden")}
            >
              <Icon name="auto-sync" className="size-5" /> Auto-sync
            </Button>
          }
        />
        {!(atStart && hasText) && (
          <Button
            variant="secondary"
            disabled={atStart}
            onClick={lyrics.prev}
            title="Move up (↑)"
            className="size-13 rounded-full"
          >
            <Icon name="chevron-up" className="size-6" />
          </Button>
        )}
        <Button
          onClick={() => lyrics.next(stampTime())}
          title="Next line starts now (↓)"
          className="h-13 flex-1 rounded-full text-[15px]"
        >
          <Icon name="chevron-down" className="size-5" /> {atStart ? "Start" : "Next line"}
        </Button>
      </div>
    </div>
  );
}

function LineTools() {
  const index = lyrics.use((l) => l.activeLine);
  const tools: { icon: IconName; title: string; onClick: () => void; needsLine?: boolean }[] = [
    {
      icon: "music-note",
      title: "Insert instrumental line below",
      onClick: () => lyrics.upsertLine(index, "♪", "insert"),
    },
    { icon: "line-add", title: "Insert blank line below", onClick: () => lyrics.upsertLine(index, "", "insert") },
    {
      icon: "duplicate",
      title: "Duplicate this line",
      onClick: () => lyrics.upsertLine(index, "", "duplicate"),
      needsLine: true,
    },
    {
      icon: "line-remove",
      title: "Remove this line",
      onClick: () => lyrics.upsertLine(index, "", "remove"),
      needsLine: true,
    },
  ];

  return (
    <div className="flex w-full items-center">
      {tools.map(({ icon, title, onClick, needsLine }) => (
        <Button
          key={icon}
          title={title}
          aria-label={title}
          disabled={needsLine && index < 0}
          onClick={onClick}
          variant="ghost"
          size="icon"
        >
          <Icon name={icon} />
        </Button>
      ))}
      <div className="ml-auto flex items-center">
        <VoiceMenu />
        <PreviewDrawer trigger={<Button variant="ghost" size="icon" title="Lyrics preview" />} />
      </div>
    </div>
  );
}
