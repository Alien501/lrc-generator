import { cn } from "@/lib/utils";

/**
 * The app's own duotone icons: a solid line over a 35% tint of the same colour, drawn on a 24 px grid.
 * The SVGs in src/assets/icons are shared with the mobile app and take the current text colour.
 */
const svgs = import.meta.glob<string>("../../assets/icons/*.svg", { query: "?raw", import: "default", eager: true });

export type IconName =
  | "alert"
  | "arrow-back"
  | "auto-sync"
  | "check"
  | "chevron-down"
  | "chevron-left"
  | "chevron-right"
  | "chevron-up"
  | "circle"
  | "close"
  | "code"
  | "coffee"
  | "download"
  | "duplicate"
  | "edit"
  | "export"
  | "file-music"
  | "folder"
  | "forward-5"
  | "github"
  | "home"
  | "info"
  | "laptop-issue"
  | "library"
  | "line-add"
  | "line-remove"
  | "linkedin"
  | "loading"
  | "mail"
  | "mic"
  | "music-note"
  | "pause"
  | "play"
  | "preview"
  | "restart-line"
  | "rewind-5"
  | "search"
  | "settings"
  | "share"
  | "telegram"
  | "timer"
  | "undo"
  | "video"
  | "warning";

// Where the tint is only a disc behind the glyph it is left out: in a button it reads as a second button.
const DISC = '<g opacity=".35"><circle cx="12" cy="12" r="10"/></g>';

// The class keeps component styles that size bare <svg>s (like the Button's) from shrinking the icon.
const markup = (name: IconName) =>
  svgs[`../../assets/icons/${name}.svg`].replace(DISC, "").replace("<svg ", '<svg class="size-full" ');

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <span
      aria-hidden
      data-icon={name}
      className={cn("inline-flex size-5 shrink-0 items-center justify-center", className)}
      dangerouslySetInnerHTML={{ __html: markup(name) }}
    />
  );
}
