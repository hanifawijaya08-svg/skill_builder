import { unzipSync, strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { localStore } from "../lib/db/local";
import { PACKAGE_PATHS } from "../lib/constants";
import { generateHeads } from "../lib/generator";
import { makeService } from "../lib/service";
import { readFrontmatter, validatePackage } from "../lib/validator";

const input = { displayName: "Modern Frontend Designer", slug: "modern-frontend-designer", description: "Builds interfaces: layouts, tokens. Use when building Next.js screens.", category: "design-system-tokens" };
const fresh = () => makeService(localStore());
const failed = (d: { report: { findings: { passed: boolean; ruleId: string }[] } | null }) => d.report!.findings.filter((f) => !f.passed).map((f) => f.ruleId);

describe("skill lifecycle", () => {
  it("creates, generates four files, validates clean and exports a reproducible ZIP", async () => {
    const s = fresh();
    let d = await s.createProject(input);
    d = await s.generate(d.project.id);
    expect(d.files.map((f) => f.path)).toEqual([...PACKAGE_PATHS]);
    expect(readFrontmatter(d.files[0].content)).toEqual({ name: input.slug, description: input.description, metadata: { version: "1.0.0" } });
    d = await s.validate(d.project.id);
    expect(failed(d)).toEqual([]);
    expect(d.report!.findings).toHaveLength(18);
    const snap = await s.exportPackage(d.project.id, d.project.revision);
    const { zip } = await s.download(snap.id);
    const out = unzipSync(zip);
    expect(Object.keys(out).sort()).toEqual([...PACKAGE_PATHS].sort());
    expect(strFromU8(out["SKILL.md"])).toBe(d.files[0].content);
    expect((await s.exportPackage(d.project.id, d.project.revision)).zip_sha256).toBe(snap.zip_sha256);
  });

  it("keeps custom instructions and asks before replacing edited generated text", async () => {
    const s = fresh();
    let d = await s.generate((await s.createProject(input)).project.id);
    const id = d.project.id;
    d = await s.saveFile(id, "SKILL.md", d.files[0].content + "\nAlways use pnpm.\n", d.project.revision);
    d = await s.updateProject(id, { expectedRevision: d.project.revision, project: { description: "Changed. Use for reviews." } });
    expect(d.stale).toBe(true);
    d = await s.generate(id);
    expect(d.files[0].content).toContain("Always use pnpm.");
    expect(d.files[0].content).toContain("Changed. Use for reviews.");
    expect(d.stale).toBe(false);
    d = await s.saveFile(id, "SKILL.md", d.files[0].content.replace("## Workflow", "## My workflow"), d.project.revision);
    await expect(s.generate(id)).rejects.toMatchObject({ status: 409, code: "MANUAL_EDITS" });
    d = await s.generate(id, { overwrite: true });
    expect(d.files[0].content).toContain("## Workflow");
    expect(d.files[0].content).toContain("Always use pnpm.");
  });

  it("blocks export on errors, stale files and unvalidated revisions", async () => {
    const s = fresh();
    let d = await s.generate((await s.createProject(input)).project.id);
    const id = d.project.id;
    await expect(s.exportPackage(id, d.project.revision)).rejects.toMatchObject({ code: "NOT_VALIDATED" });
    d = await s.saveFile(id, "SKILL.md", d.files[0].content.replace(/^description: .*$/m, 'description: ""') + "\n[gone](references/nope.md)\n", d.project.revision);
    d = await s.validate(id);
    expect(failed(d)).toEqual(expect.arrayContaining(["VAL-003", "REF-001"]));
    await expect(s.exportPackage(id, d.project.revision)).rejects.toMatchObject({ code: "HAS_ERRORS" });
    d = await s.updateProject(id, { expectedRevision: d.project.revision, project: { version: "1.1.0" } });
    await expect(s.exportPackage(id, d.project.revision)).rejects.toMatchObject({ code: "NOT_VALIDATED" });
    d = await s.validate(id);
    await expect(s.exportPackage(id, d.project.revision)).rejects.toMatchObject({ code: "STALE_FILES" });
  });

  it("rejects bad input, duplicate slugs, stale revisions and unsafe paths", async () => {
    const s = fresh();
    const d = await s.createProject(input);
    await expect(s.createProject(input)).rejects.toMatchObject({ code: "SLUG_TAKEN" });
    await expect(s.createProject({ ...input, slug: "Bad Slug" })).rejects.toMatchObject({ status: 400 });
    await expect(s.createProject({ ...input, slug: "x", description: "   " })).rejects.toMatchObject({ status: 400 });
    await expect(s.updateProject(d.project.id, { expectedRevision: 99, project: { version: "2.0.0" } })).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
    await expect(s.saveFile(d.project.id, "../etc/passwd", "x", 1)).rejects.toMatchObject({ code: "BAD_PATH" });
  });

  it("versions custom Design DNA, snapshots it into a skill and flags low contrast as a warning only", async () => {
    const s = fresh();
    const [builtin] = await s.listDna();
    await expect(s.saveDna(builtin.tokens, builtin.id)).rejects.toMatchObject({ code: "BUILTIN" });
    const low = { ...structuredClone(builtin.tokens), name: "Low", colors: { ...builtin.tokens.colors, text: "#CCCCCC" } };
    const own = await s.saveDna(low);
    let d = await s.createProject({ ...input, dnaId: own.id });
    await s.saveDna({ ...low, name: "Low v2" }, own.id);
    d = await s.generate(d.project.id);
    expect(d.config.designDna).toMatchObject({ name: "Low", sourceDnaVersion: 1 });
    d = await s.validate(d.project.id);
    expect(failed(d)).toEqual(["DNA-002"]);
    expect(d.report!.errors).toBe(0);
  });

  it("escapes YAML so a hostile description stays one string", () => {
    const s = fresh();
    return s.createProject({ ...input, description: 'a: b\n---\nname: evil "quoted"' }).then((d) => {
      const head = generateHeads(d.config)["SKILL.md"];
      expect(readFrontmatter(head)).toMatchObject({ name: input.slug, description: 'a: b\n---\nname: evil "quoted"' });
      expect(validatePackage(d.config, { "SKILL.md": head }).find((f) => f.ruleId === "PKG-002")!.passed).toBe(true);
    });
  });
});
