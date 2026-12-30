import { CLICK_TRACK, clickTimes, isReliable, MINIMUM_TAPS } from "@/lib/calibration";
import { calibration, settings } from "@/models";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Tap along to a beat; the app learns how late taps land and moves every new stamp earlier by that much. */
export function CalibrationPanel({ onDone }: { onDone: () => void }) {
  const phase = calibration.use((c) => c.phase);
  const position = calibration.use((c) => c.position);
  const taps = calibration.use((c) => c.taps);
  const result = calibration.use((c) => c.result);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || calibration.getState().phase !== "tapping") return;
      e.preventDefault();
      calibration.tap();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      calibration.reset();
    };
  }, []);

  const use = (offsetMs: number) => {
    settings.change({ reactionOffsetMs: offsetMs });
    onDone();
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Everyone taps a little after they hear a sound, and devices add their own audio delay. Tap on every beat after
        the four higher count-in clicks (click the pad or press any key). The app measures your delay and corrects every
        stamp you make.
      </p>
      <div className="flex justify-between">
        {clickTimes(CLICK_TRACK).map((time, i) => (
          <span
            key={i}
            className={`size-3 rounded-full transition-colors duration-100 ${
              phase === "tapping" && position >= time && position < time + 0.15
                ? "bg-foreground"
                : i < CLICK_TRACK.countIn
                  ? "bg-muted-foreground/40"
                  : "bg-accent"
            }`}
          />
        ))}
      </div>

      {phase === "ready" && (
        <Button className="w-full" onClick={calibration.start}>
          Start
        </Button>
      )}

      {phase === "tapping" && (
        <button
          onPointerDown={calibration.tap}
          className="flex h-40 w-full touch-none select-none flex-col items-center justify-center rounded-xl bg-secondary active:bg-accent"
        >
          <span className="text-lg font-bold">Tap on the beat</span>
          <span className="text-xs text-muted-foreground">{taps} taps</span>
        </button>
      )}

      {phase === "done" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-secondary p-4">
            {!result ? (
              <p className="text-sm font-semibold">
                Not enough taps. Tap on at least {MINIMUM_TAPS} beats after the count-in.
              </p>
            ) : !isReliable(result) ? (
              <p className="text-sm font-semibold">
                Your taps were uneven (about {result.spreadMs} ms). Try again, as steadily as you can.
              </p>
            ) : (
              <>
                <p className="text-sm font-semibold">
                  Your taps land {Math.abs(result.offsetMs)} ms {result.offsetMs >= 0 ? "late" : "early"}
                </p>
                <p className="text-xs text-muted-foreground">Steady to about {result.spreadMs} ms.</p>
              </>
            )}
          </div>
          <div className="flex gap-x-2">
            <Button variant="secondary" className="flex-1" onClick={calibration.start}>
              Try again
            </Button>
            {result && (
              <Button className="flex-1" onClick={() => use(result.offsetMs)}>
                Use {result.offsetMs} ms
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
