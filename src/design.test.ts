import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/** The checkable rules from DESIGN.md. Primitives in components/ui own their styles and are left out. */
const RULES: { pattern: RegExp; rule: string }[] = [
  { pattern: /\brounded-(?:xs|sm|md)\b/, rule: "Corners come from components: rounded-lg, -xl, -2xl or -full" },
  { pattern: /\btransition-all\b/, rule: "Name the properties that animate" },
  { pattern: /\bease-in\b/, rule: "Never ease-in on UI" },
  {
    pattern: /\b(?:zinc|gray|slate|neutral|stone|red|green|amber|yellow|blue)-\d{2,3}\b/,
    rule: "Colours come from tokens, not the raw palette",
  },
  { pattern: /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])/, rule: "Colours live in index.css" },
  {
    pattern: /\b(?:ring|border|outline)-(?:success|destructive|warning)\b/,
    rule: "State is a fill, never a coloured outline",
  },
  { pattern: /<input[^>]*type="checkbox"[^>]*\/>/, rule: "Use accent-primary checkboxes or Switch" },
];

const UI = resolve("src/components/ui");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return path === UI ? [] : sources(path);
    return /\.tsx$/.test(name) ? [path] : [];
  });
}

describe("design rules", () => {
  const files = ["src/features", "src/pages", "src/components"].flatMap((dir) => sources(resolve(dir)));

  it.each(RULES)("$rule", ({ pattern }) => {
    const offenders = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .flatMap((line, i) =>
          pattern.test(line) && !line.includes("accent-primary") ? [`${relative(".", file)}:${i + 1}`] : [],
        ),
    );
    expect(offenders).toEqual([]);
  });
});
