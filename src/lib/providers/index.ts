import { lrclib } from "@/lib/providers/lrclib";
import { lrcRed } from "@/lib/providers/lrcred";
import { unison } from "@/lib/providers/unison";

export const lyricsProviders = [lrcRed(), unison(), lrclib()];

export { ProviderBusyError } from "@/lib/providers/remote";
export * from "@/lib/providers/types";
