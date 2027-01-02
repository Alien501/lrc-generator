# Changelog

Notable changes to the LRC Generator website, newest first.

## 2027-01-02

### Added

- Sing along: synced lyrics full screen, over the song's cover.
- Auto-sync: times every line by listening to the song, in the browser. Pick the song's language from over sixty, downloaded once; Settings lists them to delete.
- Lyric videos: from the preview, make an MP4 of the song with its lyrics, vertical or landscape, as a sing-along list or one big line, 15 to 60 seconds or the full song.
- Word-by-word auto-sync: on the word-by-word page, auto-sync times every word, as one step undo takes back.
- Write lyrics: for a song with no lyrics, auto-sync writes a first draft from what it hears, already timed.
- What the Android app adds: lyrics for any player, on the lock screen and in a widget.
- Batch download: synced lyrics for a whole folder of songs, saved beside them or as a ZIP.
- Syllables: split a word by tapping between its letters.
- Word editor: hear a word and fix when it starts and ends.
- Undo and redo for every change to the lyrics.
- Sync progress, and a short guide for each sync mode.
- `version.json`, which the Android app reads to check for updates.
- The batch page has its own address, title and description for search engines.

### Changed

- Preview and sing along move like Apple Music: lines follow the song in a wave, lines away from the sung one soften, and scrolling by hand pauses following.
- Hold is the default for word by word. Slide is still in the guide and in Settings.
- The song sits in one smaller row, and while typing lyrics on a phone only the player and the lyrics box stay.

### Fixed

- The auto-sync dialog fits at large zoom, says "1 line", not "1 lines", and explains a failed download in plain words.
- `v1:` and `[bg: …]` in LRC files are read as singers and background vocals, not as lyrics.
- "Remove this line" removes the active line, not the one below it.
- Long song titles no longer push the sync screen off the side of a phone.
- Opening or refreshing `/line`, `/word`, `/batch` or `/sing` no longer gives a 404.
- A song's length shows as soon as it's opened, not only once it plays, and saved lyrics carry it.

## 2026-12-19

- Link to the Android app, and better search engine details.

## 2026-12-18

- Fetch lyrics from LRC.RED, Unison and LRCLIB.
- Open and save TTML, with singers, background vocals and syllables. Save SRT.
- Hold to sync, tap timing, karaoke preview and lyrics cards.

## 2026-11-08

- Edit lyrics while syncing line by line, and better playback controls.

## 2026-10-26

- Lyrics preview, and opening existing LRC files.

## 2026-10-22

- Rebuilt interface, with line-by-line and word-by-word sync.

## 2025-01-16

- First release.
