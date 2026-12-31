export const SKILL_PATH = "SKILL.md";
export const PACKAGE_PATHS = [SKILL_PATH, "references/design-system.md", "references/components.md", "references/accessibility.md"] as const;
export const TESTING_PACKAGE_PATHS = [SKILL_PATH, "references/test-strategy.md", "references/test-patterns.md", "references/security-and-ci.md"] as const;
export const ALL_PACKAGE_PATHS = [...new Set([...PACKAGE_PATHS, ...TESTING_PACKAGE_PATHS])] as const;
export const packagePathsFor = (builderType?: "frontend" | "testing"): readonly string[] =>
  builderType === "testing" ? TESTING_PACKAGE_PATHS : PACKAGE_PATHS;

export const CATEGORIES: [string, string][] = [
  ["design-system-tokens", "Design system & tokens"],
  ["components", "Components"],
  ["layout-navigation", "Layout & navigation"],
  ["authentication-ui", "Authentication UI"],
  ["accessibility", "Accessibility"],
  ["other", "Other"],
];
export const TESTING_CATEGORIES: [string, string][] = [
  ["unit-integration-testing", "Unit & Integration testing"],
  ["e2e-browser-testing", "End-to-End (E2E) testing"],
  ["api-database-testing", "API & Database testing"],
  ["security-qa-testing", "Security & QA testing"],
  ["fullstack-qa", "Full-Stack QA"],
];
export const ALL_CATEGORIES: [string, string][] = [...CATEGORIES, ...TESTING_CATEGORIES];
export const categoryLabel = (value: string): string => ALL_CATEGORIES.find(([v]) => v === value)?.[1] ?? value;

export const START_MARK = "<!-- generated:start -->";
export const END_MARK = "<!-- generated:end -->";

export function slugify(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/g, "");
}
