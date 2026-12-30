import { describe, expect, it } from "vitest";
import { localStore } from "../lib/db/local";
import { makeService } from "../lib/service";
import { DEFAULT_COMPONENTS, DEFAULT_LAYOUT, DEFAULT_RESPONSIVE } from "../lib/visual-defaults";

const input = {
  displayName: "M2b Designer Skill",
  slug: "m2b-designer-skill",
  description: "Configures layout, components and responsive rules. Use for frontend builds.",
  category: "layout-navigation",
};

const fresh = () => makeService(localStore());

describe("M2b interactive designers (UI-14, UI-15, UI-16)", () => {
  it("persists layout, components, and responsive settings, generates enriched components.md, and passes 18/18 validation", async () => {
    const s = fresh();
    let d = await s.createProject({ ...input, builderMode: "visual" });
    d = await s.generate(d.project.id);
    expect(d.stale).toBe(false);

    const layout = { ...DEFAULT_LAYOUT, template: "top-nav" as const, gridColumns: 8 as const, headerHeight: 72, stickyHeader: false, mobileNav: "bottom-bar" as const };
    const components = {
      ...DEFAULT_COMPONENTS,
      buttonVariant: "outline" as const,
      buttonSize: "lg" as const,
      inputStyle: "underlined" as const,
      cardStyle: "elevated" as const,
      states: { hover: "lift" as const, focusRingPx: 3, disabledOpacity: 0.4, loadingIndicator: "skeleton" as const },
    };
    const responsive = {
      ...DEFAULT_RESPONSIVE,
      breakpoints: { mobileMax: 600, tabletMax: 1020, desktopMin: 1200 },
      mobileLayout: "compact-grid" as const,
      tabletLayout: "two-column" as const,
      desktopLayout: "top-nav-grid" as const,
      typeScale: "compact" as const,
      spacingScale: "fixed" as const,
      hideSecondaryOnMobile: true,
    };

    d = await s.updateProject(d.project.id, { expectedRevision: d.project.revision, layout, components, responsive });
    expect(d.config.layout).toEqual(layout);
    expect(d.config.components).toEqual(components);
    expect(d.config.responsive).toEqual(responsive);
    expect(d.stale).toBe(true);

    d = await s.generate(d.project.id);
    const cmp = d.files.find((f) => f.path === "references/components.md")!.content;
    expect(cmp).toContain("- Template: top-nav");
    expect(cmp).toContain("- Grid columns: 8");
    expect(cmp).toContain("- Mobile navigation: bottom-bar");
    expect(cmp).toContain("- Button: outline variant, lg size");
    expect(cmp).toContain("- Input style: underlined");
    expect(cmp).toContain("- Card style: elevated");
    expect(cmp).toContain("- Loading indicator: skeleton");
    expect(cmp).toContain("- Mobile: up to 600px (compact-grid)");
    expect(cmp).toContain("- Hide secondary content on mobile: yes");

    d = await s.validate(d.project.id);
    expect(d.report!.errors).toBe(0);
    expect(d.report!.warnings).toBe(0);
    expect(d.report!.findings).toHaveLength(18);
  });

  it("rejects out-of-range M2b values with 400 VALIDATION_FAILED and field path", async () => {
    const s = fresh();
    const d = await s.createProject(input);

    await expect(
      s.updateProject(d.project.id, {
        expectedRevision: d.project.revision,
        layout: { ...DEFAULT_LAYOUT, sidebarWidth: 100 },
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      fields: expect.arrayContaining([expect.objectContaining({ path: expect.stringContaining("sidebarWidth") })]),
    });

    await expect(
      s.updateProject(d.project.id, {
        expectedRevision: d.project.revision,
        components: { ...DEFAULT_COMPONENTS, states: { ...DEFAULT_COMPONENTS.states, focusRingPx: 8 } },
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      fields: expect.arrayContaining([expect.objectContaining({ path: expect.stringContaining("focusRingPx") })]),
    });

    await expect(
      s.updateProject(d.project.id, {
        expectedRevision: d.project.revision,
        responsive: { ...DEFAULT_RESPONSIVE, breakpoints: { ...DEFAULT_RESPONSIVE.breakpoints, mobileMax: 900 } },
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      fields: expect.arrayContaining([expect.objectContaining({ path: expect.stringContaining("mobileMax") })]),
    });
  });
});
