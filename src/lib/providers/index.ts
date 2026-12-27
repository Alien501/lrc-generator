import { lrclib } from "./lrclib";
import { lrcRed } from "./lrcred";
import { unison } from "./unison";

export const lyricsProviders = [lrcRed(), unison(), lrclib()];

export { ProviderBusyError } from "./remote";
export * from "./types";
