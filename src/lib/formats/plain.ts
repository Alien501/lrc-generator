import { BLANK_LINE, DEFAULT_SINGERS, untimedLine, type Line, type Singer, type SyncMode } from "@/lib/lyrics";

export interface ParsedLyrics {
  lines: Line[];
  mode: SyncMode;
  isSynced: boolean;
  singers: Singer[];
}

/** Plain text: one line per row, followed by a blank line the last real line can be "left" into. */
export const parsePlain = (text: string): Line[] => [
  ...text.split("\n").map((row) => untimedLine(row.trim())),
  { ...BLANK_LINE },
];

export const plainResult = (text: string): ParsedLyrics => ({
  lines: parsePlain(text),
  mode: "line",
  isSynced: false,
  singers: DEFAULT_SINGERS,
});

/** The lyrics as plain text, one line per row, without the trailing blank line. */
export const textOfLines = (lines: Line[]) => {
  const body = lines.length > 0 && lines[lines.length - 1].text === "" ? lines.slice(0, -1) : lines;
  return body.map((l) => l.text).join("\n");
};
