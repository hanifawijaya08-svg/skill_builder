import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { localStore } from "../lib/db/local";
import { generateHeads } from "../lib/generator";
import { configErrors } from "../lib/schema";
import { makeService } from "../lib/service";
import { designTokensCss, designTokensJson } from "../lib/tokens-export";
import { validatePackage } from "../lib/validator";
import { DEFAULT_AUTH_UI, DEFAULT_COMPONENTS, DEFAULT_LAYOUT, DEFAULT_RESPONSIVE } from "../lib/visual-defaults";

const input = {
  displayName: "Visual Studio Skill",
  slug: "visual-studio-skill",
  description: "Applies tokens and visual rules. Use when building Next.js screens.",
  category: "design-system-tokens",
};

const fresh = () => makeService(localStore());

describe("M2a schema, generator & token exports", () => {
  it("keeps schema/skill-config.schema.json and lib/skill-config.schema.json identical", () => {
    expect(readFileSync("schema/skill-config.schema.json", "utf8")).toBe(readFileSync("lib/skill-config.schema.json", "utf8"));
  });

  it("accepts M2 optional visual sections and rejects invalid values", async () => {
    const s = fresh();
    const d = await s.createProject({ ...input, builderMode: "visual" });
    expect(d.config.project.builderMode).toBe("visual");

    const valid = {
      ...d.config,
      layout: DEFAULT_LAYOUT,
      components: DEFAULT_COMPONENTS,
      responsive: DEFAULT_RESPONSIVE,
      authUi: DEFAULT_AUTH_UI,
    };
    expect(configErrors(valid)).toEqual([]);

    const invalid = { ...valid, layout: { ...DEFAULT_LAYOUT, sidebarWidth: 999 } };
    expect(configErrors(invalid).some((e) => e.path.includes("sidebarWidth"))).toBe(true);
  });

  it("enriches references/components.md only when M2 visual fields exist and passes 18/18", async () => {
    const s = fresh();
    let d = await s.createProject(input);
    const m1Heads = generateHeads(d.config);
    expect(m1Heads["references/components.md"]).not.toContain("## Layout");

    d = await s.updateProject(d.project.id, {
      expectedRevision: d.project.revision,
      layout: DEFAULT_LAYOUT,
      components: DEFAULT_COMPONENTS,
      responsive: DEFAULT_RESPONSIVE,
      authUi: DEFAULT_AUTH_UI,
    });
    d = await s.generate(d.project.id);
    const cmp = d.files.find((f) => f.path === "references/components.md")!.content;
    expect(cmp).toContain("## Layout");
    expect(cmp).toContain("## Component Styling & States");
    expect(cmp).toContain("## Responsive Breakpoints");
    expect(cmp).toContain("## Authentication UI");

    const findings = validatePackage(d.config, Object.fromEntries(d.files.map((f) => [f.path, f.content])));
    expect(findings).toHaveLength(18);
    expect(findings.filter((f) => !f.passed)).toEqual([]);
  });

  it("exports valid JSON and CSS design tokens", async () => {
    const s = fresh();
    const [builtin] = await s.listDna();
    const json = JSON.parse(designTokensJson(builtin.tokens));
    expect(json.name).toBe(builtin.tokens.name);
    expect(json.colors.primary).toBe(builtin.tokens.colors.primary);

    const css = designTokensCss(builtin.tokens);
    expect(css).toContain(":root {");
    expect(css).toContain(`--color-primary: ${builtin.tokens.colors.primary};`);
    expect(css).toContain("--font-sans:");
  });
});

describe("M2a duplicate, archive & version snapshots", () => {
  it("duplicates a project with unique slug and copies files", async () => {
    const s = fresh();
    let d = await s.createProject(input);
    d = await s.generate(d.project.id);

    const copy1 = await s.duplicateProject(d.project.id);
    expect(copy1.project.slug).toBe("visual-studio-skill-copy");
    expect(copy1.project.display_name).toBe("Visual Studio Skill (Copy)");
    expect(copy1.project.revision).toBe(1);
    expect(copy1.project.status).toBe("draft");
    expect(copy1.files).toHaveLength(4);

    const copy2 = await s.duplicateProject(d.project.id);
    expect(copy2.project.slug).toBe("visual-studio-skill-copy-2");
  });

  it("archives and restores a project with optimistic concurrency", async () => {
    const s = fresh();
    const d = await s.createProject(input);
    await expect(s.setArchived(d.project.id, true, 99)).rejects.toMatchObject({ code: "REVISION_CONFLICT" });

    const archived = await s.setArchived(d.project.id, true, d.project.revision);
    expect(archived.project.status).toBe("archived");
    expect(archived.project.revision).toBe(2);

    const restored = await s.setArchived(d.project.id, false, archived.project.revision);
    expect(restored.project.status).toBe("draft");
    expect(restored.project.revision).toBe(3);
  });

  it("creates manual & export snapshots and restores with automatic pre-restore backup", async () => {
    const s = fresh();
    let d = await s.createProject(input);
    d = await s.generate(d.project.id);
    const manual = await s.createSnapshot(d.project.id, "Baseline v1");
    expect(manual.source).toBe("manual");
    expect(manual.label).toBe("Baseline v1");

    d = await s.validate(d.project.id);
    await s.exportPackage(d.project.id, d.project.revision);
    let snaps = await s.listSnapshots(d.project.id);
    expect(snaps.some((x) => x.source === "export")).toBe(true);

    // Modify config and custom file after checkpoint
    d = await s.updateProject(d.project.id, {
      expectedRevision: d.project.revision,
      project: { displayName: "Changed Title" },
    });
    d = await s.saveFile(d.project.id, "SKILL.md", `${d.files[0].content}\nChanged note.\n`, d.project.revision);

    // Restore manual checkpoint
    d = await s.restoreSnapshot(d.project.id, manual.id, d.project.revision);
    expect(d.project.display_name).toBe("Visual Studio Skill");
    expect(d.project.status).toBe("draft");
    expect(d.files.find((f) => f.path === "SKILL.md")!.content).not.toContain("Changed note.");

    snaps = await s.listSnapshots(d.project.id);
    expect(snaps.some((x) => x.source === "pre-restore")).toBe(true);
  });
});
