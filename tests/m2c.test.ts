import { describe, expect, it } from "vitest";
import { localStore } from "../lib/db/local";
import { makeService } from "../lib/service";
import { DEFAULT_AUTH_UI } from "../lib/visual-defaults";

const input = {
  displayName: "M2c Auth UI Skill",
  slug: "m2c-auth-ui-skill",
  description: "Defines login and authentication UI guidelines. Use when building auth screens.",
  category: "authentication-ui",
};

const fresh = () => makeService(localStore());

describe("M2c Auth UI Designer (UI-13, FSB-03)", () => {
  it("persists authUi settings, marks files stale, generates enriched components.md, and passes 18/18", async () => {
    const s = fresh();
    let d = await s.createProject({ ...input, builderMode: "visual" });
    d = await s.generate(d.project.id);
    expect(d.stale).toBe(false);

    const authUi = {
      ...DEFAULT_AUTH_UI,
      template: "split-screen" as const,
      formPosition: "right" as const,
      cardWidth: 460,
      background: "split-brand" as const,
      inputStyle: "filled" as const,
      buttonStyle: "auto" as const,
      showPasswordToggle: false,
      validationStyle: "summary" as const,
      loadingStyle: "disabled-label" as const,
    };

    d = await s.updateProject(d.project.id, { expectedRevision: d.project.revision, authUi });
    expect(d.config.authUi).toEqual(authUi);
    expect(d.stale).toBe(true);

    d = await s.generate(d.project.id);
    const cmp = d.files.find((f) => f.path === "references/components.md")!.content;
    expect(cmp).toContain("## Authentication UI");
    expect(cmp).toContain("- Template: split-screen (UI only, not backend auth logic)");
    expect(cmp).toContain("- Form position: right");
    expect(cmp).toContain("- Card width: 460px");
    expect(cmp).toContain("- Background style: split-brand");
    expect(cmp).toContain("- Input style: filled");
    expect(cmp).toContain("- Button style: auto");
    expect(cmp).toContain("- Password visibility toggle: hidden");
    expect(cmp).toContain("- Validation feedback: summary");
    expect(cmp).toContain("- Loading feedback: disabled-label");

    d = await s.validate(d.project.id);
    expect(d.report!.errors).toBe(0);
    expect(d.report!.warnings).toBe(0);
    expect(d.report!.findings).toHaveLength(18);
  });

  it("rejects invalid authUi values with 400 VALIDATION_FAILED", async () => {
    const s = fresh();
    const d = await s.createProject(input);

    await expect(
      s.updateProject(d.project.id, {
        expectedRevision: d.project.revision,
        authUi: { ...DEFAULT_AUTH_UI, cardWidth: 200 },
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      fields: expect.arrayContaining([expect.objectContaining({ path: expect.stringContaining("cardWidth") })]),
    });

    await expect(
      s.updateProject(d.project.id, {
        expectedRevision: d.project.revision,
        authUi: { ...DEFAULT_AUTH_UI, template: "magic-portal" as never },
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
    });
  });
});
