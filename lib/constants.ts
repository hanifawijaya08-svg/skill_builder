export const SKILL_PATH = "SKILL.md";
export const PACKAGE_PATHS = [SKILL_PATH, "references/design-system.md", "references/components.md", "references/accessibility.md"] as const;
export const CATEGORIES: [string, string][] = [
  ["design-system-tokens", "Design system & tokens"],
  ["components", "Components"],
  ["layout-navigation", "Layout & navigation"],
  ["authentication-ui", "Authentication UI"],
  ["accessibility", "Accessibility"],
  ["other", "Other"],
];
export const START_MARK = "<!-- generated:start -->";
export const END_MARK = "<!-- generated:end -->";

export function slugify(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/g, "");
}
