import { SyncBottomBar } from "@/features/sync/SyncBottomBar";
import { SyncLayout } from "@/features/sync/SyncLayout";
import { SyncTopBar } from "@/features/sync/SyncTopBar";
import { useSyncPage } from "@/features/sync/useSyncPage";
import { WordControls } from "@/features/sync/WordControls";
import { WordFocus } from "@/features/sync/WordFocus";

export function WordSyncPage() {
  useSyncPage("word");

  return (
    <SyncLayout
      topBar={<SyncTopBar mode="word" />}
      mainContent={<WordFocus />}
      bottomBar={<SyncBottomBar control={<WordControls />} />}
    />
  );
}
