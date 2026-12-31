import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { END_MARK, START_MARK, TESTING_PACKAGE_PATHS } from "../lib/constants";
import { localStore } from "../lib/db/local";
import { buildZip, sha256 } from "../lib/exporter";
import { DEFAULT_TAIL, generateHeads } from "../lib/generator";
import { BUILTIN_DNA } from "../lib/presets";
import { configErrors } from "../lib/schema";
import { makeService } from "../lib/service";
import { defaultTestingConfig, defaultTestingRules } from "../lib/testing";
import type { FileMap, SkillConfig } from "../lib/types";
import { countFailed, validatePackage } from "../lib/validator";

function makeTestingConfig(): SkillConfig {
  return {
    schemaVersion: "1",
    project: {
      displayName: "Next.js QA Guardian",
      slug: "nextjs-qa-guardian",
      description: "Guides reliable Vitest, Playwright, and Supabase RLS testing. Use when adding or auditing automated tests.",
      category: "fullstack-qa",
      tags: ["testing", "qa"],
      version: "1.0.0",
      targetAgent: "antigravity",
      builderType: "testing",
      builderMode: "visual",
      startMode: "preset",
    },
    designDna: structuredClone(BUILTIN_DNA[0].tokens),
    rules: defaultTestingRules(),
    testing: defaultTestingConfig("fullstack-web"),
  };
}

function asFullFiles(heads: FileMap): FileMap {
  return Object.fromEntries(Object.entries(heads).map(([k, v]) => [k, `${v}${DEFAULT_TAIL}`]));
}

describe("Testing Skill Builder (Phase 2)", () => {
  it("validates testing strategy config and rejects pyramid sum != 100", () => {
    const valid = makeTestingConfig();
    expect(configErrors(valid)).toEqual([]);

    const badSum = makeTestingConfig();
    badSum.testing!.pyramid = { unitPct: 50, integrationPct: 30, e2ePct: 10 };
    const errs = configErrors(badSum);
    expect(errs.some((e) => e.path === "testing.pyramid" && e.message.includes("90%"))).toBe(true);

    const badFramework = {
      ...valid,
      testing: { ...valid.testing!, unitFramework: "unknown-runner" as never },
    };
    expect(configErrors(badFramework).length).toBeGreaterThan(0);
  });

  it("generates all 4 Testing files with markers and blueprint snippet", () => {
    const cfg = makeTestingConfig();
    const heads = generateHeads(cfg);
    expect(Object.keys(heads).sort()).toEqual([...TESTING_PACKAGE_PATHS].sort());
    expect(heads["SKILL.md"]).toContain("references/test-strategy.md");
    expect(heads["SKILL.md"]).toContain("references/test-patterns.md");
    expect(heads["SKILL.md"]).toContain("references/security-and-ci.md");
    expect(heads["references/test-strategy.md"]).toContain("Unit | 60%");
    expect(heads["references/test-patterns.md"]).toContain("cleanupTestRecords");
    expect(heads["references/security-and-ci.md"]).toContain("Auth & RLS isolation");
    for (const content of Object.values(heads)) {
      expect(content).toContain(START_MARK);
      expect(content).toContain(END_MARK);
    }
  });

  it("passes all validator checks by default and flags TST-001..TST-004 when violated", () => {
    const cfg = makeTestingConfig();
    const findings = validatePackage(cfg, asFullFiles(generateHeads(cfg)));
    expect(countFailed(findings, "error")).toBe(0);
    expect(countFailed(findings, "warning")).toBe(0);
    for (const id of ["TST-001", "TST-002", "TST-003", "TST-004"]) {
      expect(findings.find((f) => f.ruleId === id)?.passed).toBe(true);
    }

    const noStrategy = makeTestingConfig();
    delete noStrategy.testing;
    const f1 = validatePackage(noStrategy, asFullFiles(generateHeads(noStrategy)));
    expect(f1.find((f) => f.ruleId === "TST-001")?.passed).toBe(false);

    const weakPatterns = makeTestingConfig();
    weakPatterns.testing!.requireRealRun = false;
    weakPatterns.testing!.securityChecks = [];
    weakPatterns.rules.components = ["Write short assertions."];
    weakPatterns.rules.accessibility.rules = ["Keep logs clean."];
    const files = asFullFiles(generateHeads(weakPatterns));
    files["references/test-patterns.md"] = `${START_MARK}\nWrite short assertions.\n${END_MARK}`;
    files["references/test-strategy.md"] = `${START_MARK}\nSimple strategy.\n${END_MARK}`;
    files["references/security-and-ci.md"] = `${START_MARK}\nGeneral notes only.\n${END_MARK}`;
    const f2 = validatePackage(weakPatterns, files);
    expect(f2.find((f) => f.ruleId === "TST-002")?.passed).toBe(false);
    expect(f2.find((f) => f.ruleId === "TST-003")?.passed).toBe(false);
    expect(f2.find((f) => f.ruleId === "TST-004")?.passed).toBe(false);
  });

  it("runs full create -> update -> generate -> validate -> export -> duplicate -> import ZIP lifecycle", async () => {
    const s = makeService(localStore());
    const created = await s.createProject({
      displayName: "API QA Skill",
      slug: "api-qa-skill",
      description: "Verifies REST API contracts and RLS rules. Use for backend QA.",
      category: "api-database-testing",
      builderType: "testing",
      builderMode: "visual",
      testingProfile: "api-backend",
    });
    expect(created.config.project.builderType).toBe("testing");
    expect(created.config.testing?.unitFramework).toBe("pytest");

    const patched = await s.updateProject(created.project.id, {
      expectedRevision: created.project.revision,
      testing: { ...created.config.testing!, coverageTarget: 92 },
    });
    expect(patched.config.testing?.coverageTarget).toBe(92);

    const gen = await s.generate(created.project.id);
    expect(gen.files.map((f) => f.path).sort()).toEqual([...TESTING_PACKAGE_PATHS].sort());

    const withNote = `${gen.files.find((f) => f.path === "SKILL.md")!.content}\nKeep test fixtures tiny.\n`;
    await s.saveFile(created.project.id, "SKILL.md", withNote, gen.project.revision);

    const val = await s.validate(created.project.id);
    expect(val.report?.errors).toBe(0);
    expect(val.project.status).toBe("validated");

    const snap = await s.exportPackage(created.project.id, val.project.revision);
    const fileMap = Object.fromEntries((await s.detail(created.project.id)).files.map((f) => [f.path, f.content]));
    const zip = buildZip(fileMap);
    expect(sha256(zip)).toBe(snap.zip_sha256);
    const unzipped = unzipSync(zip);
    expect(Object.keys(unzipped).sort()).toEqual([...TESTING_PACKAGE_PATHS].sort());
    expect(strFromU8(unzipped["SKILL.md"])).toContain("Keep test fixtures tiny.");

    const dup = await s.duplicateProject(created.project.id);
    expect(dup.config.project.builderType).toBe("testing");
    expect(dup.files.length).toBe(4);

    const fromTpl = await s.createFromTemplate("tpl-fullstack-nextjs-qa", { slug: "tpl-qa-test" });
    expect(fromTpl.config.project.builderType).toBe("testing");
    expect(fromTpl.files.map((f) => f.path)).toContain("references/test-strategy.md");

    const imported = await s.importSkill({
      mode: "zip",
      zipBase64: Buffer.from(zip).toString("base64"),
      slug: "imported-testing-skill",
      category: "fullstack-qa",
    });
    expect(imported.detail.config.project.builderType).toBe("testing");
    expect(imported.detail.files.find((f) => f.path === "SKILL.md")!.content).toContain("Keep test fixtures tiny.");
  });
});
