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

export function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.trim();
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [(h / 6) * 360, s * 100, l * 100];
}

export function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.min(100, Math.max(0, s)) / 100;
  const ln = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0, g = 0, b = 0;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function minContrast(fg: string, bgHexes: string[]): number {
  return Math.min(...bgHexes.map((bg) => contrastRatio(fg, bg)));
}

function searchLightness(
  h: number,
  s: number,
  startL: number,
  endL: number,
  bgHexes: string[],
  minRatio: number,
): string | null {
  const edge = hslToHex(h, s, endL);
  if (minContrast(edge, bgHexes) < minRatio) return null;
  let lo = Math.min(startL, endL);
  let hi = Math.max(startL, endL);
  const goDarker = endL < startL;
  let best = edge;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const candidate = hslToHex(h, s, mid);
    if (minContrast(candidate, bgHexes) >= minRatio) {
      best = candidate;
      if (goDarker) lo = mid;
      else hi = mid;
    } else {
      if (goDarker) hi = mid;
      else lo = mid;
    }
  }
  return best;
}

export function adjustColorForContrast(fgHex: string, bgHexes: string[], minRatio = 4.5): string {
  const upper = fgHex.toUpperCase();
  if (!bgHexes.length || bgHexes.every((bg) => contrastRatio(upper, bg) >= minRatio)) return upper;

  const [h, s, l] = hexToHsl(upper);
  const avgLum = bgHexes.reduce((sum, bg) => sum + luminance(bg), 0) / bgHexes.length;
  const primaryEnd = avgLum >= 0.25 ? 0 : 100;
  const secondaryEnd = primaryEnd === 0 ? 100 : 0;

  const primaryHit = searchLightness(h, s, l, primaryEnd, bgHexes, minRatio);
  if (primaryHit) return primaryHit;
  const secondaryHit = searchLightness(h, s, l, secondaryEnd, bgHexes, minRatio);
  if (secondaryHit) return secondaryHit;

  const fallbacks = ["#0F172A", "#FFFFFF", "#000000"];
  return fallbacks.sort((a, b) => minContrast(b, bgHexes) - minContrast(a, bgHexes))[0];
}

export function autoFixColors(
  colors: Colors,
  minRatio = 4.5,
): { colors: Colors; changes: { role: keyof Colors; before: string; after: string }[] } {
  const before: Colors = {
    canvas: colors.canvas.toUpperCase(),
    surface: colors.surface.toUpperCase(),
    primary: colors.primary.toUpperCase(),
    onPrimary: colors.onPrimary.toUpperCase(),
    secondary: colors.secondary.toUpperCase(),
    text: colors.text.toUpperCase(),
  };
  const next: Colors = { ...before };

  next.text = adjustColorForContrast(next.text, [next.canvas, next.surface], minRatio);
  next.secondary = adjustColorForContrast(next.secondary, [next.surface], minRatio);

  if (contrastRatio(next.onPrimary, next.primary) < minRatio) {
    const lumPrimary = luminance(next.primary);
    const lumOn = luminance(next.onPrimary);
    if (lumOn >= 0.5 && lumPrimary <= 0.45) {
      next.primary = adjustColorForContrast(next.primary, [next.onPrimary], minRatio);
    } else {
      next.onPrimary = adjustColorForContrast(next.onPrimary, [next.primary], minRatio);
    }
    if (contrastRatio(next.onPrimary, next.primary) < minRatio) {
      next.onPrimary = contrastRatio("#0F172A", next.primary) >= contrastRatio("#FFFFFF", next.primary) ? "#0F172A" : "#FFFFFF";
    }
  }

  const roles: (keyof Colors)[] = ["canvas", "surface", "primary", "onPrimary", "secondary", "text"];
  const changes = roles
    .filter((role) => next[role] !== before[role])
    .map((role) => ({ role, before: before[role], after: next[role] }));

  return { colors: next, changes };
}

export function generateDarkPalette(light: Colors): Colors {
  const [rawH, rawS] = hexToHsl(light.primary);
  const h = rawS < 10 ? 220 : rawH;
  const s = rawS < 10 ? 18 : rawS;

  const primary = hslToHex(h, Math.min(88, Math.max(48, Math.round(rawS || 70))), 60);
  const onPrimary = contrastRatio("#0F172A", primary) >= contrastRatio("#FFFFFF", primary) ? "#0F172A" : "#FFFFFF";
  const draft: Colors = {
    canvas: hslToHex(h, Math.min(28, Math.max(12, Math.round(s * 0.35))), 7),
    surface: hslToHex(h, Math.min(24, Math.max(10, Math.round(s * 0.3))), 12),
    primary,
    onPrimary,
    secondary: hslToHex(h, 16, 68),
    text: hslToHex(h, 18, 95),
  };
  return autoFixColors(draft, 4.5).colors;
}
