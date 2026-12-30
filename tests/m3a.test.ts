import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { localStore } from "../lib/db/local";
import { generateHeads } from "../lib/generator";
import { makeService } from "../lib/service";
import { validatePackage } from "../lib/validator";
import { DEFAULT_EMBEDS, MOTION_PRESETS } from "../lib/visual-defaults";

const input = {
  displayName: "M3a Motion Embed Skill",
  slug: "m3a-motion-embed-skill",
  description: "Defines motion and safe embed guidelines. Use when adding transitions or embeds.",
  category: "components",
};

const fresh = () => makeService(localStore());

describe("M3a Motion & Embedded Content (UI-18, UI-19)", () => {
  it("keeps schema/skill-config.schema.json and lib/skill-config.schema.json identical", () => {
    expect(readFileSync("schema/skill-config.schema.json", "utf8")).toBe(readFileSync("lib/skill-config.schema.json", "utf8"));
  });

  it("keeps M1/M2 packages unchanged (18 findings) when motion and embeds are omitted", async () => {
    const s = fresh();
    let d = await s.createProject(input);
    const heads = generateHeads(d.config);
    expect(heads["references/components.md"]).not.toContain("## Motion & Animation");
    expect(heads["references/components.md"]).not.toContain("## Embedded Content & Sandbox Policy");
    d = await s.generate(d.project.id);
    d = await s.validate(d.project.id);
    expect(d.report!.findings).toHaveLength(18);
    expect(d.report!.errors).toBe(0);
    expect(d.report!.warnings).toBe(0);
  });

  it("persists motion and embeds, enriches components.md, and passes 20/20 validation", async () => {
    const s = fresh();
    let d = await s.createProject({ ...input, builderMode: "visual" });
    d = await s.generate(d.project.id);

    const motion = { ...structuredClone(MOTION_PRESETS.snappy), pageTransition: "slide-up" as const };
    const embeds = {
      ...structuredClone(DEFAULT_EMBEDS),
      contentType: "dashboard" as const,
      allowedOrigins: ["https://charts.example.com"],
      fallbackText: "Open analytics report directly.",
    };

    d = await s.updateProject(d.project.id, { expectedRevision: d.project.revision, motion, embeds });
    expect(d.config.motion).toEqual(motion);
    expect(d.config.embeds).toEqual(embeds);
    expect(d.stale).toBe(true);

    d = await s.generate(d.project.id);
    const cmp = d.files.find((f) => f.path === "references/components.md")!.content;
    expect(cmp).toContain("## Motion & Animation");
    expect(cmp).toContain("- Preset: snappy");
    expect(cmp).toContain("- Page transition: slide-up");
    expect(cmp).toContain("prefers-reduced-motion");
    expect(cmp).toContain("## Embedded Content & Sandbox Policy");
    expect(cmp).toContain("- Content type: dashboard");
    expect(cmp).toContain("https://charts.example.com");
    expect(cmp).toContain("Open analytics report directly.");

    d = await s.validate(d.project.id);
    expect(d.report!.findings).toHaveLength(20);
    expect(d.report!.errors).toBe(0);
    expect(d.report!.warnings).toBe(0);
  });

  it("rejects unsafe sandbox combinations and non-HTTPS/wildcard origins", async () => {
    const s = fresh();
    const d = await s.createProject(input);

    await expect(
      s.updateProject(d.project.id, {
        expectedRevision: d.project.revision,
        embeds: { ...DEFAULT_EMBEDS, sandbox: ["allow-scripts", "allow-same-origin"] },
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      fields: expect.arrayContaining([expect.objectContaining({ path: "embeds.sandbox" })]),
    });

    for (const badOrigin of ["http://example.com", "https://*", "javascript:alert(1)", "data:text/html,hi"]) {
      await expect(
        s.updateProject(d.project.id, {
          expectedRevision: d.project.revision,
          embeds: { ...DEFAULT_EMBEDS, allowedOrigins: [badOrigin] },
        }),
      ).rejects.toMatchObject({ status: 400, code: "VALIDATION_FAILED" });
    }

    // Validator also blocks unsafe embed config directly
    const findings = validatePackage(
      { ...d.config, embeds: { ...DEFAULT_EMBEDS, sandbox: ["allow-scripts", "allow-same-origin"] } },
      generateHeads(d.config),
    );
    expect(findings.find((f) => f.ruleId === "EMB-001")).toMatchObject({ passed: false, severity: "error" });
  });
});
