import { Batch } from "./Batch";
import { Calibration } from "./Calibration";
import { Fetch } from "./Fetch";
import { Lyrics } from "./Lyrics";
import { Settings } from "./Settings";
import { Song } from "./Song";
import { UI } from "./UI";

export const song = new Song();
export const lyrics = new Lyrics();
export const ui = new UI();
export const fetchLyrics = new Fetch();
export const settings = new Settings();
export const calibration = new Calibration();
export const batch = new Batch();

/** The song's position, moved earlier by the user's calibrated reaction time. Use it for every stamp. */
export const stampTime = () => Math.max(0, song.currentTime - settings.getState().reactionOffsetMs / 1000);

export function resetSession() {
    song.reset();
    lyrics.reset();
    ui.reset();
    fetchLyrics.reset();
}

export { groupsOf, isBackgroundLine, isSynced, lettersOf, lineLength, wordSpans } from "@/lib/lyrics";
export type { Line, Singer, SyncMode, Word } from "@/lib/lyrics";
export type { BatchSong, BatchStatus } from "./Batch";
export type { ShareCardStyle, WordSyncMethod } from "./Settings";
