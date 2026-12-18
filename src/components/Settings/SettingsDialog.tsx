import type { Theme } from "@/lib/theme";
import { settings, type WordSyncMethod } from "@/models";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { useState } from "react";
import CalibrationPanel from "./CalibrationPanel";

const THEMES: { id: Theme; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

const METHODS: { id: WordSyncMethod; label: string }[] = [
  { id: "slide", label: "Slide" },
  { id: "hold", label: "Hold" },
];

export default function SettingsDialog({ trigger }: { trigger: React.JSX.Element }) {
  const method = settings.use((s) => s.wordSyncMethod);
  const offsetMs = settings.use((s) => s.reactionOffsetMs);
  const theme = settings.use((s) => s.theme);
  const [calibrating, setCalibrating] = useState(false);

  return (
    <Dialog onOpenChange={(open) => !open && setCalibrating(false)}>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[85vh] overflow-y-auto rounded-sm sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{calibrating ? "Tap timing" : "Settings"}</DialogTitle>
        </DialogHeader>
        {calibrating ? (
          <CalibrationPanel onDone={() => setCalibrating(false)} />
        ) : (
        <>
        <Section title="Appearance">
          <Row title="Theme">
            <ButtonGroup>
              {THEMES.map(({ id, label }) => (
                <Button
                  key={id}
                  size="sm"
                  className="rounded-sm"
                  variant={id === theme ? "default" : "secondary"}
                  onClick={() => settings.change({ theme: id })}
                >
                  {label}
                </Button>
              ))}
            </ButtonGroup>
          </Row>
        </Section>
        <Section title="Syncing">
          <Row title="Word by word" description="Slide through each line, or hold a button (or Space) for each word.">
            <ButtonGroup>
              {METHODS.map(({ id, label }) => (
                <Button
                  key={id}
                  size="sm"
                  className="rounded-sm"
                  variant={id === method ? "default" : "secondary"}
                  onClick={() => settings.change({ wordSyncMethod: id })}
                >
                  {label}
                </Button>
              ))}
            </ButtonGroup>
          </Row>
          <Row
            title="Tap timing"
            description={
              offsetMs === 0
                ? "Stamps are used exactly as tapped."
                : `Stamps are moved ${Math.abs(offsetMs)} ms ${offsetMs > 0 ? "earlier" : "later"}.`
            }
          >
            <div className="flex items-center gap-x-1">
              <ButtonGroup>
                <Button size="sm" variant="secondary" onClick={() => settings.change({ reactionOffsetMs: offsetMs - 10 })}>−10</Button>
                <Button size="sm" variant="ghost" disabled className="tabular-nums">{offsetMs} ms</Button>
                <Button size="sm" variant="secondary" onClick={() => settings.change({ reactionOffsetMs: offsetMs + 10 })}>+10</Button>
              </ButtonGroup>
              <Button size="sm" className="rounded-sm" onClick={() => setCalibrating(true)}>Calibrate</Button>
            </div>
          </Row>
        </Section>
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 pb-1">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="divide-y rounded-sm border">{children}</div>
    </section>
  );
}

export function Row({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3">
      <div>
        <p className="text-sm font-semibold">{title}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
