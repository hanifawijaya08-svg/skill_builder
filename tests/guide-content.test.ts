import { describe, expect, it } from "vitest";
import { BEGINNER_INTRO, GUIDE_FAQS, GUIDE_SECTIONS, INSTALL_PLATFORMS } from "../lib/guide-content";
import { EXPORT_PLATFORMS } from "../lib/platform-export";

describe("User Guide content", () => {
  it("gives every section unique ID, fungsi, kegunaan, and at least 3 cara pakai steps", () => {
    const ids = new Set<string>();
    for (const s of GUIDE_SECTIONS) {
      expect(ids.has(s.id), `duplicate section id: ${s.id}`).toBe(false);
      ids.add(s.id);
      expect(s.summary.trim().length).toBeGreaterThan(20);
      expect(s.usefulness.trim().length).toBeGreaterThan(20);
      expect(s.steps.length).toBeGreaterThanOrEqual(3);
    }
    for (const link of BEGINNER_INTRO.updates) {
      expect(ids.has(link.href.slice(1)), `broken update anchor: ${link.href}`).toBe(true);
    }
  });

  it("covers all 5 destination platforms from EXPORT_PLATFORMS", () => {
    const exportIds = EXPORT_PLATFORMS.map((p) => p.id).sort();
    const guideIds = INSTALL_PLATFORMS.map((p) => p.id).sort();
    expect(guideIds).toEqual(exportIds);
  });

  it("documents curated typography, 6 layout/navbar presets, outdated tracking, previews, and Combined Markdown", () => {
    const corpus = [
      ...GUIDE_SECTIONS.flatMap((s) => [s.title, s.summary, s.usefulness, ...s.steps, ...(s.highlights ?? [])]),
      ...GUIDE_FAQS.flatMap((f) => [f.q, f.a]),
    ].join("\n");

    expect(corpus).toContain("8 pasangan font");
    expect(corpus).toContain("Live Specimen");
    expect(corpus).toContain("Full-Height Left Sidebar");
    expect(corpus).toContain("Collapsible Icon Rail");
    expect(corpus).toContain("Floating Pill Navbar");
    expect(corpus).toContain("Export outdated");
    expect(corpus).toContain("Preview Details");
    expect(corpus).toContain("Preview Changes");
    expect(corpus).toContain("Combined Markdown");
  });
});
