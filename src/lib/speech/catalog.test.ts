import { describe, expect, it } from "vitest";
import { codesOf, ENGLISH_MODEL, SPEECH_MODELS, speechLanguages } from "./catalog";

describe("speech catalog", () => {
  it("lists every model once, with a full checksum and the codes of its languages", () => {
    expect(new Set(SPEECH_MODELS.map((m) => m.file)).size).toBe(SPEECH_MODELS.length);
    for (const model of SPEECH_MODELS) {
      expect(model.sha256).toMatch(/^[0-9a-f]{64}$/);
      if (!model.voiceDetection) expect(codesOf(model)).toHaveLength(model.languages.length);
    }
  });

  it("offers each language once, from a downloaded pack when there is one", () => {
    const all = speechLanguages(new Set());
    expect(new Set(all.map((l) => l.name)).size).toBe(all.length);
    expect(all[0].model).toBe(ENGLISH_MODEL);
    expect(all.find((l) => l.name === "Bengali")!.model.file).toBe("bn.tzf.gz");
    expect(speechLanguages(new Set(["en-es-it-pt.tzf.gz"]))[0].model.file).toBe("en-es-it-pt.tzf.gz");
  });
});
