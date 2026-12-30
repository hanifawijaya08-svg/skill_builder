import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { localStore } from "../lib/db/local";
import { MAX_IMPORT_ZIP_BYTES } from "../lib/importer";
import { configErrors } from "../lib/schema";
import { makeService } from "../lib/service";
import { SKILL_TEMPLATES } from "../lib/templates";

const fresh = () => makeService(localStore());

const makeZipB64 = (entries: Record<string, string>) =>
  Buffer.from(zipSync(Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, strToU8(v)])))).toString("base64");

describe("M3b Template Library (UI-20)", () => {
  it("validates every curated template with 0 errors and 0 warnings", async () => {
    expect(SKILL_TEMPLATES.length).toBeGreaterThanOrEqual(4);
    for (const tpl of SKILL_TEMPLATES) {
      expect(configErrors(tpl.config)).toEqual([]);
      const s = fresh();
      const created = await s.createFromTemplate(tpl.id);
      const validated = await s.validate(created.project.id);
      expect(validated.report!.errors).toBe(0);
      expect(validated.report!.warnings).toBe(0);
    }
  });

  it("auto-deduplicates slug when creating twice from the same template", async () => {
    const s = fresh();
    const first = await s.createFromTemplate(SKILL_TEMPLATES[0].id);
    const second = await s.createFromTemplate(SKILL_TEMPLATES[0].id);
    expect(second.project.slug).toBe(`${first.project.slug}-2`);
    expect(first.files).toHaveLength(4);
  });

  it("rejects unknown template id with 404", async () => {
    const s = fresh();
    await expect(s.createFromTemplate("tpl-does-not-exist")).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });
  });
});

describe("M3b Safe Skill Importer (UI-21)", () => {
  it("imports external SKILL.md and preserves custom instructions", async () => {
    const s = fresh();
    const md = `---
name: legacy-ui-helper
description: Standardizes spacing and focus states. Use when updating forms.
metadata:
  version: "1.2.0"
---

Always check keyboard tab order on modals.
`;
    const res = await s.importSkill({ mode: "markdown", content: md });
    expect(res.detail.project.slug).toBe("legacy-ui-helper");
    expect(res.detail.project.version).toBe("1.2.0");
    expect(res.detail.files.find((f) => f.path === "SKILL.md")!.content).toContain("Always check keyboard tab order on modals.");

    const validated = await s.validate(res.detail.project.id);
    expect(validated.report!.errors).toBe(0);
  });

  it("imports flat and nested-folder ZIP packages safely", async () => {
    const s = fresh();
    const skillMd = `---
name: zip-skill
description: Imported from ZIP. Use for UI audits.
---

<!-- generated:start -->
Old body
<!-- generated:end -->

## Custom instructions

Keep ZIP custom note.
`;
    const refMd = `<!-- generated:start -->
Old ref
<!-- generated:end -->

## Custom instructions

Keep ref note.
`;
    const flatZip = makeZipB64({ "SKILL.md": skillMd, "references/components.md": refMd });
    const flat = await s.importSkill({ mode: "zip", zipBase64: flatZip });
    expect(flat.importedFiles.sort()).toEqual(["SKILL.md", "references/components.md"]);
    expect(flat.detail.files.find((f) => f.path === "SKILL.md")!.content).toContain("Keep ZIP custom note.");
    expect(flat.detail.files.find((f) => f.path === "references/components.md")!.content).toContain("Keep ref note.");

    const nestedZip = makeZipB64({ "my-folder/SKILL.md": skillMd, "my-folder/references/accessibility.md": refMd });
    const nested = await s.importSkill({ mode: "zip", zipBase64: nestedZip });
    expect(nested.detail.project.slug).toBe("zip-skill-2");
    expect(nested.detail.files.find((f) => f.path === "references/accessibility.md")!.content).toContain("Keep ref note.");
  });

  it("rejects traversal, unexpected files, missing SKILL.md, corrupt zip, oversized zip, and bad frontmatter", async () => {
    const s = fresh();
    const goodMd = "---\nname: ok\ndescription: Valid desc.\n---\nNote.";

    await expect(s.importSkill({ mode: "zip", zipBase64: makeZipB64({ "../evil.md": goodMd }) })).rejects.toMatchObject({ code: "UNSAFE_PATH" });
    await expect(s.importSkill({ mode: "zip", zipBase64: makeZipB64({ "refs\\evil.md": goodMd }) })).rejects.toMatchObject({ code: "UNSAFE_PATH" });
    await expect(s.importSkill({ mode: "zip", zipBase64: makeZipB64({ "SKILL.md": goodMd, "scripts/hack.sh": "rm -rf /" }) })).rejects.toMatchObject({ code: "UNSAFE_PATH" });
    await expect(s.importSkill({ mode: "zip", zipBase64: makeZipB64({ "references/components.md": "hi" }) })).rejects.toMatchObject({ code: "BAD_IMPORT" });
    await expect(s.importSkill({ mode: "zip", zipBase64: Buffer.from("not-a-zip").toString("base64") })).rejects.toMatchObject({ code: "BAD_IMPORT" });
    await expect(s.importSkill({ mode: "zip", zipBase64: Buffer.alloc(MAX_IMPORT_ZIP_BYTES + 1).toString("base64") })).rejects.toMatchObject({ code: "TOO_LARGE" });
    await expect(s.importSkill({ mode: "markdown", content: "No frontmatter here" })).rejects.toMatchObject({ code: "BAD_IMPORT" });
  });
});
