import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { localStore } from "../lib/db/local";
import { makeService } from "../lib/service";

it.runIf(process.env.SAMPLE_OUT)("writes a sample package for a runtime smoke test", async () => {
  const s = makeService(localStore());
  let d = await s.createProject({
    displayName: "Modern Frontend Designer",
    slug: "modern-frontend-designer",
    description: "Applies Modern Enterprise Studio design tokens, component states and WCAG 2.2 AA rules. Use when building or reviewing Next.js or Tailwind user interfaces.",
    category: "design-system-tokens",
  });
  d = await s.generate(d.project.id);
  const skill = d.files[0].content.replace(
    "Add project-specific instructions here. Regeneration keeps this section.",
    'Start your first reply with the line "Using modern-frontend-designer." so the user can see this skill was loaded.',
  );
  d = await s.saveFile(d.project.id, "SKILL.md", skill, d.project.revision);
  d = await s.validate(d.project.id);
  expect(d.report).toMatchObject({ errors: 0, warnings: 0 });
  const snap = await s.exportPackage(d.project.id, d.project.revision);
  mkdirSync(process.env.SAMPLE_OUT!, { recursive: true });
  writeFileSync(`${process.env.SAMPLE_OUT}/modern-frontend-designer.zip`, (await s.download(snap.id)).zip);
});
