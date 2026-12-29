import type { Colors } from "./types";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function textPairs(c: Colors) {
  return (
    [
      ["Primary text on canvas", c.text, c.canvas],
      ["Primary text on surface", c.text, c.surface],
      ["Secondary text on surface", c.secondary, c.surface],
      ["Text on primary", c.onPrimary, c.primary],
    ] as const
  ).map(([label, fg, bg]) => ({ label, ratio: contrastRatio(fg, bg) }));
}
