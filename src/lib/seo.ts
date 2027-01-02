// What the site says about itself: shown by SiteInfo, and written into the HTML at build time
// (vite.config.ts) for search engines. Keep this file free of imports so the build can read it.

export const SITE_URL = "https://lrc-gen.alien501.in/";
export const SOURCE_URL = "https://github.com/Alien501/lrc-generator";
export const ANDROID_APP_URL = "https://github.com/Alien501/lrc-generator-app/releases/latest";
export const ANDROID_SOURCE_URL = "https://github.com/Alien501/lrc-generator-app";

export const BATCH_PAGE = {
  title: "Batch Lyrics Downloader: LRC Files for a Whole Music Folder",
  heading: "Find lyrics for many songs at once",
  description:
    "Pick a music folder and download synced lyrics for every song in it, as LRC or TTML. Sure matches save by themselves, you review the rest. Free, no sign-up.",
};

export const FEATURES = [
  {
    icon: "search",
    title: "Fetch lyrics in one search",
    text: "Search LRCLIB, LRC.RED and Unison at once, start from what they have, or paste your own.",
  },
  {
    icon: "restart-line",
    title: "Line by line or word by word",
    text: "Tap as each line starts, slide through the words, or hold a key while each word is sung.",
  },
  {
    icon: "download",
    title: "Lyrics for a whole folder",
    text: "Pick a music folder and get lyrics for every song. Sure matches save by themselves, you review the rest.",
  },
  {
    icon: "edit",
    title: "Down to the syllable",
    text: "Tap a word to hear it, fix when it starts and ends, or split it into syllables. Every change can be undone.",
  },
  {
    icon: "timer",
    title: "Calibrated to your timing",
    text: "A quick tap test measures your reaction time, so every stamp lands where the word really starts.",
  },
  {
    icon: "mic",
    title: "Duets and background vocals",
    text: "Tag who sings each line and mark background vocals, the way Apple Music shows them.",
  },
  {
    icon: "export",
    title: "LRC, TTML and SRT",
    text: "Export enhanced LRC for music players, TTML for Apple Music and Better Lyrics, or SRT for lyric videos.",
  },
  {
    icon: "share",
    title: "Karaoke preview and lyric cards",
    text: "Check the sync in a karaoke view, then share your favourite lines as a picture.",
  },
  {
    icon: "file-music",
    title: "Your songs stay with you",
    text: "Songs are played and read in your browser, never uploaded. No account, nothing to install.",
  },
] as const;

export const FAQ = [
  {
    question: "What is an LRC file?",
    answer:
      "An LRC file is a text file of song lyrics with a timestamp on each line, like [01:05.20]. Music players read it to show lyrics in time with the song. Enhanced LRC adds a timestamp to every word for karaoke-style highlighting.",
  },
  {
    question: "How do I make word-by-word synced lyrics?",
    answer:
      "Open your song, add the lyrics, and choose Word by word. Either slide through each line as it is sung, or hold a button (or the Space key) for each word. Save as enhanced LRC or TTML.",
  },
  {
    question: "Can I edit an existing LRC file?",
    answer:
      "Yes. Choose your song, then open its .lrc or .ttml file, or paste it in. The timing is kept: nudge any line by 50 ms, shift every line earlier or later from the preview, fix single words, or sync it again from the start.",
  },
  {
    question: "Can I download lyrics for my whole music library?",
    answer:
      "Yes. Open Batch download and pick a folder. Each song is looked up by title, artist and length: sure matches are saved by themselves, and you choose for the rest. Chrome and Edge on a computer save beside each song, other browsers give you a ZIP.",
  },
  {
    question: "What is the difference between word-by-word and syllable lyrics?",
    answer:
      "Word-by-word lyrics light up one word at a time. Syllable lyrics split long words, so the highlight follows the singer through a held or stretched word. Tap a word while syncing to split it.",
  },
  {
    question: "Can I make TTML lyrics for Apple Music or Better Lyrics?",
    answer:
      "Yes. Export as TTML to keep singers, background vocals and syllable timing. TTML files can also be loaded back in to edit.",
  },
  {
    question: "Can I see lyrics for songs playing in Spotify?",
    answer:
      "Yes, with the free Android app. It shows synced lyrics for whatever Spotify, YouTube Music or any other player is playing, in time with the song, on your lock screen and in a home-screen widget. Browsers cannot see other apps, so this is Android only.",
  },
  {
    question: "Can it sync lyrics automatically?",
    answer:
      "Yes. Auto-sync listens to the song in your browser and times every line, as a first draft you check and fix. For a song with no lyrics anywhere, it writes them from what it hears, already timed. It works best on English songs with clear vocals.",
  },
  {
    question: "Can I make a lyric video?",
    answer:
      "Yes. From the lyrics preview, make an MP4 of the song with its synced lyrics over its cover, vertical for Reels, Shorts and Status or landscape for YouTube, 15 to 60 seconds or the whole song. It's made in your browser, in Chrome or Edge, and in the Android app.",
  },
  {
    question: "Are my songs uploaded anywhere?",
    answer:
      "No. Your songs are played, read and listened to by auto-sync in your browser, and never leave your device. Only lyric searches go to the lyrics providers, and auto-sync downloads its speech model once.",
  },
  {
    question: "Is there an Android app?",
    answer:
      "Yes. The free Android app lists every song on your phone with its lyrics status, downloads lyrics for many songs at once, and saves them next to your songs or into their tags. Download the APK from GitHub Releases.",
  },
  {
    question: "Is LRC Generator free?",
    answer: "Yes, free and open source, with no account needed.",
  },
];

export const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};
