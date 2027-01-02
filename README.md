# LRC Generator

Sync lyrics to any song in your browser, line by line, word by word or by syllable. Free, no account, and your songs never leave your device.

**[Open the app](https://lrc-gen.alien501.in)** · [Android app](https://github.com/Alien501/lrc-generator-app) · [Changelog](CHANGELOG.md)

| Lyrics | Line by line | Word by word | Batch download | Sing along |
| --- | --- | --- | --- | --- |
| ![Song and lyrics chosen](screenshot/home.webp) | ![Line-by-line sync](screenshot/line.webp) | ![Word-by-word sync with the word editor open](screenshot/word.webp) | ![Choosing songs for a batch download](screenshot/batch.webp) | ![Singing along, lyrics over the cover](screenshot/sing.webp) |

## Features

- **Sync** by tapping each line, or by holding a key or sliding through each word. Undo and redo everything.
- **Fix existing lyrics**: open an `.lrc` or `.ttml` file (or paste one) to nudge lines, shift everything earlier or later, fix single words, or sync it again from scratch.
- **Edit words**: hear one, fix when it starts and ends, split it into syllables.
- **Fetch lyrics** from [LRC.RED](https://lrc.red), [Unison](https://unison.betterlyrics.org) and [LRCLIB](https://lrclib.net) in one search.
- **Batch download** lyrics for a whole folder. Sure matches are saved by themselves; you review the rest.
- **Singers and background vocals** for duets.
- **Tap timing** measures your reaction time and corrects every stamp.
- **Sing along** full screen, over the song's cover, and lyrics cards to share.
- **Lyric videos**: the song, its cover and the lyrics as they're sung, as an MP4 to post: vertical or landscape, a sing-along list or one big line, 15 to 60 seconds or the full song. Made in the browser (Chrome and Edge).
- **Auto-sync** times every line by listening to the song, and for a song with no lyrics anywhere, writes a first draft, already timed. It runs in your browser; each language is a one-time download of about 35 MB. Best on English songs.
- **In the [Android app](https://github.com/Alien501/lrc-generator-app/releases/latest)**: lyrics for whatever Spotify or any player is playing, on the lock screen and in a home-screen widget.

## Formats

| Format | Open | Save | Keeps |
| --- | --- | --- | --- |
| LRC | Yes | Yes | Line, word and syllable times |
| TTML | Yes | Yes | The above, singers and background vocals |
| SRT | No | Yes | Line times, for lyric videos |

Batch download saves beside your songs in Chrome and Edge on a computer. Other browsers get a ZIP.

## Development

Built with React, TypeScript, Vite and Tailwind CSS. Needs Node.js 22.22 or later, or 24.15 or later.

```bash
git clone https://github.com/Alien501/lrc-generator.git
cd lrc-generator
npm install
npm run dev
```

| Command | Does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code for mistakes |
| `npm run format` | Formats the code with Prettier |
| `npm run build` | Type-checks and builds into `dist/` |

[src/README.md](src/README.md) explains how the code is organised.

Auto-sync's speech recognition is [TinyASR](https://github.com/dkaraush/tinyasr) (Apache 2.0), built for the browser into `public/speech.wasm`. That file is committed, so you only need Rust ([rustup](https://rustup.rs)) to run `native/speech/build.sh` after changing `native/speech`. The speech models download from Hugging Face when someone first uses a language.

## Contributing

Issues and pull requests are welcome. For a larger change, open an issue first.

## License

[MIT](LICENSE)
