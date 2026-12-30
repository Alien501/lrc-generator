import { describe, expect, it } from "vitest";
import { CLICK_TRACK, clickTimes, clickTrackWav, isReliable, measureTaps, trackDuration } from "@/lib/calibration";

const beats = clickTimes(CLICK_TRACK).slice(CLICK_TRACK.countIn);

describe("tap calibration", () => {
  it("steady late taps measure as that delay", () => {
    const result = measureTaps(
      CLICK_TRACK,
      beats.map((b) => b + 0.18),
    )!;
    expect(result.offsetMs).toBe(180);
    expect(isReliable(result)).toBe(true);
  });

  it("a stray tap does not move the median", () => {
    expect(measureTaps(CLICK_TRACK, [...beats.map((b) => b + 0.15), beats[3] + 0.29])!.offsetMs).toBe(150);
  });

  it("too few taps give no result", () => {
    expect(measureTaps(CLICK_TRACK, [beats[0] + 0.1])).toBeNull();
  });

  it("uneven taps are flagged as unreliable", () => {
    expect(
      isReliable(
        measureTaps(
          CLICK_TRACK,
          beats.map((b, i) => b + (i % 2 ? 0.25 : 0)),
        )!,
      ),
    ).toBe(false);
  });

  it("builds a valid WAV of the right length", () => {
    const wav = clickTrackWav(CLICK_TRACK, 8000);
    const view = new DataView(wav.buffer);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(view.getUint32(40, true)).toBe(wav.length - 44);
    expect((wav.length - 44) / 2 / 8000).toBeCloseTo(trackDuration(CLICK_TRACK), 2);
  });
});
