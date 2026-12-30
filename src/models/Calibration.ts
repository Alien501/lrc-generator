import { CLICK_TRACK, clickTrackWav, measureTaps, trackDuration, type CalibrationResult } from "@/lib/calibration";
import { Howl } from "howler";
import { Model } from "@/models/Model";

interface CalibrationState {
  phase: "ready" | "tapping" | "done";
  position: number;
  taps: number;
  result: CalibrationResult | null;
}

const initialState: CalibrationState = { phase: "ready", position: 0, taps: 0, result: null };

/**
 * Plays a click track through Howler, set up like the song's player, and records where on its clock
 * each tap lands, exactly as sync stamps are taken, so the measured delay is the one stamps would have.
 */
export class Calibration extends Model<CalibrationState> {
  private howl: Howl | null = null;
  private url: string | null = null;
  private frame = 0;
  private tapTimes: number[] = [];

  constructor() {
    super(initialState);
  }

  start = () => {
    this.stop();
    this.tapTimes = [];
    this.url = URL.createObjectURL(new Blob([clickTrackWav(CLICK_TRACK)], { type: "audio/wav" }));
    this.howl = new Howl({ src: [this.url], format: ["wav"], html5: true, onend: this.finish });
    this.howl.play();
    this.setState({ ...initialState, phase: "tapping" });
    this.tick();
  };

  tap = () => {
    if (this.state.phase !== "tapping" || !this.howl) return;
    this.tapTimes.push(this.howl.seek() as number);
    this.setState({ taps: this.tapTimes.length });
  };

  reset = () => {
    this.stop();
    this.setState(initialState);
  };

  private tick = () => {
    const position = (this.howl?.seek() as number | undefined) ?? 0;
    if (position >= trackDuration(CLICK_TRACK) - 0.3) return this.finish();
    this.setState({ position });
    this.frame = requestAnimationFrame(this.tick);
  };

  private finish = () => {
    if (this.state.phase !== "tapping") return;
    this.stop();
    this.setState({ phase: "done", result: measureTaps(CLICK_TRACK, this.tapTimes) });
  };

  private stop() {
    cancelAnimationFrame(this.frame);
    this.howl?.unload();
    this.howl = null;
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
  }
}
