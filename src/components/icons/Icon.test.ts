import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("icons", () => {
  it("every IconName has an SVG, and every SVG has a name", () => {
    const source = readFileSync(resolve("src/components/icons/Icon.tsx"), "utf8");
    const names = [...source.matchAll(/\| "([a-z0-9-]+)"/g)].map((m) => m[1]).sort();
    const files = readdirSync(resolve("src/assets/icons"))
      .map((f) => f.replace(/\.svg$/, ""))
      .sort();
    expect(names).toEqual(files);
  });
});
