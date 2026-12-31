import { describe, expect, it } from "vitest";
import { autoFixColors, contrastRatio, generateDarkPalette, hexToHsl, hslToHex, textPairs } from "../lib/contrast";
import { generateHeads } from "../lib/generator";
import { configErrors } from "../lib/schema";
import { designTokensCss, designTokensJson } from "../lib/tokens-export";
import type { Colors, SkillConfig } from "../lib/types";
import { validatePackage } from "../lib/validator";

const BASE_LIGHT: Colors = {
  canvas: "#F8FAFC",
  surface: "#FFFFFF",
  primary: "#1D4ED8",
  onPrimary: "#FFFFFF",
  secondary: "#475569",
  text: "#0F172A",
};

function makeConfig(colors: Colors, darkColors?: Colors): SkillConfig {
  return {
    schemaVersion: "1",
    project: {
      displayName: "Contrast Test Skill",
      slug: "contrast-test-skill",
      description: "Verifies dual Light/Dark palettes and WCAG contrast auto-fixing. Use for UI audits.",
      category: "design-system-tokens",
      tags: [],
      version: "1.0.0",
      targetAgent: "antigravity",
      builderMode: "visual",
      startMode: "blank",
    },
    designDna: {
      name: "Test DNA",
      colors,
      ...(darkColors ? { darkColors } : {}),
      typography: { fontFamily: "Inter", monoFontFamily: "JetBrains Mono", baseSize: 16, headingWeight: 700 },
      spacing: { baseUnit: 4, scale: [0, 4, 8, 16, 24, 32] },
      radius: { sm: 6, default: 10, lg: 16 },
      shadow: { style: "low" },
      density: "balanced",
    },
    rules: {
      stack: ["Next.js with TypeScript and Tailwind CSS"],
      guardrails: ["Use semantic design tokens"],
      components: ["Define empty, loading and error states"],
      workflow: ["Read references before building UI"],
      accessibility: { level: "WCAG 2.2 AA", rules: ["Support full keyboard navigation and visible focus rings"] },
    },
  };
}

describe("Auto-Fix Contrast (HSL binary search)", () => {
  it("round-trips HSL conversions accurately", () => {
    const [h, s, l] = hexToHsl("#1D4ED8");
    expect(Math.round(h)).toBeGreaterThanOrEqual(220);
    expect(Math.round(h)).toBeLessThanOrEqual(226);
    expect(hslToHex(h, s, l)).toBe("#1D4ED8");
  });

  it("leaves already-passing palettes unchanged", () => {
    const res = autoFixColors(BASE_LIGHT, 4.5);
    expect(res.changes).toEqual([]);
    expect(res.colors).toEqual(BASE_LIGHT);
  });

  it.each([
    ["sky blue primary with white text", { ...BASE_LIGHT, primary: "#38BDF8", onPrimary: "#FFFFFF" }],
    ["bright yellow primary with white text", { ...BASE_LIGHT, primary: "#FACC15", onPrimary: "#FFFFFF" }],
    ["dark-on-dark text", { canvas: "#0B1120", surface: "#131C2E", primary: "#1D4ED8", onPrimary: "#FFFFFF", secondary: "#334155", text: "#1E293B" }],
    ["pale secondary on white", { ...BASE_LIGHT, secondary: "#CBD5E1" }],
  ])("fixes %s so every pair passes >= 4.5:1", (_label, failing) => {
    const res = autoFixColors(failing, 4.5);
    expect(res.changes.length).toBeGreaterThan(0);
    for (const pair of textPairs(res.colors)) {
      expect(pair.ratio, pair.label).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("Dual Light/Dark Color Tokens", () => {
  it("generates genuinely dark palettes that pass all 4 WCAG AA pairs", () => {
    for (const light of [
      BASE_LIGHT,
      { ...BASE_LIGHT, primary: "#808080" }, // grayscale primary fallback
      { ...BASE_LIGHT, primary: "#FACC15", onPrimary: "#0F172A" },
    ]) {
      const dark = generateDarkPalette(light);
      expect(contrastRatio(dark.canvas, "#000000")).toBeLessThan(2.5);
      expect(contrastRatio(dark.surface, "#000000")).toBeLessThan(3.5);
      for (const pair of textPairs(dark)) {
        expect(pair.ratio, pair.label).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("validates darkColors in the canonical JSON schema", () => {
    const dark = generateDarkPalette(BASE_LIGHT);
    expect(configErrors(makeConfig(BASE_LIGHT))).toEqual([]);
    expect(configErrors(makeConfig(BASE_LIGHT, dark))).toEqual([]);
    expect(configErrors(makeConfig(BASE_LIGHT, { ...dark, canvas: "not-a-hex" })).length).toBeGreaterThan(0);
  });

  it("emits dark tokens/CSS only when darkColors is enabled", () => {
    const withoutDark = makeConfig(BASE_LIGHT);
    const headsWithout = generateHeads(withoutDark);
    expect(headsWithout["references/design-system.md"]).not.toContain("## Dark color tokens");
    expect(headsWithout["references/design-system.md"]).not.toContain(".dark");
    expect(designTokensCss(withoutDark.designDna)).not.toContain(".dark");
    expect(JSON.parse(designTokensJson(withoutDark.designDna)).darkColors).toBeUndefined();

    const dark = generateDarkPalette(BASE_LIGHT);
    const withDark = makeConfig(BASE_LIGHT, dark);
    const headsWith = generateHeads(withDark);
    expect(headsWith["references/design-system.md"]).toContain("## Dark color tokens");
    expect(headsWith["references/design-system.md"]).toContain("## Measured dark contrast");
    expect(headsWith["references/design-system.md"]).toContain('[data-theme="dark"]');
    expect(designTokensCss(withDark.designDna)).toContain('[data-theme="dark"]');
    expect(designTokensCss(withDark.designDna)).toContain(dark.canvas);
    expect(JSON.parse(designTokensJson(withDark.designDna)).darkColors).toEqual(dark);
  });

  it("flags low-contrast darkColors in DNA-002 and passes after autoFixColors", () => {
    const badDark: Colors = {
      canvas: "#0B1120",
      surface: "#131C2E",
      primary: "#3B82F6",
      onPrimary: "#0F172A",
      secondary: "#1E293B",
      text: "#F1F5F9",
    };
    const badCfg = makeConfig(BASE_LIGHT, badDark);
    const badFiles = generateHeads(badCfg);
    const badReport = validatePackage(badCfg, Object.fromEntries(Object.entries(badFiles).map(([k, v]) => [k, `${v}<!-- generated:start -->\n<!-- generated:end -->`])));
    const dna002 = badReport.find((f) => f.ruleId === "DNA-002")!;
    expect(dna002.passed).toBe(false);
    expect(dna002.message).toContain("Dark ·");

    const fixedCfg = makeConfig(BASE_LIGHT, autoFixColors(badDark, 4.5).colors);
    const fixedFiles = generateHeads(fixedCfg);
    const fixedReport = validatePackage(fixedCfg, Object.fromEntries(Object.entries(fixedFiles).map(([k, v]) => [k, `${v}<!-- generated:start -->\n<!-- generated:end -->`])));
    expect(fixedReport.find((f) => f.ruleId === "DNA-002")!.passed).toBe(true);
  });
});
