import { parse } from "yaml";
import { END_MARK, packagePathsFor, SKILL_PATH, START_MARK } from "./constants";
import { textPairs } from "./contrast";
import { configErrors, HTTPS_ORIGIN_RE } from "./schema";
import { isTestingConfig } from "./testing";
import type { FileMap, Finding, SkillConfig } from "./types";

type Problem = { message: string; file?: string; line?: number };
const lineOf = (text: string, index: number) => text.slice(0, index).split("\n").length;
const bytes = (s: string) => new TextEncoder().encode(s).length;

export function readFrontmatter(content: string): Record<string, unknown> | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(content);
  if (!m) return null;
  try {
    const data = parse(m[1]);
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function brokenLinks(files: FileMap): Problem[] {
  const out: Problem[] = [];
  for (const [path, content] of Object.entries(files)) {
    for (const m of content.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].split("#")[0];
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      const parts = path.split("/").slice(0, -1);
      for (const seg of target.split("/")) seg === ".." ? parts.pop() : seg !== "." && parts.push(seg);
      if (!(parts.join("/") in files)) out.push({ message: `Link to "${m[1]}" points to a file that is not in the package.`, file: path, line: lineOf(content, m.index) });
    }
  }
  return out;
}

export function validatePackage(config: SkillConfig, files: FileMap): Finding[] {
  const skill = files[SKILL_PATH] ?? "";
  const fm = readFrontmatter(skill);
  const name = typeof fm?.name === "string" ? fm.name : "";
  const description = typeof fm?.description === "string" ? fm.description.trim() : "";
  const version = (fm?.metadata as { version?: unknown } | undefined)?.version;
  const findings: Finding[] = [];
  const check = (ruleId: string, severity: Finding["severity"], title: string, fix: string, problem: Problem | null | false) =>
    findings.push({ ruleId, severity, title, fix, passed: !problem, message: problem ? problem.message : "Passed.", ...(problem || {}) });
  const bad = (message: string, file?: string, line?: number): Problem => ({ message, file, line });
  const at = (file: string) => (files[file] ?? "").toLowerCase();

  const expectedPaths = packagePathsFor(config.project.builderType);
  const safePaths: readonly string[] = expectedPaths;
  check("PKG-001", "error", "SKILL.md is at the package root", "Generate the skill instructions.", !(SKILL_PATH in files) && bad("SKILL.md is missing."));
  check("PKG-002", "error", "Folder name matches the skill name", "Set `name` in the frontmatter to the skill slug, or regenerate.",
    name !== config.project.slug && bad(`Frontmatter name "${name}" differs from the folder name "${config.project.slug}".`, SKILL_PATH, 2));
  const missing = expectedPaths.slice(1).filter((p) => !(p in files));
  check("PKG-003", "error", "All three reference files exist", "Regenerate the skill instructions.", missing.length > 0 && bad(`Missing: ${missing.join(", ")}.`));
  const unsafe = Object.keys(files).filter((p) => !safePaths.includes(p));
  check("PKG-004", "error", "File paths are safe", "Remove files outside the package layout.", unsafe.length > 0 && bad(`Unexpected path: ${unsafe.join(", ")}.`));
  check("VAL-001", "error", "Frontmatter is valid YAML", "Start SKILL.md with a `---` block containing valid YAML.", !fm && bad("Frontmatter is missing or cannot be parsed.", SKILL_PATH, 1));
  check("VAL-002", "error", "Skill name is present and well formed", "Use lowercase letters, numbers and single hyphens (64 characters at most).",
    !(name.length <= 64 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) && bad("`name` is missing or has an invalid format.", SKILL_PATH, 2));
  check("VAL-003", "error", "Description is present", "Add `description`: what the skill does and when to use it.", !description && bad("`description` is missing or empty.", SKILL_PATH, 1));
  check("VAL-004", "error", "Description is at most 1,024 characters", "Shorten the description.", description.length > 1024 && bad(`Description has ${description.length} characters.`, SKILL_PATH, 1));
  check("VAL-005", "warning", "Version is semantic", "Use a version such as 1.0.0 under `metadata.version`.",
    !/^\d+\.\d+\.\d+$/.test(String(version ?? "")) && bad("`metadata.version` is missing or not in MAJOR.MINOR.PATCH form.", SKILL_PATH, 1));
  const links = brokenLinks(files);
  check("REF-001", "error", "Internal links resolve", "Correct the link or restore the file.",
    links.length > 0 && bad(links.map((l) => `${l.file}:${l.line} ${l.message}`).join(" "), links[0].file, links[0].line));

  if (isTestingConfig(config)) {
    const testingErrors = configErrors(config, { draft: true }).filter((e) => e.path.startsWith("testing"));
    check("TST-001", "error", "Testing strategy configuration is valid", "Review your settings in the Test Strategy Studio.",
      (!config.testing || testingErrors.length > 0) && bad(!config.testing ? "Testing strategy configuration is missing." : testingErrors.map((e) => `${e.path} ${e.message}`).join("; ")));

    const patternText = `${at("references/test-patterns.md")}\n${at("references/test-strategy.md")}`;
    const hasCleanup = /cleanup|clean up|isolat|rollback|ephemeral/.test(patternText);
    const hasAntiFlaky = /flaky|deterministic|sleep/.test(patternText);
    check("TST-002", "warning", "Anti-flaky and data cleanup rules are covered", "Select anti-flaky and data cleanup rules under Patterns & Anti-Flaky.",
      (!hasCleanup || !hasAntiFlaky) && bad(`Missing guidance for: ${[!hasAntiFlaky && "anti-flaky waits", !hasCleanup && "data cleanup/isolation"].filter(Boolean).join(", ")}.`, "references/test-patterns.md"));

    const secText = at("references/security-and-ci.md");
    const hasSecurity = /auth|rls|validation|xss|secret|security|401|403/.test(secText);
    check("TST-003", "warning", "Security and edge-case testing rules are covered", "Enable security checks in Test Strategy or select rules under Security & Release Gate.",
      !hasSecurity && bad("references/security-and-ci.md does not mention auth, RLS, input validation, XSS, or secret checks.", "references/security-and-ci.md"));

    const execText = `${at(SKILL_PATH)}\n${secText}`;
    const hasRealRun = Boolean(config.testing?.requireRealRun) && /execut|run the|running|without.*run/.test(execText);
    check("TST-004", "warning", "Real test execution verification is required", "Enable 'Require real execution before claiming pass' in Test Strategy Studio.",
      !hasRealRun && bad("Tests should require real execution before reporting pass status.", "references/security-and-ci.md"));

    check("DOC-001", "warning", "SKILL.md stays small", "Move detail into the reference files.",
      (skill.split("\n").length > 500 || bytes(skill) > 24000) && bad("SKILL.md exceeds 500 lines or 24,000 bytes.", SKILL_PATH));
    const big = expectedPaths.slice(1).find((p) => (files[p] ?? "").split("\n").length > 800 || bytes(files[p] ?? "") > 46080);
    check("DOC-002", "warning", "Reference files stay small", "Split or shorten the file.", big !== undefined && bad(`${big} exceeds 800 lines or 46,080 bytes.`, big));
    const marker = Object.entries(files).find(([, c]) => {
      const [s, e] = [c.split(START_MARK).length - 1, c.split(END_MARK).length - 1];
      return s !== 1 || e !== 1 || c.indexOf(START_MARK) > c.indexOf(END_MARK);
    });
    check("DOC-003", "error", "Generated block markers are intact", "Restore the markers, or regenerate the files.",
      marker !== undefined && bad("The generated block markers are missing, duplicated or out of order.", marker[0]));
    return findings;
  }
  const tokenErrors = configErrors(config, { draft: true }).filter((e) => e.path.startsWith("designDna"));
  check("DNA-001", "error", "Design DNA values are valid", "Correct the values in the Design DNA editor.",
    tokenErrors.length > 0 && bad(tokenErrors.map((e) => `${e.path} ${e.message}`).join("; ")));
  const allPairs = tokenErrors.length
    ? []
    : [
        ...textPairs(config.designDna.colors),
        ...(config.designDna.darkColors
          ? textPairs(config.designDna.darkColors).map((p) => ({ ...p, label: `Dark · ${p.label}` }))
          : []),
      ];
  const low = allPairs.filter((p) => p.ratio < 4.5);
  check("DNA-002", "warning", "Text contrast is at least 4.5:1", "Adjust the colors in the Design DNA editor, then regenerate.",
    low.length > 0 && bad(low.map((p) => `${p.label}: ${p.ratio.toFixed(2)}:1`).join("; "), "references/design-system.md"));
  let rawHex: Problem | null = null;
  for (const [path, content] of Object.entries(files)) {
    if (path === "references/design-system.md" || rawHex) continue;
    const m = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/i.exec(content);
    if (m) rawHex = bad(`Raw color ${m[0]} found outside the design system.`, path, lineOf(content, m.index));
  }
  check("DNA-003", "warning", "No raw color values outside the design system", "Refer to the token name instead of the color value.", rawHex);
  const states = ["empty", "loading", "error"].filter((w) => !at("references/components.md").includes(w));
  check("CMP-001", "warning", "Empty, loading and error states are covered", "Select the states rule under Components & Layout.",
    states.length > 0 && bad(`No rule mentions: ${states.join(", ")}.`, "references/components.md"));
  const a11y = ["keyboard", "focus"].filter((w) => !at("references/accessibility.md").includes(w));
  check("A11Y-001", "warning", "Keyboard and focus rules exist", "Select the keyboard and focus rules under Accessibility.",
    a11y.length > 0 && bad(`No rule mentions: ${a11y.join(", ")}.`, "references/accessibility.md"));
  check("DOC-001", "warning", "SKILL.md stays small", "Move detail into the reference files.",
    (skill.split("\n").length > 500 || bytes(skill) > 24000) && bad("SKILL.md exceeds 500 lines or 24,000 bytes.", SKILL_PATH));
  const big = expectedPaths.slice(1).find((p) => (files[p] ?? "").split("\n").length > 800 || bytes(files[p] ?? "") > 46080);
  check("DOC-002", "warning", "Reference files stay small", "Split or shorten the file.", big !== undefined && bad(`${big} exceeds 800 lines or 46,080 bytes.`, big));
  const marker = Object.entries(files).find(([, c]) => {
    const [s, e] = [c.split(START_MARK).length - 1, c.split(END_MARK).length - 1];
    return s !== 1 || e !== 1 || c.indexOf(START_MARK) > c.indexOf(END_MARK);
  });
  check("DOC-003", "error", "Generated block markers are intact", "Restore the markers, or regenerate the files.",
    marker !== undefined && bad("The generated block markers are missing, duplicated or out of order.", marker[0]));
  if (config.motion) {
    const cmpText = at("references/components.md");
    const hasSection = cmpText.includes("## motion & animation");
    const hasReduced = cmpText.includes("reduced-motion") || cmpText.includes("reduced motion");
    check(
      "MOT-001",
      "warning",
      "Motion guidelines include reduced-motion behavior",
      "Regenerate instructions so references/components.md documents prefers-reduced-motion.",
      (!hasSection || !hasReduced) && bad("references/components.md is missing the Motion & Animation section or reduced-motion guidance.", "references/components.md"),
    );
  }
  if (config.embeds) {
    const sandbox = config.embeds.sandbox ?? [];
    const unsafeSandbox = sandbox.includes("allow-scripts") && sandbox.includes("allow-same-origin");
    const badOrigin = (config.embeds.allowedOrigins ?? []).find((o) => !HTTPS_ORIGIN_RE.test(o));
    check(
      "EMB-001",
      "error",
      "Embed sandbox and HTTPS origin allowlist are safe",
      "Remove allow-same-origin when allow-scripts is enabled and use strict https:// host origins.",
      (unsafeSandbox || Boolean(badOrigin)) &&
        bad(
          unsafeSandbox
            ? "Sandbox cannot combine allow-scripts and allow-same-origin (sandbox escape risk)."
            : `Allowed origin "${badOrigin}" must be a strict https:// origin without wildcards.`,
        ),
    );
  }
  return findings;
}

export const countFailed = (findings: Finding[], severity: Finding["severity"]) => findings.filter((f) => !f.passed && f.severity === severity).length;
