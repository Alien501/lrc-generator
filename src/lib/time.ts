const pad = (n: number, len = 2) => n.toString().padStart(len, "0");

// 1:05
export const formatClock = (time: number) => `${Math.floor(time / 60)}:${pad(Math.floor(time % 60))}`;

// LRC timestamp, kept identical to the previous output format.
export const formatLrcTime = (time: number) => {
  const totalMs = Math.round(time * 1000);
  const min = Math.floor(totalMs / 60_000);
  const sec = Math.floor(totalMs / 1000) % 60;
  const msec = totalMs % 1000;
  return `${pad(min)}:${pad(sec)}.${pad(msec, 3)}`;
};

/** `1:05.043`, the clock form TTML lyrics use. */
export const formatTtmlTime = (time: number) => {
  const totalMs = Math.round(time * 1000);
  return `${Math.floor(totalMs / 60_000)}:${pad(Math.floor(totalMs / 1000) % 60)}.${pad(totalMs % 1000, 3)}`;
};

/** Reads TTML time expressions: `65.043`, `1:05.043`, `0:01:05.043` or `65.043s`. */
export const parseTtmlTime = (value: string | null | undefined): number | null => {
  if (!value?.trim()) return null;
  const text = value.trim();
  if (text.endsWith("s")) {
    const n = Number(text.slice(0, -1));
    return Number.isFinite(n) ? n : null;
  }
  let seconds = 0;
  for (const part of text.split(":")) {
    const n = Number(part);
    if (!Number.isFinite(n)) return null;
    seconds = seconds * 60 + n;
  }
  return seconds;
};
