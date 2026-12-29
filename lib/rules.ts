import type { Rules } from "./types";

export type RuleKey = "stack" | "guardrails" | "components" | "workflow" | "accessibility";
type Option = { text: string; on: boolean };
const on = (text: string): Option => ({ text, on: true });
const off = (text: string): Option => ({ text, on: false });

export const RULE_CATALOG: Record<RuleKey, Option[]> = {
  stack: [on("Next.js App Router with TypeScript"), on("Tailwind CSS"), on("shadcn/ui components"), off("React with Vite"), off("Plain HTML and CSS")],
  guardrails: [
    on("Use semantic HTML5 landmarks and a logical heading hierarchy"),
    on("Use Design DNA tokens instead of arbitrary hex or pixel values"),
    on("Define TypeScript types for all component props"),
    on("Avoid excessive gradients, glassmorphism and decorative clutter"),
    off("Do not use the TypeScript `any` type"),
    off("Do not add a dependency without stating why"),
    off("Keep each component in its own file"),
  ],
  components: [
    on("Use CSS Grid first for multi-column and card layouts"),
    on("Provide empty, loading and error states for every data-driven view"),
    on("Show inline validation messages next to the field that failed"),
    on("Design mobile first and verify at 320px width"),
    off("Reuse an existing component before creating a new one"),
    off("Use one primary action per view"),
  ],
  workflow: [
    on("Read the design system and accessibility references"),
    on("Build the responsive layout with semantic landmarks"),
    on("Add component states and validation messages"),
    on("Verify contrast, keyboard and focus behaviour against WCAG 2.2 AA"),
    off("Run the type check and linter"),
  ],
  accessibility: [
    on("Meet WCAG 2.2 AA contrast: 4.5:1 for text and 3:1 for interface components"),
    on("Make every interactive element work with the keyboard alone"),
    on("Show a visible 2px focus ring on the focused element"),
    on("Respect the prefers-reduced-motion setting"),
    on("Give every form field a visible, associated label"),
  ],
};

const defaults = (key: RuleKey) => RULE_CATALOG[key].filter((o) => o.on).map((o) => o.text);

export function defaultRules(): Rules {
  return {
    stack: defaults("stack"),
    guardrails: defaults("guardrails"),
    components: defaults("components"),
    workflow: defaults("workflow"),
    accessibility: { level: "WCAG 2.2 AA", rules: defaults("accessibility") },
  };
}
