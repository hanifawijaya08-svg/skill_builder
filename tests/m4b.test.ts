import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diffSkillConfigs } from "../lib/ai/diff";
import { localStore } from "../lib/db/local";
import { configErrors } from "../lib/schema";
import { makeService } from "../lib/service";

const input = {
  displayName: "M4b AI Review Skill",
  slug: "m4b-ai-review-skill",
  description: "Tests diff review, refinement chat, and AI builder mode. Use for UI reviews.",
  category: "design-system-tokens",
};

const fresh = () => makeService(localStore());

describe("M4b Diff Review, Refinement Chat & AI Builder Mode", () => {
  it("keeps schema copies identical and accepts builderMode: ai", async () => {
    expect(readFileSync("schema/skill-config.schema.json", "utf8")).toBe(readFileSync("lib/skill-config.schema.json", "utf8"));
    const s = fresh();
    const d = await s.createProject({ ...input, builderMode: "ai" });
    expect(d.config.project.builderMode).toBe("ai");
    expect(configErrors(d.config)).toEqual([]);
  });

  it("computes exact changed leaf diffs and omits unchanged fields", async () => {
    const s = fresh();
    const d = await s.createProject(input);
    expect(diffSkillConfigs(d.config, d.config)).toEqual([]);

    const modified = structuredClone(d.config);
    modified.designDna.colors.primary = "#166534";
    modified.designDna.density = "compact";

    const diffs = diffSkillConfigs(d.config, modified);
    expect(diffs).toEqual([
      { path: "designDna.colors.primary", before: "#1D4ED8", after: "#166534" },
      { path: "designDna.density", before: "balanced", after: "compact" },
    ]);
  });

  it("refines a skill, saves a pre-restore backup on apply, and preserves custom instructions", async () => {
    const s = fresh();
    let d = await s.createProject(input);
    d = await s.generate(d.project.id);
    d = await s.saveFile(d.project.id, "SKILL.md", `${d.files[0].content}\nKeep custom M4b note.\n`, d.project.revision);

    const refined = await s.generateAiProposal(d.project.id, {
      prompt: "Warm editorial blog with comfortable spacing",
      mode: "refine",
      variantCount: 1,
    });
    expect(refined.mode).toBe("refine");
    expect(refined.status).toBe("pending");

    const applied = await s.applyAiProposal(d.project.id, refined.id, 0, d.project.revision);
    expect(applied.config.designDna.typography.fontFamily).toBe("Newsreader");
    expect(applied.files.find((f) => f.path === "SKILL.md")!.content).toContain("Keep custom M4b note.");

    const snaps = await s.listSnapshots(d.project.id);
    expect(snaps.some((x) => x.source === "pre-restore")).toBe(true);
  });
});
