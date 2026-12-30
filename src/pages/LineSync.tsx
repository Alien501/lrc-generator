import { CreditLine } from "@/features/lyrics/CreditLine";
import { LineControls } from "@/features/sync/LineControls";
import { LyricRow } from "@/features/sync/LyricRow";
import { SyncBottomBar } from "@/features/sync/SyncBottomBar";
import { SyncLayout } from "@/features/sync/SyncLayout";
import { SyncTopBar } from "@/features/sync/SyncTopBar";
import { useSyncPage } from "@/features/sync/useSyncPage";
import { lyrics } from "@/models";

export function LineSyncPage() {
  useSyncPage("line");
  const lines = lyrics.use((l) => l.lines);
  const activeLine = lyrics.use((l) => l.activeLine);
  const credit = lyrics.use((l) => l.credit);

  return (
    <SyncLayout
      topBar={<SyncTopBar mode="line" />}
      mainContent={
        <>
          {lines.map((line, i) => (
            <LyricRow key={i} index={i} text={line.text} time={line.time} isActive={i === activeLine} />
          ))}
          {credit && <CreditLine credit={credit} className="py-3 text-center" />}
          <div className="h-18" />
        </>
      }
      bottomBar={<SyncBottomBar control={<LineControls />} />}
    />
  );
}
