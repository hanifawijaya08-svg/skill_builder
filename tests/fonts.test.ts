import { describe, expect, it } from "vitest";
import {
  FONT_PAIRINGS,
  INTERFACE_FONTS,
  isCuratedInterfaceFont,
  isCuratedMonoFont,
  MONO_FONTS,
  resolvePreviewFont,
} from "../lib/fonts";

describe("Curated Typography Catalog & Font Pairings", () => {
  it("contains unique pairing IDs backed by curated interface and mono fonts", () => {
    const ids = new Set(FONT_PAIRINGS.map((p) => p.id));
    expect(ids.size).toBe(FONT_PAIRINGS.length);
    expect(FONT_PAIRINGS.length).toBe(8);
    for (const pair of FONT_PAIRINGS) {
      expect(isCuratedInterfaceFont(pair.fontFamily), pair.fontFamily).toBe(true);
      expect(isCuratedMonoFont(pair.monoFontFamily), pair.monoFontFamily).toBe(true);
      expect([500, 600, 700, 800]).toContain(pair.recommendedWeight);
    }
    expect(INTERFACE_FONTS.length).toBeGreaterThanOrEqual(8);
    expect(MONO_FONTS.length).toBeGreaterThanOrEqual(6);
  });

  it("resolves curated fonts to self-hosted CSS variables with appropriate fallbacks", () => {
    expect(resolvePreviewFont("Plus Jakarta Sans", "sans")).toContain("var(--font-preview-plus-jakarta-sans)");
    expect(resolvePreviewFont("Newsreader", "sans")).toContain("Georgia, serif");
    expect(resolvePreviewFont("JetBrains Mono", "mono")).toContain("var(--font-preview-jetbrains-mono)");
    expect(resolvePreviewFont("ibm plex mono", "mono")).toContain("var(--font-preview-ibm-plex-mono)");
  });

  it("handles custom font names safely with quote stripping", () => {
    expect(isCuratedInterfaceFont("Custom Sans")).toBe(false);
    expect(isCuratedMonoFont("Cascadia Code")).toBe(false);
    const resolved = resolvePreviewFont('Lora";color:red', "sans");
    expect(resolved).toBe('"Loracolor:red", system-ui, sans-serif');
  });
});
