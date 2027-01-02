import { ANDROID_APP_URL, ANDROID_SOURCE_URL, FAQ, FEATURES, SOURCE_URL } from "@/lib/seo";
import { Link } from "react-router-dom";
import { LinkButton } from "@/components/ui/link-button";
import { Icon } from "@/components/icons/Icon";

const SOURCES = [
  { name: "LRC.RED", url: "https://lrc.red" },
  { name: "Unison", url: "https://unison.betterlyrics.org" },
  { name: "LRCLIB", url: "https://lrclib.net" },
];

const APP_SCREENS = [
  { name: "library", alt: "Song list in the Android app, each song with its lyrics status" },
  { name: "word", alt: "Syncing a song word by word in the Android app" },
  { name: "batch", alt: "Finding lyrics for many songs in the Android app, one waiting for review" },
];

/** What the app does, below the app itself: for people deciding whether to use it, and for search engines. */
export function SiteInfo() {
  return (
    <div className="border-t bg-background">
      <div className="mx-auto max-w-5xl space-y-16 px-5 py-16">
        <section className="space-y-3 text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Sync lyrics to any song, right in your browser
          </h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            Make synced lyrics for music players, Apple Music style word-by-word karaoke, or subtitles for lyric videos.
            Free, open source, and your songs never leave your device.
          </p>
        </section>

        <section aria-labelledby="features" className="space-y-6">
          <h2 id="features" className="sr-only">
            Features
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon, title, text }) => (
              <li key={title} className="space-y-2 rounded-xl bg-secondary p-5">
                <Icon name={icon} className="size-7" />
                <h3 className="font-semibold tracking-tight">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="android-app"
          className="flex flex-col items-start gap-5 rounded-xl bg-secondary p-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
        >
          <div className="space-y-1.5">
            <h2 id="android-app" className="text-xl font-semibold tracking-tight">
              Get the Android app
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Lyrics for whatever Spotify, YouTube Music or any player is playing, on your lock screen and in a
              home-screen widget. Plus every song on your phone with its lyrics status, and lyrics for many at once.
              Free and open source, from GitHub Releases.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <LinkButton href={ANDROID_APP_URL} size="lg">
              <Icon name="download" className="size-4" />
              Download APK
            </LinkButton>
            <LinkButton href={ANDROID_SOURCE_URL} size="lg" variant="raised">
              <Icon name="github" className="size-4" />
              Source code
            </LinkButton>
          </div>
          <ul className="flex w-full gap-3 overflow-x-auto pb-1 sm:justify-center">
            {APP_SCREENS.map(({ name, alt }) => (
              <li key={name} className="w-44 shrink-0 sm:w-52">
                <img
                  src={`/app-${name}.webp`}
                  alt={alt}
                  width={540}
                  height={1200}
                  loading="lazy"
                  className="h-auto w-full rounded-2xl"
                />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="faq" className="mx-auto max-w-3xl space-y-4">
          <h2 id="faq" className="text-2xl font-semibold tracking-tight">
            Frequently asked questions
          </h2>
          {FAQ.map(({ question, answer }) => (
            <details key={question} className="group rounded-xl bg-secondary p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                <h3>{question}</h3>
                <Icon name="chevron-down" className="transition-transform group-open:rotate-180" />
              </summary>
              <p className="pt-3 text-sm text-muted-foreground">{answer}</p>
            </details>
          ))}
        </section>

        <footer className="flex flex-col items-center gap-2 border-t pt-8 text-center text-xs text-muted-foreground">
          <p>
            Lyrics search by{" "}
            {SOURCES.map(({ name, url }, i) => (
              <span key={name}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  {name}
                </a>
                {i < SOURCES.length - 1 ? ", " : "."}
              </span>
            ))}
          </p>
          <p>
            <Link to="/batch" className="font-semibold underline underline-offset-2">
              Batch lyrics download
            </Link>
          </p>
          <p>
            Made by{" "}
            <a
              href="https://github.com/Alien501"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-2"
            >
              Alien501
            </a>{" "}
            ·{" "}
            <a
              href={SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-2"
            >
              Source code
            </a>{" "}
            ·{" "}
            <a
              href={ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-2"
            >
              Android app
            </a>{" "}
            · MIT licensed
          </p>
        </footer>
      </div>
    </div>
  );
}
