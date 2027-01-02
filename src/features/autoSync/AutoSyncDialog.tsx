import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatBytes } from "@/lib/bytes";
import { speechLanguages, VOICE_DETECTION, type SpeechLanguage } from "@/lib/speech/catalog";
import { confidenceOf } from "@/lib/speech/align";
import { autoSync, lyrics } from "@/models";
import { LanguageList } from "./LanguageList";

/**
 * Listens to the song and times every line, or with no lyrics yet writes them, as a first draft to check and fix.
 * `onWrote` is where to go to fix lyrics it wrote.
 */
export function AutoSyncDialog({ trigger, onWrote }: { trigger: React.JSX.Element; onWrote?: () => void }) {
  const [open, setOpen] = useState(false);
  // Decided when it opens: once lyrics are written the song has text, but this is still the dialog that wrote them.
  const [writing, setWriting] = useState(false);
  const [byWord, setByWord] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [chosenName, setChosenName] = useState<string | null>(null);
  const installed = autoSync.use((s) => s.installed);

  useEffect(() => {
    if (open) autoSync.refresh();
  }, [open]);

  const onOpenChange = (next: boolean) => {
    if (next) {
      setWriting(!lyrics.getState().text.trim());
      setByWord(lyrics.getState().mode === "word");
    } else autoSync.close();
    setChoosing(false);
    setOpen(next);
  };

  const all = speechLanguages(new Set(installed.keys()));
  // What was picked, else the first downloaded language, else English to download.
  const language = all.find((l) => l.name === chosenName) ?? all.find((l) => installed.has(l.model.file)) ?? all[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{choosing ? "Language of the song" : writing ? "Write lyrics" : "Auto-sync"}</DialogTitle>
        </DialogHeader>
        {choosing ? (
          <LanguageList
            selected={language}
            onPick={(picked) => {
              setChosenName(picked.name);
              setChoosing(false);
            }}
            onBack={() => setChoosing(false)}
          />
        ) : (
          // Scrolls when zoom makes it taller than the dialog.
          <div className="-mx-1 min-h-0 overflow-y-auto px-1">
            <Body
              language={language}
              writing={writing}
              byWord={byWord}
              onChooseLanguage={() => setChoosing(true)}
              onClose={(then) => {
                onOpenChange(false);
                then?.();
              }}
              onWrote={onWrote}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface BodyProps {
  language: SpeechLanguage;
  writing: boolean;
  /** Syncing word by word, so it times words rather than lines. */
  byWord: boolean;
  onChooseLanguage: () => void;
  onClose: (then?: () => void) => void;
  onWrote?: () => void;
}

function Body({ language, writing, byWord, onChooseLanguage, onClose, onWrote }: BodyProps) {
  const phase = autoSync.use((s) => s.phase);
  const installed = autoSync.use((s) => s.installed);
  const downloading = autoSync.use((s) => s.downloading);
  const failed = autoSync.use((s) => s.failed);

  switch (phase.kind) {
    case "listening":
      return (
        <Column>
          <Muted>
            {phase.progress === 0 ? "Getting the song ready…" : `Listening… ${Math.round(phase.progress * 100)}%`}
          </Muted>
          <Bar value={phase.progress === 0 ? null : phase.progress} />
          <Button size="lg" variant="secondary" onClick={autoSync.cancel}>
            Cancel
          </Button>
        </Column>
      );
    case "done":
      return (
        <Result
          headline={
            phase.lines === 1 && phase.heard === 1
              ? "It timed the line from what it heard."
              : phase.heard === phase.lines
                ? `It timed all ${phase.lines} lines from what it heard.`
                : `It timed ${phase.heard} of ${phase.lines} lines from what it heard, and placed the rest between them.`
          }
          detail={
            byWord
              ? "Play it back and fix any word that is off: click it to change its time."
              : "Play it back and fix any line that is off: press Next line as it starts, or nudge its time."
          }
          action="Check the times"
          onAction={() => onClose()}
        />
      );
    case "wrote":
      return (
        <Result
          headline={`It wrote ${count(phase.lines, "line")} from what it heard, already timed.`}
          detail="On the sync page, double-click a line to fix its words; its time stays. Then play it back to check the times."
          action="Fix the lines"
          onAction={() => onClose(onWrote)}
        />
      );
    case "too-little":
      return (
        <Column>
          <Result
            headline={`It made out the words of only ${percent(confidenceOf(phase.result))} of the lines.`}
            detail={`So nothing was changed: most times would be guesses. Busy mixes and quiet vocals are the usual reason.${phase.result.heard.size ? ` You can still keep the ${count(phase.result.heard.size, "line")} it heard and fix the rest.` : ""}`}
            action="Sync by hand"
            onAction={() => onClose()}
          />
          {phase.result.heard.size > 0 && (
            <Button variant="ghost" onClick={autoSync.useAnyway}>
              Keep its times anyway
            </Button>
          )}
        </Column>
      );
    case "failed":
      return <Result headline={phase.message} action="Close" onAction={() => onClose()} />;
  }

  const needed = [language.model, VOICE_DETECTION].filter((m) => !installed.has(m.file));
  const progress = needed.map((m) => downloading[m.file]).filter((p) => p != null);
  const share = progress.length ? progress.reduce((a, b) => a + b) / progress.length : null;
  const error = needed.map((m) => failed[m.file]).find(Boolean);

  return (
    <Column>
      <Muted>
        {needed.length
          ? "Auto-sync listens with a speech model that runs in your browser. Each language downloads once."
          : writing
            ? "Listens to the song and writes down what it hears, already timed, as a first draft. You fix the words."
            : `Listens to the song and times every ${byWord ? "word" : "line"}, as a first draft. You check it and fix what is off.`}
      </Muted>
      <button
        type="button"
        onClick={onChooseLanguage}
        className="flex min-h-14 items-center gap-x-3 rounded-2xl bg-secondary px-4 text-left transition-colors hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]"
      >
        <span className="flex-1 text-[15px]">Language</span>
        <span className="text-[15px] text-muted-foreground">{language.name}</span>
        <Icon name="chevron-right" className="size-4 text-muted-foreground" />
      </button>
      <Warning>{warningFor(language, writing)}</Warning>
      {needed.length === 0 ? (
        <Button size="lg" onClick={() => autoSync.start(language)}>
          <Icon name="auto-sync" className="size-4" /> {writing ? "Write lyrics" : "Start"}
        </Button>
      ) : share != null ? (
        <>
          <Muted>
            Downloading {language.name}… {Math.round(share * 100)}%
          </Muted>
          <Bar value={share} />
          <Button size="lg" variant="secondary" onClick={() => needed.forEach(autoSync.cancelDownload)}>
            Stop download
          </Button>
        </>
      ) : (
        <>
          {error && <Warning>{error}</Warning>}
          {/* Wraps rather than spilling out of the dialog at large zoom. */}
          <Button
            size="lg"
            className="h-auto min-h-11 py-2.5 whitespace-normal"
            onClick={() => autoSync.download(language.model)}
          >
            <Icon name="download" className="size-4" /> Download {language.name} ·{" "}
            {formatBytes(needed.reduce((sum, m) => sum + m.size, 0))}
          </Button>
        </>
      )}
    </Column>
  );
}

function warningFor(language: SpeechLanguage, writing: boolean) {
  const english = language.code === "en";
  if (!writing) {
    return english
      ? "Works best on clear vocals. Busy mixes need more fixing."
      : `Works best on English songs. In ${language.name}, expect to fix more of the lines.`;
  }
  // Measured: about half the words of English songs, about one in six of Tamil ones.
  return english
    ? "Gets about half the words right, so expect to fix most lines. Still quicker than typing."
    : `Works best on English songs. In ${language.name} it may get only a few words right; fetching the lyrics is often better.`;
}

function Result({
  headline,
  detail,
  action,
  onAction,
}: {
  headline: string;
  detail?: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <Column>
      <p className="text-base leading-snug font-medium">{headline}</p>
      {detail && <Muted>{detail}</Muted>}
      <Button size="lg" onClick={onAction}>
        {action}
      </Button>
    </Column>
  );
}

/** "1 line", "3 lines". */
const count = (n: number, noun: string) => `${n} ${n === 1 ? noun : `${noun}s`}`;

/** A share as a whole percentage, but never "0%" for something it did hear. */
const percent = (share: number) => (share > 0 && share < 0.005 ? "under 1%" : `${Math.round(share * 100)}%`);

function Column({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-y-3">{children}</div>;
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-muted-foreground">{children}</p>;
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-x-2.5 text-sm leading-snug text-muted-foreground">
      <Icon name="warning" className="mt-px size-4 shrink-0" />
      {children}
    </p>
  );
}

/** A progress bar; null while there is no telling how far along it is. */
function Bar({ value }: { value: number | null }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
      {value == null ? (
        <div className="indeterminate h-full w-1/3 rounded-full bg-primary" />
      ) : (
        // Scaled rather than sized, so it never lays the dialog out again as it moves.
        <div
          className="h-full origin-left bg-primary transition-transform duration-300 ease-linear"
          style={{ transform: `scaleX(${value})` }}
        />
      )}
    </div>
  );
}
