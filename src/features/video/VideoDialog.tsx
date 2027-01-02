import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/segmented";
import { downloadBlob } from "@/lib/download";
import { ANDROID_APP_URL } from "@/lib/seo";
import { formatClock } from "@/lib/time";
import { canMakeVideos, makeVideo } from "@/lib/video/encode";
import {
  drawVideoFrame,
  makeBackdrop,
  startOf,
  VIDEO_SIZES,
  videoLines,
  type VideoScene,
  type VideoShape,
  type VideoStyle,
} from "@/lib/video/frame";
import { lyrics, song } from "@/models";

/** Reels, Shorts and Status take these; a whole song is for YouTube. */
type Length = "15" | "30" | "60" | "whole";

/** Starts this long before the first line, so the video doesn't open mid-word. */
const LEAD_IN = 0.6;

type Making =
  { state: "idle" } | { state: "making"; progress: number } | { state: "done"; video: Blob } | { state: "failed" };

/** Turns the synced lyrics into a video to post: the song, its cover, and the lyrics as they are sung. */
export function VideoDialog({ trigger, startLine }: { trigger: React.JSX.Element; startLine: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="flex max-h-[92vh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Make a lyric video</DialogTitle>
        </DialogHeader>
        {open && <VideoEditor startLine={startLine} />}
      </DialogContent>
    </Dialog>
  );
}

function VideoEditor({ startLine }: { startLine: number }) {
  const allLines = lyrics.use((l) => l.lines);
  const lines = useMemo(() => videoLines(allLines), [allLines]);
  const title = song.use((s) => s.title || song.baseName);
  const artist = song.use((s) => s.artist);
  const duration = song.use((s) => s.duration);
  const cover = useCover(song.use((s) => s.coverUrl));
  const [shape, setShape] = useState<VideoShape>("vertical");
  const [style, setStyle] = useState<VideoStyle>("list");
  const [length, setLength] = useState<Length>("30");
  // The line the part starts at: the one playing when the dialog opened, else the first.
  const [from, setFrom] = useState(() => {
    const playing = allLines[startLine];
    return Math.max(0, playing ? lines.indexOf(playing) : 0);
  });
  const [making, setMaking] = useState<Making>({ state: "idle" });
  const [supported, setSupported] = useState<boolean | null>(null);
  const stop = useRef<AbortController | null>(null);

  useEffect(() => {
    canMakeVideos().then(setSupported);
    return () => stop.current?.abort();
  }, []);

  const scene: VideoScene = useMemo(
    () => ({ shape, style, lines, title, artist, cover }),
    [shape, style, lines, title, artist, cover],
  );
  // A finished video belongs to the choices it was made with; changing one means making it again.
  useEffect(
    () => setMaking((m) => (m.state === "done" || m.state === "failed" ? { state: "idle" } : m)),
    [scene, length, from],
  );

  const start = length === "whole" || !lines[from] ? 0 : Math.max(0, startOf(lines[from])! - LEAD_IN);
  const end = length === "whole" ? duration : Math.min(duration || Infinity, start + Number(length));

  const make = async () => {
    stop.current = new AbortController();
    setMaking({ state: "making", progress: 0 });
    song.pause();
    try {
      const video = await makeVideo({
        scene,
        song: song.getState().file!,
        start,
        end,
        signal: stop.current.signal,
        onProgress: (progress) => setMaking({ state: "making", progress }),
      });
      setMaking({ state: "done", video });
    } catch (error) {
      if (stop.current.signal.aborted) setMaking({ state: "idle" });
      else {
        console.error(error);
        setMaking({ state: "failed" });
      }
    }
  };

  const fileName = `${title || "lyrics"}.mp4`;
  const file = making.state === "done" ? new File([making.video], fileName, { type: "video/mp4" }) : null;
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });

  if (lines.length === 0) {
    return <p className="text-[15px] text-muted-foreground">Sync the lyrics first: a video needs their times.</p>;
  }

  return (
    <div className="flex min-h-0 flex-col gap-y-4 overflow-y-auto">
      <Preview scene={scene} start={start} end={end} />
      <div className="flex flex-wrap gap-2">
        <Segmented
          label="Shape"
          value={shape}
          onChange={setShape}
          options={[
            { value: "vertical", label: "Vertical" },
            { value: "landscape", label: "Landscape" },
          ]}
        />
        <Segmented
          label="Style"
          value={style}
          onChange={setStyle}
          options={[
            { value: "list", label: "Sing along" },
            { value: "single", label: "Big line" },
          ]}
        />
      </div>
      <Segmented
        label="Length"
        className="w-full"
        value={length}
        onChange={setLength}
        options={[
          { value: "15", label: "15 s" },
          { value: "30", label: "30 s" },
          { value: "60", label: "60 s" },
          { value: "whole", label: "Full" },
        ]}
      />
      {length !== "whole" && (
        <div className="space-y-1.5">
          <p className="px-1 text-[13px] font-semibold text-muted-foreground">
            Starts at · {formatClock(start)} to {formatClock(end)}
          </p>
          <div className="max-h-44 overflow-y-auto rounded-xl bg-secondary p-1">
            {lines.map((line, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setFrom(i)}
                className={`flex w-full items-baseline gap-x-3 rounded-lg px-3 py-2 text-left text-[14px] transition-colors ${
                  i === from ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                <span className="font-mono text-xs tabular-nums opacity-70">{formatClock(startOf(line)!)}</span>
                <span className="min-w-0 truncate">{line.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {supported === false ? (
        <p className="text-sm text-muted-foreground">
          This browser can't make videos. Use Chrome or Edge, or{" "}
          <a href={ANDROID_APP_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            the Android app
          </a>
          .
        </p>
      ) : making.state === "making" ? (
        <div className="space-y-2">
          <p className="text-[15px] text-muted-foreground">Making the video… {Math.round(making.progress * 100)}%</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full origin-left bg-primary transition-transform duration-300 ease-linear"
              style={{ transform: `scaleX(${making.progress})` }}
            />
          </div>
          <Button size="lg" variant="secondary" className="w-full" onClick={() => stop.current?.abort()}>
            Stop
          </Button>
        </div>
      ) : making.state === "done" && file ? (
        <div className="flex gap-x-2">
          {canShare && (
            <Button size="lg" variant="secondary" onClick={() => navigator.share({ files: [file] }).catch(() => {})}>
              <Icon name="share" className="size-4" /> Share
            </Button>
          )}
          <Button size="lg" className="flex-1" onClick={() => downloadBlob(making.video, fileName)}>
            <Icon name="download" className="size-4" /> Save video
          </Button>
        </div>
      ) : (
        <>
          {making.state === "failed" && (
            <p className="text-sm text-muted-foreground">The video couldn't be made. Try a shorter part.</p>
          )}
          <Button size="lg" disabled={supported !== true || !duration} onClick={make}>
            <Icon name="video" className="size-4" /> Make video
          </Button>
        </>
      )}
    </div>
  );
}

/** The video as it will look: follows the song while it plays, else shows the start of the part. */
function Preview({ scene, start, end }: { scene: VideoScene; start: number; end: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const playing = song.use((s) => s.playing);
  const backdrop = useMemo(() => makeBackdrop(scene), [scene]);
  const { width, height } = VIDEO_SIZES[scene.shape];

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    const draw = () => {
      drawVideoFrame(ctx, scene, backdrop, playing ? song.currentTime : start + LEAD_IN + 0.5);
      if (playing) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [scene, backdrop, playing, start]);

  return (
    <div className="flex flex-col items-center gap-y-2">
      <canvas
        ref={canvas}
        width={width}
        height={height}
        className={`rounded-2xl bg-secondary ${scene.shape === "vertical" ? "h-[38vh] w-auto" : "w-full max-w-md"}`}
      />
      <Button size="sm" variant="ghost" onClick={() => (playing ? song.pause() : song.playPart(start, end))}>
        <Icon name={playing ? "pause" : "play"} className="size-4" /> {playing ? "Pause" : "Play this part"}
      </Button>
    </div>
  );
}

const useCover = (url: string | null) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) return setImage(null);
    const img = new Image();
    img.onload = () => setImage(img);
    img.src = url;
  }, [url]);
  return image;
};
