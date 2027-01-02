import { AutoSync } from "@/models/AutoSync";
import { Batch } from "@/models/Batch";
import { Calibration } from "@/models/Calibration";
import { Fetch } from "@/models/Fetch";
import { Lyrics } from "@/models/Lyrics";
import { Settings } from "@/models/Settings";
import { Song } from "@/models/Song";
import { UI } from "@/models/UI";

export const song = new Song();
export const lyrics = new Lyrics();
export const ui = new UI();
export const fetchLyrics = new Fetch();
export const settings = new Settings();
export const calibration = new Calibration();
export const batch = new Batch();
export const autoSync = new AutoSync(song, lyrics);

/** The song's position, moved earlier by the user's calibrated reaction time. Use it for every stamp. */
export const stampTime = () => Math.max(0, song.currentTime - settings.getState().reactionOffsetMs / 1000);

export function resetSession() {
  song.reset();
  lyrics.reset();
  ui.reset();
  fetchLyrics.reset();
  autoSync.close();
}

export { groupsOf, isBackgroundLine, isSynced, lettersOf, lineLength, wordSpans } from "@/lib/lyrics";
export type { Line, Singer, SyncMode, Word } from "@/lib/lyrics";
export type { BatchSong, BatchStatus } from "@/models/Batch";
export type { ShareCardStyle, WordSyncMethod } from "@/models/Settings";
