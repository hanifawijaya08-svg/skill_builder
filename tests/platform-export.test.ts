import { describe, expect, it } from "vitest";
import { END_MARK, START_MARK } from "../lib/constants";
import { localStore } from "../lib/db/local";
import { DEFAULT_TAIL, generateHeads } from "../lib/generator";
import { buildCombinedMarkdown, EXPORT_PLATFORMS } from "../lib/platform-export";
import { BUILTIN_DNA } from "../lib/presets";
import { defaultRules } from "../lib/rules";
import { makeService } from "../lib/service";
import { defaultTestingConfig, defaultTestingRules } from "../lib/testing";
import type { SkillConfig } from "../lib/types";

function toFileRows(heads: Record<string, string>, customNote = "Custom user note kept intact.") {
  return Object.entries(heads).map(([path, head]) => ({
    path,
    content: `${head}${DEFAULT_TAIL}\n${customNote}\n`,
  }));
}

describe("Multi-platform Export & Combined Markdown", () => {
  const frontendCfg: SkillConfig = {
    schemaVersion: "1",
    project: {
      displayName: "Form Sign Up Design",
      slug: "form-sign-up-design",
      description: "Defines accessible registration forms. Use when building signup screens.",
      category: "authentication-ui",
      tags: ["auth", "form"],
      version: "1.0.0",
      targetAgent: "antigravity",
      builderMode: "visual",
      startMode: "preset",
    },
    designDna: structuredClone(BUILTIN_DNA[0].tokens),
    rules: defaultRules(),
  };

  it("generates clean Combined Markdown for all 5 platforms without markers and keeps custom instructions", () => {
    const rows = toFileRows(generateHeads(frontendCfg));
    for (const p of EXPORT_PLATFORMS) {
      const out = buildCombinedMarkdown(frontendCfg, rows, p.id);
      expect(out.filename.endsWith(".md")).toBe(true);
      expect(out.content).toContain(p.label);
      expect(out.content).toContain("Standard:** Agent Skills");
      expect(out.content).not.toContain(START_MARK);
      expect(out.content).not.toContain(END_MARK);
      expect(out.content).not.toMatch(/^---\r?\nname:/);
      expect(out.content).toContain("## Custom instructions");
      expect(out.content).toContain("Custom user note kept intact.");
      expect(out.content).toContain("references/design-system.md");
      expect(out.content).toContain("references/components.md");
      expect(out.content).toContain("references/accessibility.md");
    }
    expect(buildCombinedMarkdown(frontendCfg, rows, "chatgpt").filename).toBe("form-sign-up-design-chatgpt.md");
    expect(buildCombinedMarkdown(frontendCfg, rows, "claude").filename).toBe("CLAUDE-form-sign-up-design.md");
    expect(buildCombinedMarkdown(frontendCfg, rows, "codex").filename).toBe("AGENTS-form-sign-up-design.md");
    expect(buildCombinedMarkdown(frontendCfg, rows, "copilot").filename).toBe("form-sign-up-design-copilot-instructions.md");
  });

  it("supports Testing skills in Combined Markdown export", () => {
    const testingCfg: SkillConfig = {
      ...frontendCfg,
      project: { ...frontendCfg.project, displayName: "QA Skill", slug: "qa-skill", builderType: "testing", category: "fullstack-qa" },
      rules: defaultTestingRules(),
      testing: defaultTestingConfig("fullstack-web"),
    };
    const rows = toFileRows(generateHeads(testingCfg), "Keep fixtures ephemeral.");
    const out = buildCombinedMarkdown(testingCfg, rows, "chatgpt");
    expect(out.content).toContain("references/test-strategy.md");
    expect(out.content).toContain("references/test-patterns.md");
    expect(out.content).toContain("references/security-and-ci.md");
    expect(out.content).toContain("Keep fixtures ephemeral.");
  });

  it("tracks last_exported_revision and marks export_outdated after edits", async () => {
    const s = makeService(localStore());
    const created = await s.createProject({
      displayName: "Outdated Check",
      slug: "outdated-check",
      description: "Verifies export outdated detection. Use in tests.",
      category: "components",
    });
    let list = await s.listProjects();
    let item = list.find((p) => p.id === created.project.id)!;
    expect(item.last_exported_revision).toBeNull();
    expect(item.export_outdated).toBe(false);

    await s.generate(created.project.id);
    const val = await s.validate(created.project.id);
    await s.exportPackage(created.project.id, val.project.revision);

    list = await s.listProjects();
    item = list.find((p) => p.id === created.project.id)!;
    expect(item.last_exported_revision).toBe(val.project.revision);
    expect(item.export_outdated).toBe(false);

    await s.updateProject(created.project.id, {
      expectedRevision: val.project.revision,
      project: { version: "1.1.0" },
    });

    list = await s.listProjects();
    item = list.find((p) => p.id === created.project.id)!;
    expect(item.last_exported_revision).toBe(val.project.revision);
    expect(item.export_outdated).toBe(true);
  });
});
