import type { Theme } from "@/lib/theme";
import { formatBytes } from "@/lib/bytes";
import { SPEECH_MODELS } from "@/lib/speech/catalog";
import { autoSync, settings, type WordSyncMethod } from "@/models";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Icon } from "@/components/icons/Icon";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";
import { CalibrationPanel } from "@/features/settings/CalibrationPanel";

const THEMES: { id: Theme; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

const METHODS: { id: WordSyncMethod; label: string }[] = [
  { id: "slide", label: "Slide" },
  { id: "hold", label: "Hold" },
];

export function SettingsDialog({ trigger }: { trigger: React.JSX.Element }) {
  const method = settings.use((s) => s.wordSyncMethod);
  const offsetMs = settings.use((s) => s.reactionOffsetMs);
  const theme = settings.use((s) => s.theme);
  const [calibrating, setCalibrating] = useState(false);

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) autoSync.refresh();
        else setCalibrating(false);
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{calibrating ? "Tap timing" : "Settings"}</DialogTitle>
        </DialogHeader>
        {calibrating ? (
          <CalibrationPanel onDone={() => setCalibrating(false)} />
        ) : (
          <>
            <Section title="Appearance">
              <Row title="Theme">
                <Segmented
                  label="Theme"
                  value={theme}
                  onChange={(id) => settings.change({ theme: id })}
                  options={THEMES.map(({ id, label }) => ({ value: id, label }))}
                />
              </Row>
            </Section>
            <Section title="Syncing">
              <Row
                title="Word by word"
                description="Slide through each line, or hold a button (or Space) for each word."
              >
                <Segmented
                  label="Word by word"
                  value={method}
                  onChange={(id) => settings.change({ wordSyncMethod: id })}
                  options={METHODS.map(({ id, label }) => ({ value: id, label }))}
                />
              </Row>
              <Row
                title="Tap timing"
                description={
                  offsetMs === 0
                    ? "Stamps are used exactly as tapped."
                    : `Stamps are moved ${Math.abs(offsetMs)} ms ${offsetMs > 0 ? "earlier" : "later"}.`
                }
              >
                <div className="flex items-center">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => settings.change({ reactionOffsetMs: offsetMs - 10 })}
                  >
                    −10
                  </Button>
                  <span className="w-16 text-center font-mono text-[13px] font-semibold tabular-nums">
                    {offsetMs} ms
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => settings.change({ reactionOffsetMs: offsetMs + 10 })}
                  >
                    +10
                  </Button>
                </div>
              </Row>
              <Row title="Calibrate" description="Tap along to a beat to measure how late you tap.">
                <Button size="sm" variant="raised" onClick={() => setCalibrating(true)}>
                  <Icon name="timer" className="size-4" /> Calibrate
                </Button>
              </Row>
            </Section>
            <SpeechModels />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Languages auto-sync downloaded into this browser, so they can be removed to free the space. */
function SpeechModels() {
  const installed = autoSync.use((s) => s.installed);
  const models = SPEECH_MODELS.filter((m) => installed.has(m.file));
  if (models.length === 0) return null;
  const languagesLeft = models.some((m) => !m.voiceDetection);
  const used = [...installed.values()].reduce((sum, size) => sum + size, 0);

  return (
    <Section title={`Auto-sync languages · ${formatBytes(used)}`}>
      {models.map((model) => (
        <Row
          key={model.file}
          title={model.voiceDetection ? "Voice detection" : model.languages.join(", ")}
          description={
            model.voiceDetection
              ? `Needed by every language · ${formatBytes(installed.get(model.file)!)}`
              : formatBytes(installed.get(model.file)!)
          }
        >
          <Button
            size="sm"
            variant="ghost"
            disabled={model.voiceDetection && languagesLeft}
            onClick={() => autoSync.remove(model)}
          >
            Delete
          </Button>
        </Row>
      ))}
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 pb-1">
      <p className="px-1 text-[13px] font-semibold text-muted-foreground">{title}</p>
      <div className="divide-y divide-background rounded-xl bg-secondary">{children}</div>
    </section>
  );
}

export function Row({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{title}</p>
        {description && <p className="text-[13px] leading-snug text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
