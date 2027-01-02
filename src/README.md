# Code guide

Visual and interaction rules live in [DESIGN.md](../DESIGN.md); the checkable ones run as `src/design.test.ts`.

State and logic live in **models** (plain classes). Components read state and call methods; they hold no business logic.

```
pages/        One file per route (home, line and word sync, batch, sing along). Composes features, owns nothing else.
features/     Everything a screen is made of, grouped by what it is for:
  home/         header, welcome, song workspace
  sync/         sync layout, top and bottom bars, line rows, word focus, hold pad, menus
  lyrics/       the lyrics text box, credit line
  player/       music player
  preview/      karaoke preview: in a drawer while syncing, full page to sing along
  autoSync/     the auto-sync dialog and its language list
  video/        the lyric video dialog
  fetch/ save/ share/ settings/ batch/ site/
components/   Shared building blocks: ui/ primitives (shadcn), icons, FileInput, Modal
models/       Song, Lyrics, Batch, Settings…: state + actions, one shared instance each (models/index.ts)
lib/          Pure functions with no state: formats, providers, matching, time
  video/        lyric videos: drawing a frame (the same layout as the Android app's VideoPainter.kt), encoding the MP4
  speech/       auto-sync: matching heard words to lines, drafts, decoding, the model cache, the recognition worker
```

Imports always use the `@/` alias, and every component is a named export.

## Reading and changing state

```tsx
import { song, lyrics } from "@/models";

const playing = song.use((s) => s.playing); // re-renders only when `playing` changes
<button onClick={song.toggle} />             // actions are plain methods
lyrics.next(stampTime());                     // models can be used together anywhere
```

- Select the smallest value you need. A selector must return a primitive or an existing reference, never a new `{}`/`[]`.
- Outside React (event handlers, other models), use `model.getState()` or getters, not `use()`.

## Adding a feature

- **New behaviour**: add an arrow-property method to the model and update state with `setState`.
- **New model**: extend `Model`, export one instance from `models/index.ts`, and reset it in `resetSession` if it holds session data.
- **New format or matching rule**: a pure function in `lib/`, with a test next to it.
- **New screen part**: a component in the feature folder it belongs to; a route only if it is a new page.

## Auto-sync

`models/AutoSync.ts` decodes the song (`lib/speech/audio.ts`), hands it to a worker (`lib/speech/worker.ts`) that runs
TinyASR from `public/speech.wasm`, then matches the heard words to the lines (`align.ts`) or writes lines from them
(`draft.ts`). The matching and drafting are the Android app's, step for step, so both sync a song alike: change one,
change the other. Models are cached in Cache Storage (`store.ts`). `recognize.test.ts` runs the real thing when
`SPEECH_MODELS` points at a folder of unpacked models.

## Motion

Tokens live in `index.css`: `ease-out` (0.23, 1, 0.32, 1) for things arriving or leaving, `ease-in-out` (0.77, 0, 0.175, 1)
for things moving on screen, `ease-drawer` for sheets. Durations: press 160 ms, popovers 200 ms, dialogs 250 ms in and
200 ms out, drawers about 450 ms. Things used many times a minute (next line, hold) barely animate. Animate `transform`
and `opacity`, never `transition: all`. Reduced motion keeps the fades and drops the movement.
