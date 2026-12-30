# LRC Generator

Sync lyrics to any song in your browser, line by line, word by word or by syllable. Free, no account, and your songs never leave your device.

**[Open the app](https://lrc-gen.alien501.in)** · [Android app](https://github.com/Alien501/lrc-generator-app) · [Changelog](CHANGELOG.md)

| Lyrics | Line by line | Word by word | Batch download |
| --- | --- | --- | --- |
| ![Song and lyrics chosen](screenshot/home.webp) | ![Line-by-line sync](screenshot/line.webp) | ![Word-by-word sync with the word editor open](screenshot/word.webp) | ![Choosing songs for a batch download](screenshot/batch.webp) |

## Features

- **Sync** by tapping each line, or by holding a key or sliding through each word. Undo and redo everything.
- **Fix existing lyrics**: open an `.lrc` or `.ttml` file (or paste one) to nudge lines, shift everything earlier or later, fix single words, or sync it again from scratch.
- **Edit words**: hear one, fix when it starts and ends, split it into syllables.
- **Fetch lyrics** from [LRC.RED](https://lrc.red), [Unison](https://unison.betterlyrics.org) and [LRCLIB](https://lrclib.net) in one search.
- **Batch download** lyrics for a whole folder. Sure matches are saved by themselves; you review the rest.
- **Singers and background vocals** for duets.
- **Tap timing** measures your reaction time and corrects every stamp.
- **Karaoke preview** and lyrics cards to share.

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

## Contributing

Issues and pull requests are welcome. For a larger change, open an issue first.

## License

[MIT](LICENSE)
