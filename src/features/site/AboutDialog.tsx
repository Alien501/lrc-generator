import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { LinkButton } from "@/components/ui/link-button";
import { SOURCE_URL } from "@/lib/seo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const socials: { href: string; label: string; icon: IconName }[] = [
  { href: "https://github.com/Alien501", label: "GitHub", icon: "github" },
  { href: "mailto:cvignesh404@gmail.com", label: "Email", icon: "mail" },
  { href: "https://t.me/Alien_501", label: "Telegram", icon: "telegram" },
  {
    href: "https://www.linkedin.com/in/vignesh501",
    label: "LinkedIn",
    icon: "linkedin",
  },
];

const LYRICS_SOURCES = [
  { name: "LRC.RED", url: "https://lrc.red" },
  { name: "Unison", url: "https://unison.betterlyrics.org" },
  { name: "LRCLIB", url: "https://lrclib.net" },
];

const keybindings = [
  { keys: ["Num 0"], label: "Play / Pause" },
  { keys: ["Num 1"], label: "Rewind" },
  { keys: ["Num 2"], label: "Move down" },
  { keys: ["Num 3"], label: "Fast forward" },
  { keys: ["Num 4"], label: "Adjust line back" },
  { keys: ["Num 5"], label: "Adjust line forward" },
  { keys: ["↑"], label: "Previous line" },
  { keys: ["↓"], label: "Next line" },
  { keys: ["Space"], label: "Hold for each word (hold mode)" },
];

const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-lg bg-secondary px-1.5 font-mono text-[11px] font-medium text-muted-foreground">
    {children}
  </kbd>
);

export const AboutDialog = ({ trigger }: { trigger: ReactNode }) => {
  return (
    <Dialog>
      <DialogTrigger>{trigger}</DialogTrigger>

      <DialogContent className="max-h-[85vh] overflow-x-hidden overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>About</DialogTitle>
          <DialogDescription className="sr-only">
            About Alien501, the LRC generator, and its keyboard shortcuts.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-10 shrink-0">
            <AvatarImage
              src="https://avatars.githubusercontent.com/u/97647867?s=400&u=e66d423a605f8055ce282cd96a3c24000e540ae7&v=4"
              alt="Alien501"
              className="object-cover"
            />
            <AvatarFallback className="text-xs">A5</AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight">Alien501 👽</p>
            <p className="truncate text-xs text-muted-foreground">LRC Generator · Made with 💖 & 🎵</p>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            {socials.map(({ href, label, icon }) => (
              <LinkButton
                key={href}
                href={href}
                aria-label={label}
                title={label}
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground"
              >
                <Icon name={icon} className="size-4" />
              </LinkButton>
            ))}
          </div>
        </div>

        <Separator />

        <div className="space-y-1">
          <p className="text-[13px] font-semibold text-muted-foreground">Lyrics sources</p>
          <p className="text-xs text-muted-foreground">
            Fetched lyrics come from{" "}
            {LYRICS_SOURCES.map(({ name, url }, i) => (
              <span key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  {name}
                </a>
                {i < LYRICS_SOURCES.length - 1 ? ", " : ". Thank you!"}
              </span>
            ))}
          </p>
          <p className="text-xs text-muted-foreground">
            Auto-sync listens with{" "}
            <a
              href="https://github.com/dkaraush/tinyasr"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-2"
            >
              TinyASR
            </a>{" "}
            by Telegram (Apache 2.0), in your browser. Lyric videos are packed into MP4 with{" "}
            <a
              href="https://github.com/Vanilagy/mp4-muxer"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-2"
            >
              mp4-muxer
            </a>{" "}
            (MIT).
          </p>
        </div>

        <Separator />

        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-muted-foreground">Keyboard shortcuts, line by line</p>
          <div className="space-y-1.5">
            {keybindings.map(({ keys, label }) => (
              <div key={label} className="flex min-w-0 items-center gap-2 text-xs">
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
                <span className="truncate text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <LinkButton href={SOURCE_URL} size="lg" className="w-full">
            <Icon name="code" className="size-4" />
            Source code
          </LinkButton>
          <LinkButton
            href="https://www.buymeacoffee.com/alien501"
            size="lg"
            className="w-full bg-coffee text-black hover:bg-coffee/85"
          >
            <Icon name="coffee" className="size-4" />
            Buy me a coffee
          </LinkButton>
        </div>
      </DialogContent>
    </Dialog>
  );
};
