import { describe, expect, it } from "vitest";
import { generateHeads } from "../lib/generator";
import { BUILTIN_DNA } from "../lib/presets";
import { defaultRules } from "../lib/rules";
import { configErrors } from "../lib/schema";
import type { SkillConfig } from "../lib/types";
import { DEFAULT_LAYOUT, LAYOUT_NAV_PRESETS, resolvedNavStyle } from "../lib/visual-defaults";

function makeConfig(layout: SkillConfig["layout"]): SkillConfig {
  return {
    schemaVersion: "1",
    project: {
      displayName: "Nav Layout Skill",
      slug: "nav-layout-skill",
      description: "Verifies layout and navbar preset configurations. Use in layout checks.",
      category: "layout-navigation",
      tags: ["layout"],
      version: "1.0.0",
      targetAgent: "antigravity",
      builderMode: "visual",
      startMode: "preset",
    },
    designDna: structuredClone(BUILTIN_DNA[0].tokens),
    rules: defaultRules(),
    ...(layout ? { layout } : {}),
  };
}

describe("Layout & Navbar Presets (ADR-029)", () => {
  it("validates all 6 curated layout & navbar presets cleanly", () => {
    expect(LAYOUT_NAV_PRESETS.length).toBe(6);
    for (const preset of LAYOUT_NAV_PRESETS) {
      const merged = { ...DEFAULT_LAYOUT, ...preset.patch };
      expect(configErrors(makeConfig(merged)), preset.id).toEqual([]);
      expect(resolvedNavStyle(merged)).toBe(preset.patch.navStyle);
    }
  });

  it("rejects unknown navStyle values in schema validation", () => {
    const bad = makeConfig({ ...DEFAULT_LAYOUT, navStyle: "bottom-spiral" as never });
    expect(configErrors(bad).length).toBeGreaterThan(0);
  });

  it("emits Navigation style in references/components.md only when navStyle is explicitly set", () => {
    const withoutNav = generateHeads(makeConfig({ ...DEFAULT_LAYOUT }));
    expect(withoutNav["references/components.md"]).not.toContain("Navigation style:");

    const withNav = generateHeads(makeConfig({ ...DEFAULT_LAYOUT, template: "sidebar", navStyle: "sidebar-rail", collapsibleSidebar: true }));
    expect(withNav["references/components.md"]).toContain("- Navigation style: sidebar-rail");
  });
});
