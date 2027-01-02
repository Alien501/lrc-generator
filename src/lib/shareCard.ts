import type { Line } from "@/lib/lyrics";
import type { LyricsCredit } from "@/lib/providers";

export interface CardStyle {
  background: "blurredArt" | "solid";
  shape: "square" | "story";
  showArtwork: boolean;
  showDetails: boolean;
}

/** Always on every card and lyric video: a small, fixed mark so what people share leads back to the site. */
export const CARD_WATERMARK = "LRC Generator · lrc-gen.alien501.in";

export interface CardContent {
  lines: Line[];
  title: string;
  artist: string;
  cover: HTMLImageElement | null;
  credit?: LyricsCredit;
}

export const MAX_CARD_LINES = 5;
export const CARD_WIDTH = 1080;
export const cardHeight = (style: CardStyle) => (style.shape === "story" ? 1920 : 1080);

const PAD = 84;
const FONT = '"Geist Variable", sans-serif';

/** Draws a shareable picture of a few lyric lines. Same layout as the mobile app's card, at 1080 px wide. */
export function drawLyricsCard(ctx: CanvasRenderingContext2D, content: CardContent, style: CardStyle) {
  const width = CARD_WIDTH;
  const height = cardHeight(style);
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 60);
  ctx.clip();

  drawBackground(ctx, style.background === "blurredArt" ? content.cover : null, width, height);

  let top = PAD;
  const showArt = style.showArtwork && content.cover;
  if (style.showDetails || showArt) top = drawHeader(ctx, content, style, showArt ? content.cover : null) + 48;

  const footerTop = height - PAD - (content.credit ? 75 : 33);
  drawLines(ctx, content.lines, top, footerTop - 48);
  drawFooter(ctx, content.credit, height);
  ctx.restore();
}

/** The song's cover, blurred and darkened to sit behind white lyrics; a dark gradient without one. */
export function drawBackground(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  cover: HTMLImageElement | null,
  width: number,
  height: number,
) {
  if (!cover) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#262626");
    gradient.addColorStop(1, "#0a0a0a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  const scale = Math.max(width / cover.width, height / cover.height) * 1.3;
  const w = cover.width * scale;
  const h = cover.height * scale;
  ctx.filter = "blur(108px)";
  ctx.drawImage(cover, (width - w) / 2, (height - h) / 2, w, h);
  ctx.filter = "none";
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, "rgba(0,0,0,0.25)");
  shade.addColorStop(1, "rgba(0,0,0,0.6)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}

/** Returns the header's bottom edge. */
function drawHeader(
  ctx: CanvasRenderingContext2D,
  content: CardContent,
  style: CardStyle,
  cover: HTMLImageElement | null,
) {
  const size = 156;
  let x = PAD;
  if (cover) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, PAD, size, size, 24);
    ctx.clip();
    const scale = Math.max(size / cover.width, size / cover.height);
    ctx.drawImage(
      cover,
      x + (size - cover.width * scale) / 2,
      PAD + (size - cover.height * scale) / 2,
      cover.width * scale,
      cover.height * scale,
    );
    ctx.restore();
    x += size + 36;
  }
  if (style.showDetails) {
    const maxWidth = CARD_WIDTH - PAD - x;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 48px ${FONT}`;
    ctx.fillText(ellipsize(ctx, content.title, maxWidth), x, PAD + (content.artist ? 70 : 92));
    if (content.artist) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = `500 39px ${FONT}`;
      ctx.fillText(ellipsize(ctx, content.artist, maxWidth), x, PAD + 122);
    }
  }
  return PAD + size;
}

/** Lyric lines, wrapped to the card and shrunk until they fit between `top` and `bottom`. */
function drawLines(ctx: CanvasRenderingContext2D, lines: Line[], top: number, bottom: number) {
  const maxWidth = CARD_WIDTH - PAD * 2;
  const background = (line: Line) => line.words.length > 0 && line.words.every((w) => w.background);

  let scale = 1;
  let layout: { text: string; size: number; italic: boolean; dim: boolean }[][] = [];
  let total = Infinity;
  while (scale > 0.4) {
    layout = lines.map((line) => {
      const italic = background(line);
      const size = Math.round((italic ? 57 : 78) * scale);
      ctx.font = `${italic ? "italic " : ""}800 ${size}px ${FONT}`;
      return wrap(ctx, line.text, maxWidth).map((text) => ({ text, size, italic, dim: italic }));
    });
    total =
      layout.reduce((sum, rows) => sum + rows.reduce((h, r) => h + r.size * 1.2, 0), 0) +
      (layout.length - 1) * 30 * scale;
    if (total <= bottom - top) break;
    scale -= 0.05;
  }

  let y = top + Math.max(0, (bottom - top - total) / 2);
  ctx.textBaseline = "top";
  layout.forEach((rows) => {
    rows.forEach((row) => {
      ctx.font = `${row.italic ? "italic " : ""}800 ${row.size}px ${FONT}`;
      ctx.fillStyle = row.dim ? "rgba(255,255,255,0.75)" : "#ffffff";
      ctx.fillText(row.text, PAD, y);
      y += row.size * 1.2;
    });
    y += 30 * scale;
  });
}

/** The watermark sits in the bottom corner; a provider credit, when there is one, gets its own line above it. */
function drawFooter(ctx: CanvasRenderingContext2D, credit: LyricsCredit | undefined, height: number) {
  ctx.textBaseline = "bottom";
  const y = height - PAD;

  ctx.font = `600 27px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.textAlign = "right";
  ctx.fillText(CARD_WATERMARK, CARD_WIDTH - PAD, y);
  ctx.textAlign = "left";

  if (credit) {
    ctx.font = `600 30px ${FONT}`;
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    const text = [credit.source, credit.contributor && `by ${credit.contributor}`].filter(Boolean).join(" · ");
    ctx.fillText(ellipsize(ctx, text, CARD_WIDTH - PAD * 2), PAD, y - 42);
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const rows: string[] = [];
  let row = "";
  for (const word of text.split(" ")) {
    const next = row ? `${row} ${word}` : word;
    if (row && ctx.measureText(next).width > maxWidth) {
      rows.push(row);
      row = word;
    } else {
      row = next;
    }
  }
  if (row) rows.push(row);
  return rows;
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}
