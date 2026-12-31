import type { DesignDna } from "./types";

const SHADOWS = {
  none: "none",
  low: "0 1px 3px rgba(15, 23, 42, 0.08)",
  medium: "0 4px 12px rgba(15, 23, 42, 0.14)",
};

export function designTokensJson(dna: DesignDna): string {
  const payload = {
    name: dna.name,
    colors: dna.colors,
    ...(dna.darkColors ? { darkColors: dna.darkColors } : {}),
    typography: dna.typography,
    spacing: dna.spacing,
    radius: dna.radius,
    shadow: { style: dna.shadow.style, value: SHADOWS[dna.shadow.style] },
    density: dna.density,
    motion: { duration: dna.motion?.duration ?? 200, easing: dna.motion?.easing ?? "ease-out" },
  };
  return JSON.stringify(payload, null, 2);
}

export function designTokensCss(dna: DesignDna): string {
  const lines = [
    `/* Design DNA: ${dna.name.replaceAll("*/", "")} */`,
    ":root {",
    `  --color-canvas: ${dna.colors.canvas};`,
    `  --color-surface: ${dna.colors.surface};`,
    `  --color-primary: ${dna.colors.primary};`,
    `  --color-on-primary: ${dna.colors.onPrimary};`,
    `  --color-text-secondary: ${dna.colors.secondary};`,
    `  --color-text: ${dna.colors.text};`,
    `  --font-sans: "${dna.typography.fontFamily.replaceAll('"', "")}", system-ui, sans-serif;`,
    `  --font-mono: "${dna.typography.monoFontFamily.replaceAll('"', "")}", ui-monospace, monospace;`,
    `  --font-size-base: ${dna.typography.baseSize}px;`,
    `  --font-weight-heading: ${dna.typography.headingWeight};`,
    `  --space-unit: ${dna.spacing.baseUnit}px;`,
    ...dna.spacing.scale.map((n, i) => `  --space-${i + 1}: ${n}px;`),
    `  --radius-sm: ${dna.radius.sm}px;`,
    `  --radius: ${dna.radius.default}px;`,
    `  --radius-lg: ${dna.radius.lg}px;`,
    `  --shadow: ${SHADOWS[dna.shadow.style]};`,
    `  --motion-duration: ${dna.motion?.duration ?? 200}ms;`,
    `  --motion-easing: ${dna.motion?.easing ?? "ease-out"};`,
    "}",
  ];
  if (dna.darkColors) {
    lines.push(
      "",
      '[data-theme="dark"],',
      ".dark {",
      `  --color-canvas: ${dna.darkColors.canvas};`,
      `  --color-surface: ${dna.darkColors.surface};`,
      `  --color-primary: ${dna.darkColors.primary};`,
      `  --color-on-primary: ${dna.darkColors.onPrimary};`,
      `  --color-text-secondary: ${dna.darkColors.secondary};`,
      `  --color-text: ${dna.darkColors.text};`,
      "}",
    );
  }
  return `${lines.join("\n")}\n`;
}
