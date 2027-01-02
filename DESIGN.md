# Design rules

The web app and the Android app share one design. These rules hold for both; where a rule maps to code, the
web and app names are given as `web` / `app`. Rules marked **[checked]** fail a test when broken
(`src/design.test.ts` / `test/design_test.dart`).

Read this before building or changing UI.

## Surfaces

**Groups are soft fills, never outlines.** A card, a list group, a panel is `secondary` on the page, with no border and no shadow. Things floating over content (sheets, menus, dialogs) use `card`/`popover`. **[checked: no `Border.all` / coloured `ring-` or `border-` for state]**
Why: borders on every box read as clutter; one fill per level is enough to group.
<!-- 2026-12-28: "deslop the UI"; 2026-12-30: "the green border looks weird" -->

**Something on a grey fill that must stand out uses `raised`.** A button or field inside a `secondary` group is `raised` (`variant="raised"` / `ButtonVariant.raised`), never `secondary`.
Why: grey on grey disappears.
<!-- 2026-12-30: "couldn't distinguish b/w background and foreground, item with button" -->

**Lyrics to watch sit on the song's cover.** Preview, sing along and lyrics for other players show the cover blurred and darkened behind white lyrics; with no cover, the plain page. The line being sung is full white, the rest faded.
Web: `KaraokePreview` on `/sing`. App: `ArtworkBackdrop`.
<!-- 2026-12-31: Phase 1, "apple music like lyric preview" -->

**Watched lyrics move as a wave.** When the sung line changes, each line eases into place on its own no-bounce spring, a little after the one above it (35 ms apart, 8 lines deep), and lines blur with their distance from the sung one. Scrolling by hand pauses following for 3 s and sharpens every line. Reduced motion: the list jumps, with no wave. Lyric videos draw the same look.
Web: `follow` in `KaraokePreview`. App: `LyricRipple`.
<!-- 2027-01-02: "make the Lyrics Preview screen more smooth as in Apple Music" -->

**Corners come from the tokens.** Buttons and fields 10–11 px, groups 14 px, rows 16–20 px, pills fully round, badges 6 px. Screens never override a component's corners. **[checked]**
Web: `rounded-lg`, `-xl`, `-2xl`, `-full`. App: `AppRadius.xs/sm/md/lg/pill`.
<!-- 2026-12-29: "some places aren't following the design system radius" -->

## Colour

**Black and white, with colour only for meaning.** `primary` is near-black (near-white in dark). Green, amber and red only mark status (synced, not synced, error) and are text or dots, never outlines. **[checked: no raw palette colours or hex in screens]**
Web: tokens in `src/index.css`. App: `AppPalette` and `BrandColors` in `core/theme/app_colors.dart`.

**Selected means filled with `primary`.** The chosen option in a switch, an active filter, an "on" chip: `primary` fill, `primaryForeground` text. Never a slightly lighter grey.
Why: a white thumb on a light-grey track (or grey on grey in dark) can't be told apart.
<!-- 2026-12-30: "for example, theme toggle" -->

**Layers are far enough apart to see.** Page → `secondary` → `raised` step visibly in both themes, and secondary text stays at least 4.5:1 on its fill. "Increase contrast" deepens all of them.

## Typography

**Geist for text, Geist Mono where digits must line up** (timestamps, durations, offsets). Titles 24–30 px semibold with slight negative tracking; body 14–15 px; secondary text 12–13 px in `mutedForeground`.
**Lyrics read in their own direction.** Lyric text sets its direction from its first letter (`dir="auto"` / `directionOf`), and long words break instead of overflowing.

## Spacing & layout

**Roomy, not compact.** Screen padding 16–20 px, 20–28 px between sections, list rows at least 60 px tall.
<!-- 2026-12-28: "feels very compact and bulky" -->

**Big actions are pills, 48–52 px tall.** One primary action per screen. No tall black slabs.

**A scrolling area scrolls on its own.** The page around it stays put (the lyrics box, lists, sheets).
<!-- 2026-12-29: "it should be the text area alone scrollable" -->

**Touch targets are at least 44 px**, even when the visible button is smaller (web: an invisible `::before`; app: `AppButton.icon` is 44 dp).

## Motion

**The more often something happens, the less it moves.** Next line, hold, word to word: 150 ms colour or opacity, no movement. Occasional things (sheets, dialogs, switching modes) get real motion.
**Curves and durations come from the tokens.** ease-out `(0.23, 1, 0.32, 1)` to arrive or leave, ease-in-out `(0.77, 0, 0.175, 1)` to move on screen, the sheet curve `(0.32, 0.72, 0, 1)`. Press 120–160 ms at 0.97 scale; switches 200 ms; dialogs 250 ms in, 200 ms out. Never ease-in, never `transition: all`. **[checked]**
Web: `--ease-*` in `src/index.css`. App: `AppMotion` in `core/theme/app_motion.dart`.
**Animate transform and opacity**, and things that can be interrupted (dialogs, menus, toggles) use transitions, so they reverse instead of restarting.
**Reduced motion keeps the fades and drops the movement.**
<!-- 2026-12-28: "all feels instant, no smooth animations"; 2026-12-30: follow emilkowalski/skills -->

## Interaction

**One component per job.** Buttons are `Button` / `AppButton`; links that look like buttons are `LinkButton`; one-of-many is `Segmented`; on/off is `Switch`. No hand-styled lookalikes. **[checked on the app: no Material button classes]**
<!-- 2026-12-29: "different places use different components, download apk button vs source code" -->

**Every action shows its result.** If a tap changes something that isn't on screen, say what changed next to the control (the "Shift all" total, "Saved", "Copied").
<!-- 2026-12-30: "the -+50 in lyrics preview seems to be non-clickable" -->

**Press feedback on pointer-down.** Buttons sink on touch, not on release.

## Copy

**Sentence case, plain words.** "Start syncing", "Source code", "Sync another". No exclamation marks, no Title Case Buttons.

## Code

**Feature folders, named exports, comments that say why.** A screen composes features; logic lives in models/controllers and pure functions with tests. No comment that repeats the name of the thing below it.
<!-- 2026-12-29: "as if written by senior developer… easy for anyone to iterate over" -->
