import type { SyncMode } from "@/lib/lyrics";
import { applyTheme, followSystemTheme, type Theme } from "@/lib/theme";
import { Model } from "@/models/Model";

export type WordSyncMethod = "slide" | "hold";

/** How shared lyric cards look. Saved, so every card matches the last one. */
export interface ShareCardStyle {
  background: "blurredArt" | "solid";
  shape: "square" | "story";
  showArtwork: boolean;
  showDetails: boolean;
}

interface SettingsState {
  theme: Theme;
  wordSyncMethod: WordSyncMethod;
  /** How late the user's taps land; every new stamp is moved this much earlier. */
  reactionOffsetMs: number;
  shareCard: ShareCardStyle;
  /** Sync screens whose first-time guide has been seen. */
  guidesSeen: SyncMode[];
}

const KEY = "lrc-generator:settings";
const defaults: SettingsState = {
  theme: "system",
  wordSyncMethod: "hold",
  reactionOffsetMs: 0,
  shareCard: { background: "blurredArt", shape: "square", showArtwork: true, showDetails: true },
  guidesSeen: [],
};

const stored = (): SettingsState => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { ...defaults, ...saved, shareCard: { ...defaults.shareCard, ...saved.shareCard } };
  } catch {
    return defaults;
  }
};

/** Preferences kept in the browser between visits. */
export class Settings extends Model<SettingsState> {
  constructor() {
    super(typeof localStorage === "undefined" ? defaults : stored());
    if (typeof window === "undefined" || !window.matchMedia) return;
    applyTheme(this.state.theme);
    followSystemTheme(() => this.state.theme);
  }

  change = (patch: Partial<SettingsState>) => {
    this.setState(patch);
    localStorage.setItem(KEY, JSON.stringify(this.getState()));
    if (patch.theme) applyTheme(patch.theme);
  };
}
