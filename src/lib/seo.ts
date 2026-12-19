import type { IconName } from "@/components/icons/Icon";

export const SITE_URL = "https://lrc-gen.alien501.in/";
export const SOURCE_URL = "https://github.com/Alien501/lrc-generator";
export const ANDROID_APP_URL = "https://github.com/Alien501/lrc-generator-app/releases/latest";
export const ANDROID_SOURCE_URL = "https://github.com/Alien501/lrc-generator-app";

export const FEATURES: { icon: IconName; title: string; text: string }[] = [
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
];

export const FAQ: { question: string; answer: string }[] = [
  {
    question: "What is an LRC file?",
    answer:
      "An LRC file is a text file of song lyrics with a timestamp on each line, like [01:05.20]. Music players read it to show lyrics in time with the song. Enhanced LRC adds a timestamp to every word for karaoke-style highlighting.",
  },
  {
    question: "How do I make word-by-word synced lyrics?",
    answer:
      "Open your song, add the lyrics, and choose Word-By-Word. Either slide through each line as it is sung, or hold a button (or the Space key) for each word. Save as enhanced LRC or TTML.",
  },
  {
    question: "Can I make TTML lyrics for Apple Music or Better Lyrics?",
    answer:
      "Yes. Export as TTML to keep singers, background vocals and syllable timing. TTML files can also be loaded back in to edit.",
  },
  {
    question: "Are my songs uploaded anywhere?",
    answer:
      "No. Your songs are played and read in your browser and never leave your device. Only lyric searches go to the lyrics providers.",
  },
  {
    question: "Is there an Android app?",
    answer:
      "Yes. The free Android app lists every song on your phone with its lyrics status, saves .lrc files next to your songs or into their tags, and works offline. Download the APK from GitHub Releases.",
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
