import { stringify } from "yaml";
import { END_MARK, packagePathsFor, SKILL_PATH, START_MARK } from "./constants";
import { textPairs } from "./contrast";
import {
  API_TOOL_LABELS,
  CI_GATE_LABELS,
  defaultTestingConfig,
  E2E_FRAMEWORK_LABELS,
  ISOLATION_LABELS,
  isTestingConfig,
  MOCKING_LABELS,
  SECURITY_CHECK_LABELS,
  testingCodeSample,
  UNIT_FRAMEWORK_LABELS,
} from "./testing";
import type { FileMap, SkillConfig } from "./types";

const SHADOWS = { none: "none", low: "0 1px 3px rgba(15, 23, 42, 0.08)", medium: "0 4px 12px rgba(15, 23, 42, 0.14)" };
const COLOR_ROLES = { canvas: "canvas", surface: "surface", primary: "primary", onPrimary: "on-primary", secondary: "text-secondary", text: "text" } as const;

const bullets = (items: string[], none: string) => (items.length ? items.map((i) => `- ${oneLine(i)}`).join("\n") : none);
const oneLine = (s: string) => s.replace(/\s+/g, " ").replaceAll("<!--", "").replaceAll("-->", "").trim();

function frontmatter(c: SkillConfig): string {
  const data = { name: c.project.slug, description: c.project.description.trim(), metadata: { version: c.project.version } };
  return `---\n${stringify(data, { lineWidth: 0, defaultStringType: "PLAIN", defaultKeyType: "PLAIN" }).replace(/version: (\S+)/, (_, v) => `version: "${v.replaceAll('"', "")}"`)}---\n`;
}

function skillBody(c: SkillConfig): string {
  const { project: p, rules: r } = c;
  return `# ${oneLine(p.displayName)}

## When to use this skill
${oneLine(p.description)}

## Target stack
${bullets(r.stack, "No target stack selected.")}

## Workflow
${r.workflow.map((step, i) => `${i + 1}. ${oneLine(step)}`).join("\n")}

## Guardrails
${bullets(r.guardrails, "No extra guardrails selected.")}

## References
- [Design system](references/design-system.md): read before choosing colors, type, spacing, radius or shadow.
- [Components](references/components.md): read before building or changing any interface component.
- [Accessibility](references/accessibility.md): read before finishing, and check each rule.

## Done when
- Every workflow step above has been completed.
- Every rule in the accessibility reference has been checked.`;
}

function designSystem(c: SkillConfig): string {
  const d = c.designDna;
  const roles = Object.entries(COLOR_ROLES) as [keyof typeof COLOR_ROLES, string][];
  const dark = d.darkColors;
  const darkSections = dark
    ? `\n\n## Dark color tokens\n| Role | CSS variable | Value |\n|---|---|---|\n${roles.map(([key, name]) => `| ${name} | \`--color-${name}\` | \`${dark[key]}\` |`).join("\n")}\n\n## Measured dark contrast\n| Pair | Ratio | Text AA (4.5:1) |\n|---|---|---|\n${textPairs(dark).map((x) => `| ${x.label} | ${x.ratio.toFixed(2)}:1 | ${x.ratio >= 4.5 ? "Passes" : "Fails"} |`).join("\n")}`
    : "";
  const darkCss = dark
    ? `\n\n[data-theme="dark"],\n.dark {\n${roles.map(([key, name]) => `  --color-${name}: ${dark[key]};`).join("\n")}\n}`
    : "";
  return `# Design System: ${oneLine(d.name)}

## Color tokens
| Role | CSS variable | Value |
|---|---|---|
${roles.map(([key, name]) => `| ${name} | \`--color-${name}\` | \`${d.colors[key]}\` |`).join("\n")}

## Measured contrast
| Pair | Ratio | Text AA (4.5:1) |
|---|---|---|
${textPairs(d.colors).map((x) => `| ${x.label} | ${x.ratio.toFixed(2)}:1 | ${x.ratio >= 4.5 ? "Passes" : "Fails"} |`).join("\n")}${darkSections}

## Typography
- Interface font: ${oneLine(d.typography.fontFamily)}
- Monospace font: ${oneLine(d.typography.monoFontFamily)}
- Base size: ${d.typography.baseSize}px
- Heading weight: ${d.typography.headingWeight}

## Spacing
- Base unit: ${d.spacing.baseUnit}px
- Scale: ${d.spacing.scale.map((n) => `${n}px`).join(", ")}
- Density: ${d.density}

## Shape and elevation
- Radius small: ${d.radius.sm}px
- Radius default: ${d.radius.default}px
- Radius large: ${d.radius.lg}px
- Shadow: ${d.shadow.style} (\`${SHADOWS[d.shadow.style]}\`)

## Motion
- Duration: ${d.motion?.duration ?? 200}ms
- Easing: ${oneLine(d.motion?.easing ?? "ease-out")}

## CSS variables
\`\`\`css
:root {
${roles.map(([key, name]) => `  --color-${name}: ${d.colors[key]};`).join("\n")}
  --radius-sm: ${d.radius.sm}px;
  --radius: ${d.radius.default}px;
  --radius-lg: ${d.radius.lg}px;
  --shadow: ${SHADOWS[d.shadow.style]};
}${darkCss}
\`\`\``;
}

const components = (c: SkillConfig) => {
  const parts = [`# Component and Layout Rules\n\n${bullets(c.rules.components, "No component rules were selected.")}`];
  if (c.layout) {
    const l = c.layout;
    parts.push([
      "## Layout",
      `- Template: ${oneLine(l.template)}`,
      ...(l.navStyle ? [`- Navigation style: ${oneLine(l.navStyle)}`] : []),
      `- Sidebar width: ${l.sidebarWidth}px (collapsible: ${l.collapsibleSidebar ? "yes" : "no"})`,
      `- Header height: ${l.headerHeight}px (sticky: ${l.stickyHeader ? "yes" : "no"})`,
      `- Content container max width: ${l.containerMaxWidth}px`,
      `- Grid columns: ${l.gridColumns}`,
      `- Mobile navigation: ${oneLine(l.mobileNav)}`,
    ].join("\n"));
  }
  if (c.components) {
    const cmp = c.components;
    parts.push([
      "## Component Styling & States",
      `- Button: ${oneLine(cmp.buttonVariant)} variant, ${oneLine(cmp.buttonSize)} size`,
      `- Input style: ${oneLine(cmp.inputStyle)}`,
      `- Card style: ${oneLine(cmp.cardStyle)}`,
      `- Hover effect: ${oneLine(cmp.states.hover)}`,
      `- Focus ring: ${cmp.states.focusRingPx}px visible ring using the primary token`,
      `- Disabled state: ${Math.round(cmp.states.disabledOpacity * 100)}% opacity and non-interactive cursor`,
      `- Loading indicator: ${oneLine(cmp.states.loadingIndicator)}`,
    ].join("\n"));
  }
  if (c.responsive) {
    const r = c.responsive;
    parts.push([
      "## Responsive Breakpoints",
      `- Mobile: up to ${r.breakpoints.mobileMax}px (${oneLine(r.mobileLayout)})`,
      `- Tablet: ${r.breakpoints.mobileMax + 1}px to ${r.breakpoints.tabletMax}px (${oneLine(r.tabletLayout)})`,
      `- Desktop: ${r.breakpoints.desktopMin}px and above (${oneLine(r.desktopLayout)})`,
      `- Typography scale: ${oneLine(r.typeScale)}`,
      `- Spacing scale: ${oneLine(r.spacingScale)}`,
      `- Hide secondary content on mobile: ${r.hideSecondaryOnMobile ? "yes" : "no"}`,
    ].join("\n"));
  }
  if (c.authUi) {
    const a = c.authUi;
    parts.push([
      "## Authentication UI",
      `- Template: ${oneLine(a.template)} (UI only, not backend auth logic)`,
      `- Form position: ${oneLine(a.formPosition)}`,
      `- Card width: ${a.cardWidth}px`,
      `- Background style: ${oneLine(a.background)}`,
      `- Input style: ${oneLine(a.inputStyle)}`,
      `- Button style: ${oneLine(a.buttonStyle)}`,
      `- Password visibility toggle: ${a.showPasswordToggle ? "enabled" : "hidden"}`,
      `- Validation feedback: ${oneLine(a.validationStyle)}`,
      `- Loading feedback: ${oneLine(a.loadingStyle)}`,
    ].join("\n"));
  }
  if (c.motion) {
    const m = c.motion;
    parts.push([
      "## Motion & Animation",
      `- Preset: ${oneLine(m.preset)}`,
      `- Duration: ${m.durationMs}ms`,
      `- Easing: ${oneLine(m.easing)}`,
      `- Transition properties: ${m.transitionProperties.length ? m.transitionProperties.map(oneLine).join(", ") : "none"}`,
      `- Hover animation: ${oneLine(m.hoverAnimation)}`,
      `- Page transition: ${oneLine(m.pageTransition)}`,
      `- Loading animation: ${oneLine(m.loadingAnimation)}`,
      `- Reduced-motion behavior: ${oneLine(m.reducedMotion)} (respect prefers-reduced-motion)`,
    ].join("\n"));
  }
  if (c.embeds) {
    const e = c.embeds;
    parts.push([
      "## Embedded Content & Sandbox Policy",
      `- Content type: ${oneLine(e.contentType)}`,
      `- Aspect ratio: ${oneLine(e.aspectRatio)}`,
      `- Max width: ${e.maxWidthPx}px (responsive: ${e.responsive ? "yes" : "no"})`,
      `- Loading behavior: ${oneLine(e.loading)}`,
      `- Sandbox policy: ${e.sandbox.length ? e.sandbox.map(oneLine).join(" ") : "empty (strictest)"}`,
      `- Allowed HTTPS origins: ${e.allowedOrigins.length ? e.allowedOrigins.map(oneLine).join(", ") : "none configured yet"}`,
      `- Fallback content: ${oneLine(e.fallbackText)}`,
    ].join("\n"));
  }
  return parts.join("\n\n");
};

const accessibility = (c: SkillConfig) => `# Accessibility Rules

Target level: ${c.rules.accessibility.level}

${bullets(c.rules.accessibility.rules, "No accessibility rules were selected.")}`;

export const DEFAULT_TAIL = "\n\n## Custom instructions\n\nAdd project-specific instructions here. Regeneration keeps this section.\n";

function testingSkillBody(c: SkillConfig): string {
  const { project: p, rules: r } = c;
  return `# ${oneLine(p.displayName)}

## When to use this skill
${oneLine(p.description)}

## Target test stack
${bullets(r.stack, "No testing stack selected.")}

## Workflow
${r.workflow.map((step, i) => `${i + 1}. ${oneLine(step)}`).join("\n")}

## Guardrails
${bullets(r.guardrails, "No extra testing guardrails selected.")}

## References
- [Test strategy](references/test-strategy.md): read before planning test scope, pyramid ratios, coverage targets, or data cleanup.
- [Test patterns](references/test-patterns.md): read before writing unit, integration, or browser E2E tests.
- [Security and CI](references/security-and-ci.md): read before finishing, and run every required release gate.

## Done when
- Every workflow step above has been completed.
- The real test suite has been executed and exact pass/fail results plus limitations are reported.
- Every rule in the security and CI reference has been checked.`;
}

function testStrategyDoc(c: SkillConfig): string {
  const t = c.testing ?? defaultTestingConfig();
  return `# Test Strategy: ${oneLine(c.project.displayName)}

## Profile and frameworks
- Profile: ${t.profile}
- Unit / Integration framework: ${UNIT_FRAMEWORK_LABELS[t.unitFramework]}
- E2E browser framework: ${E2E_FRAMEWORK_LABELS[t.e2eFramework]}
- API / DB verification tool: ${API_TOOL_LABELS[t.apiTool]}
- Strictness level: ${t.strictness}
- Coverage target: ${t.coverageTarget}%

## Test pyramid
| Layer | Target share | Purpose |
|---|---|---|
| Unit | ${t.pyramid.unitPct}% | Fast deterministic checks on pure logic and edge cases |
| Integration | ${t.pyramid.integrationPct}% | Module wiring, API validation, and database isolation |
| E2E Browser | ${t.pyramid.e2ePct}% | Critical user journeys from start to finish |

## Isolation, mocking, and cleanup
- Mocking policy: ${MOCKING_LABELS[t.mockingPolicy]}
- Data isolation: ${ISOLATION_LABELS[t.dataIsolation]}
- Anti-flaky policy: ${t.antiFlaky ? "enabled (no hard-coded sleep() calls)" : "standard"}
- Real execution required: ${t.requireRealRun ? "yes (never claim tests passed without running them)" : "optional"}

## CI quality gates
${t.ciGate.length ? t.ciGate.map((g) => `- ${CI_GATE_LABELS[g]}`).join("\n") : "- No CI gates selected."}`;
}

function testPatternsDoc(c: SkillConfig): string {
  const t = c.testing ?? defaultTestingConfig();
  const sample = testingCodeSample(t);
  const lang = t.unitFramework === "pytest" ? "python" : t.unitFramework === "go-test" ? "go" : "ts";
  return `# Test Patterns and Anti-Flaky Rules

${bullets(c.rules.components, "No pattern or anti-flaky rules were selected.")}

## Reference blueprint (${sample.filename})
\`\`\`${lang}
${sample.code}
\`\`\``;
}

function securityAndCiDoc(c: SkillConfig): string {
  const t = c.testing ?? defaultTestingConfig();
  return `# Security Testing and CI Release Gate

## Required security checks
${t.securityChecks.length ? t.securityChecks.map((s) => `- ${SECURITY_CHECK_LABELS[s]}`).join("\n") : "- No security checks selected."}

## Verification rules
${bullets(c.rules.accessibility.rules, "No security or release gate rules were selected.")}

## Release gate checklist
- Real execution: ${t.requireRealRun ? "Required — run commands and record exact results." : "Recommended before merge."}
- CI gates: ${t.ciGate.length ? t.ciGate.map((g) => CI_GATE_LABELS[g]).join(", ") : "none configured"}.
- Clean up all synthetic test records and temporary accounts in \`finally\` blocks.`;
}

/** Generated part of every package file, up to and including the end marker. */
export function generateHeads(c: SkillConfig): FileMap {
  const wrap = (body: string) => `${START_MARK}\n\n${body}\n\n${END_MARK}`;
  const paths = packagePathsFor(c.project.builderType);
  const bodies = isTestingConfig(c)
    ? [testingSkillBody(c), testStrategyDoc(c), testPatternsDoc(c), securityAndCiDoc(c)]
    : [skillBody(c), designSystem(c), components(c), accessibility(c)];
  return Object.fromEntries(paths.map((path, i) => [path, (path === SKILL_PATH ? `${frontmatter(c)}\n` : "") + wrap(bodies[i])]));
}

/** Splits a file into its generated head and the user's own tail. head is null when the end marker is gone. */
export function splitFile(content: string): { head: string | null; tail: string } {
  const at = content.indexOf(END_MARK);
  if (at >= 0) return { head: content.slice(0, at + END_MARK.length), tail: content.slice(at + END_MARK.length) };
  const custom = content.indexOf("\n## Custom instructions");
  return { head: null, tail: custom >= 0 ? `\n${content.slice(custom)}` : DEFAULT_TAIL };
}
