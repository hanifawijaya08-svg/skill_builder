export type FontOption = {
  name: string;
  category: "sans" | "serif" | "mono";
  cssVar: string;
  note: string;
};

export type FontPairing = {
  id: string;
  label: string;
  vibe: string;
  fontFamily: string;
  monoFontFamily: string;
  recommendedWeight: number;
};

export const INTERFACE_FONTS: FontOption[] = [
  { name: "Inter", category: "sans", cssVar: "--font-preview-inter", note: "Neutral & crisp for SaaS dashboards" },
  { name: "Plus Jakarta Sans", category: "sans", cssVar: "--font-preview-plus-jakarta-sans", note: "Fresh geometric sans for modern startups" },
  { name: "IBM Plex Sans", category: "sans", cssVar: "--font-preview-ibm-plex-sans", note: "Structured precision for enterprise apps" },
  { name: "DM Sans", category: "sans", cssVar: "--font-preview-dm-sans", note: "Clean & light for landing pages" },
  { name: "Newsreader", category: "serif", cssVar: "--font-preview-newsreader", note: "Warm editorial serif for long reading" },
  { name: "Space Grotesk", category: "sans", cssVar: "--font-preview-space-grotesk", note: "Distinctive modern tech personality" },
  { name: "Nunito Sans", category: "sans", cssVar: "--font-preview-nunito-sans", note: "Friendly & approachable rounded feel" },
  { name: "Manrope", category: "sans", cssVar: "--font-preview-manrope", note: "Balanced modern sans with sharp numerals" },
];

export const MONO_FONTS: FontOption[] = [
  { name: "JetBrains Mono", category: "mono", cssVar: "--font-preview-jetbrains-mono", note: "Developer favorite, crisp ligatures" },
  { name: "Red Hat Mono", category: "mono", cssVar: "--font-preview-red-hat-mono", note: "Clean geometric tabular mono" },
  { name: "IBM Plex Mono", category: "mono", cssVar: "--font-preview-ibm-plex-mono", note: "Sharp technical pairing with Plex Sans" },
  { name: "Fira Code", category: "mono", cssVar: "--font-preview-fira-code", note: "Expressive code font for docs & tools" },
  { name: "Source Code Pro", category: "mono", cssVar: "--font-preview-source-code-pro", note: "Calm, classic readability" },
  { name: "Space Mono", category: "mono", cssVar: "--font-preview-space-mono", note: "Retro-futuristic display mono" },
];

export const FONT_PAIRINGS: FontPairing[] = [
  { id: "modern-saas", label: "Modern SaaS", vibe: "Clean & neutral", fontFamily: "Inter", monoFontFamily: "JetBrains Mono", recommendedWeight: 700 },
  { id: "startup-fresh", label: "Modern Startup", vibe: "Fresh geometric", fontFamily: "Plus Jakarta Sans", monoFontFamily: "JetBrains Mono", recommendedWeight: 700 },
  { id: "enterprise-precision", label: "Enterprise", vibe: "Data & precision", fontFamily: "IBM Plex Sans", monoFontFamily: "IBM Plex Mono", recommendedWeight: 600 },
  { id: "minimal-landing", label: "Minimal Landing", vibe: "Airy & elegant", fontFamily: "DM Sans", monoFontFamily: "Fira Code", recommendedWeight: 700 },
  { id: "editorial-docs", label: "Editorial", vibe: "Warm serif docs", fontFamily: "Newsreader", monoFontFamily: "Red Hat Mono", recommendedWeight: 600 },
  { id: "creative-ai", label: "Creative & AI", vibe: "Bold tech tone", fontFamily: "Space Grotesk", monoFontFamily: "Space Mono", recommendedWeight: 700 },
  { id: "warm-friendly", label: "Warm & Friendly", vibe: "Soft & welcoming", fontFamily: "Nunito Sans", monoFontFamily: "Source Code Pro", recommendedWeight: 700 },
  { id: "fintech-data", label: "Fintech & Data", vibe: "Crisp numerals", fontFamily: "Manrope", monoFontFamily: "IBM Plex Mono", recommendedWeight: 700 },
];

export function isCuratedInterfaceFont(name: string): boolean {
  const norm = name.trim().toLowerCase();
  return INTERFACE_FONTS.some((f) => f.name.toLowerCase() === norm);
}

export function isCuratedMonoFont(name: string): boolean {
  const norm = name.trim().toLowerCase();
  return MONO_FONTS.some((f) => f.name.toLowerCase() === norm);
}

export function resolvePreviewFont(fontName: string, kind: "sans" | "mono"): string {
  const clean = fontName.replaceAll('"', "").replaceAll(";", "").trim() || (kind === "mono" ? "Red Hat Mono" : "Inter");
  const list = kind === "mono" ? MONO_FONTS : INTERFACE_FONTS;
  const hit = list.find((f) => f.name.toLowerCase() === clean.toLowerCase());
  const fallback = kind === "mono" ? "ui-monospace, monospace" : hit?.category === "serif" ? "Georgia, serif" : "system-ui, sans-serif";
  if (hit) {
    return `var(${hit.cssVar}), "${hit.name}", ${fallback}`;
  }
  return `"${clean}", ${fallback}`;
}
