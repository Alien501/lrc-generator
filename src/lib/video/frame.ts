import { firstWordTime, groupsOf, type Line } from "@/lib/lyrics";
import { CARD_WATERMARK, drawBackground } from "@/lib/shareCard";
import { resolveWordTimings } from "@/lib/wordTiming";

export type VideoShape = "vertical" | "landscape";
export type VideoStyle = "list" | "single";

export const VIDEO_SIZES: Record<VideoShape, { width: number; height: number }> = {
  vertical: { width: 1080, height: 1920 },
  landscape: { width: 1920, height: 1080 },
};

export interface VideoScene {
  shape: VideoShape;
  style: VideoStyle;
  /** Sung lines only, in order, each with a start time. */
  lines: Line[];
  title: string;
  artist: string;
  cover: HTMLImageElement | null;
}

type Canvas2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const FONT = '"Geist Variable", sans-serif';
/** A new line slides into place this fast, with the app's ease-out. */
const MOVE = 0.45;
const easeOut = (p: number) => cubicBezier(0.23, 1, 0.32, 1, p);

/** The lines that have a time, as a video can show them. */
export const videoLines = (lines: Line[]) => lines.filter((l) => l.text.trim() && startOf(l) != null);

export const startOf = (line: Line) => line.time ?? firstWordTime(line);

/**
 * Draws the video at `time` seconds into the song, over a backdrop made once by `makeBackdrop`. Pure drawing, so the
 * preview and the encoder show the same frames.
 */
export function drawVideoFrame(ctx: Canvas2D, scene: VideoScene, backdrop: CanvasImageSource, time: number) {
  const { width, height } = VIDEO_SIZES[scene.shape];
  ctx.drawImage(backdrop, 0, 0, width, height);
  const active = activeLine(scene.lines, time);
  if (scene.style === "list") drawList(ctx, scene, time, active);
  else drawSingle(ctx, scene, time, active);
}

/** The blurred cover and the song's name, which never change: drawn once, not every frame. */
export function makeBackdrop(scene: VideoScene): OffscreenCanvas {
  const { width, height } = VIDEO_SIZES[scene.shape];
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  drawBackground(ctx, scene.cover, width, height);
  drawHeader(ctx, scene, width);
  drawWatermark(ctx, scene, width, height);
  return canvas;
}

function activeLine(lines: Line[], time: number) {
  let index = -1;
  lines.forEach((line, i) => {
    if ((startOf(line) ?? Infinity) <= time) index = i;
  });
  return index;
}

/** Margins from the short side, so a landscape frame isn't given huge ones. */
const padOf = (scene: VideoScene) => {
  const { width, height } = VIDEO_SIZES[scene.shape];
  return Math.round(Math.min(width, height) * 0.078);
};

/** Lyrics sit between the song's name and the watermark, fading out at both edges. */
const lyricsArea = (scene: VideoScene) => {
  const pad = padOf(scene);
  return { top: pad + 112 + 40, bottom: VIDEO_SIZES[scene.shape].height - pad - 60 };
};

function drawHeader(ctx: Canvas2D, scene: VideoScene, width: number) {
  const x = padOf(scene);
  const top = x;
  const size = 112;
  let textX = x;
  if (scene.cover) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, top, size, size, 20);
    ctx.clip();
    const cover = scene.cover;
    const scale = Math.max(size / cover.width, size / cover.height);
    ctx.drawImage(
      cover,
      x + (size - cover.width * scale) / 2,
      top + (size - cover.height * scale) / 2,
      cover.width * scale,
      cover.height * scale,
    );
    ctx.restore();
    textX += size + 28;
  }
  const maxWidth = width - x - textX;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(ellipsize(ctx, scene.title, maxWidth), textX, top + (scene.artist ? 50 : 70));
  if (scene.artist) {
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `500 32px ${FONT}`;
    ctx.fillText(ellipsize(ctx, scene.artist, maxWidth), textX, top + 94);
  }
}

/** The same mark as the share card, in the same corner; it can't be turned off. */
function drawWatermark(ctx: Canvas2D, scene: VideoScene, width: number, height: number) {
  ctx.textBaseline = "bottom";
  ctx.textAlign = "right";
  ctx.font = `600 28px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillText(CARD_WATERMARK, width - padOf(scene), height - padOf(scene));
  ctx.textAlign = "left";
}

/** Like sing along: every line, the sung one in full white and centred, the list sliding up as lines change. */
function drawList(ctx: Canvas2D, scene: VideoScene, time: number, active: number) {
  const { width, height } = VIDEO_SIZES[scene.shape];
  const x = padOf(scene);
  const size = scene.shape === "vertical" ? 72 : 64;
  const gap = size * 0.55;
  const maxWidth = width - x * 2;
  const sizes = scene.lines.map((line) => fit(ctx, line, size, maxWidth));
  const rows = scene.lines.map((line, i) => {
    ctx.font = `800 ${sizes[i]}px ${FONT}`;
    return layout(ctx, line, maxWidth);
  });
  const heights = rows.map((r, i) => r.length * sizes[i] * 1.18);
  const tops: number[] = [];
  heights.reduce((y, h, i) => ((tops[i] = y), y + h + gap), 0);

  // Centre the sung line; the move from the last one eases out over MOVE seconds.
  const centreOf = (i: number) => (i < 0 ? -gap : tops[i] + heights[i] / 2);
  const since = active >= 0 ? time - startOf(scene.lines[active])! : MOVE;
  const p = easeOut(Math.min(1, since / MOVE));
  const centre = centreOf(active - 1) + (centreOf(active) - centreOf(active - 1)) * p;
  const area = lyricsArea(scene);
  const offset = (area.top + area.bottom) / 2 - centre;

  ctx.save();
  // Lines fade out under the header and the watermark instead of being cut.
  ctx.beginPath();
  ctx.rect(0, area.top, width, area.bottom - area.top);
  ctx.clip();
  rows.forEach((lineRows, i) => {
    const top = tops[i] + offset;
    if (top > height || top + heights[i] < 0) return;
    const alpha = i === active ? 0.35 + 0.65 * p : i === active - 1 ? 1 - 0.75 * p : i < active ? 0.25 : 0.35;
    const edge = Math.min(
      1,
      Math.max(0, Math.min(top - area.top, area.bottom - (top + heights[i])) / (sizes[i] * 2) + 0.5),
    );
    drawRows(ctx, scene.lines[i], lineRows, x, top, sizes[i], alpha * edge, i === active ? time : null, "left");
  });
  ctx.restore();
}

/** One big line at a time, centred, word by word when the words are timed. */
function drawSingle(ctx: Canvas2D, scene: VideoScene, time: number, active: number) {
  const { width } = VIDEO_SIZES[scene.shape];
  if (active < 0) return;
  const line = scene.lines[active];
  const x = padOf(scene);
  const maxWidth = width - x * 2;
  let size = fit(ctx, line, scene.shape === "vertical" ? 104 : 96, maxWidth);
  ctx.font = `800 ${size}px ${FONT}`;
  let rows = layout(ctx, line, maxWidth);
  // A long line shrinks rather than running off the frame.
  while (rows.length > 4 && size > 56) {
    size -= 8;
    ctx.font = `800 ${size}px ${FONT}`;
    rows = layout(ctx, line, maxWidth);
  }
  const blockHeight = rows.length * size * 1.15;
  const since = time - startOf(line)!;
  const p = easeOut(Math.min(1, since / 0.3));
  // Enters rising a little, as the app's fadeRise does.
  const area = lyricsArea(scene);
  const top = (area.top + area.bottom - blockHeight) / 2 + (1 - p) * size * 0.3;
  drawRows(ctx, line, rows, width / 2, top, size, p, time, "center");
}

/** The text size for a line: `size`, or smaller when one of its words is wider than the frame on its own. */
function fit(ctx: Canvas2D, line: Line, size: number, maxWidth: number) {
  ctx.font = `800 ${size}px ${FONT}`;
  const widest = Math.max(
    0,
    ...groupsOf(line.words).map((g) => ctx.measureText(g.map((i) => line.words[i].text).join("")).width),
  );
  return widest > maxWidth ? (size * maxWidth) / widest : size;
}

/** A line wrapped to `maxWidth`: rows of word groups (a group is a word, or the syllables of one). */
type Rows = number[][][];

function layout(ctx: Canvas2D, line: Line, maxWidth: number): Rows {
  const textOf = (group: number[]) => group.map((i) => line.words[i].text).join("");
  const rows: Rows = [];
  let row: number[][] = [];
  for (const group of groupsOf(line.words)) {
    const next = [...row, group];
    if (row.length && ctx.measureText(next.map(textOf).join(" ")).width > maxWidth) {
      rows.push(row);
      row = [group];
    } else {
      row = next;
    }
  }
  if (row.length) rows.push(row);
  return rows;
}

/**
 * Draws a line's rows. While it is sung (`time` set), each word fills from faded to white as it is sung, the same as
 * the preview.
 */
function drawRows(
  ctx: Canvas2D,
  line: Line,
  rows: Rows,
  x: number,
  top: number,
  size: number,
  alpha: number,
  time: number | null,
  align: "left" | "center",
) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  const timings = time != null && line.words.some((w) => w.time != null) ? resolveWordTimings(line) : null;
  const space = ctx.measureText(" ").width;
  rows.forEach((row, r) => {
    const y = top + r * size * (align === "center" ? 1.15 : 1.18);
    const text = row.map((g) => g.map((i) => line.words[i].text).join("")).join(" ");
    let wx = align === "center" ? x - ctx.measureText(text).width / 2 : x;
    if (!timings) {
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fillText(text, wx, y);
      return;
    }
    for (const group of row) {
      for (const i of group) {
        const piece = line.words[i].text;
        const w = ctx.measureText(piece).width;
        const t = timings[i];
        const fill = Math.min(1, Math.max(0, (time! - t.start) / Math.max(0.05, t.end - t.start)));
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.45})`;
        ctx.fillText(piece, wx, y);
        if (fill > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(wx, y - size * 0.2, w * fill, size * 1.4);
          ctx.clip();
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.fillText(piece, wx, y);
          ctx.restore();
        }
        wx += w;
      }
      wx += space;
    }
  });
}

function ellipsize(ctx: Canvas2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

/** The y of a CSS cubic-bezier at progress `x`, by bisection: the same curves the rest of the app uses. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (at(x1, x2, mid) < x) lo = mid;
    else hi = mid;
  }
  return at(y1, y2, (lo + hi) / 2);
}
