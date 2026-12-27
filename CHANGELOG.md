# Changelog

Notable changes to the LRC Generator website, newest first.

## Unreleased

### Added

- Batch download: synced lyrics for a whole folder of songs, saved beside them or as a ZIP.
- Syllables: split a word by tapping between its letters.
- Word editor: hear a word and fix when it starts and ends.
- Undo and redo for every change to the lyrics.
- Sync progress, and a short guide for each sync mode.
- `version.json`, which the Android app reads to check for updates.
- The batch page has its own address, title and description for search engines.

### Changed

- Hold is the default for word by word. Slide is still in the guide and in Settings.

### Fixed

- `v1:` and `[bg: …]` in LRC files are read as singers and background vocals, not as lyrics.
- "Remove this line" removes the active line, not the one below it.
- Long song titles no longer push the sync screen off the side of a phone.
- Opening or refreshing `/line`, `/word` or `/batch` no longer gives a 404.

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
