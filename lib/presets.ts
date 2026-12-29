import type { DesignDna, DnaEntry } from "./types";

const base = {
  spacing: { baseUnit: 4, scale: [4, 8, 12, 16, 24, 32, 48, 64] },
  shadow: { style: "low" as const },
  density: "balanced" as const,
  motion: { duration: 200, easing: "ease-out" },
};

function preset(id: string, description: string, tokens: DesignDna): DnaEntry {
  return { id, builtin: true, version: 1, description, tokens };
}

export const BUILTIN_DNA: DnaEntry[] = [
  preset("builtin-modern-enterprise", "Clean, legible SaaS workspace with crisp borders and calm blue accents.", {
    ...base,
    name: "Modern Enterprise Studio",
    colors: { canvas: "#F7F9FC", surface: "#FFFFFF", primary: "#1D4ED8", onPrimary: "#FFFFFF", secondary: "#53657D", text: "#14243A" },
    typography: { fontFamily: "Inter", monoFontFamily: "Red Hat Mono", baseSize: 16, headingWeight: 700 },
    radius: { sm: 6, default: 10, lg: 16 },
  }),
  preset("builtin-developer-dark", "High-density slate surfaces with cyan accents for developer consoles.", {
    ...base,
    name: "Precision Developer Dark",
    density: "compact",
    colors: { canvas: "#0F172A", surface: "#1E293B", primary: "#38BDF8", onPrimary: "#0F172A", secondary: "#94A3B8", text: "#F8FAFC" },
    typography: { fontFamily: "IBM Plex Sans", monoFontFamily: "IBM Plex Mono", baseSize: 14, headingWeight: 600 },
    radius: { sm: 4, default: 6, lg: 8 },
  }),
  preset("builtin-editorial", "Warm paper ground with serif headings and generous whitespace.", {
    ...base,
    name: "Editorial Minimalist",
    density: "comfortable",
    shadow: { style: "none" },
    colors: { canvas: "#FAF8F5", surface: "#FFFFFF", primary: "#B45309", onPrimary: "#FFFFFF", secondary: "#57534E", text: "#1C1917" },
    typography: { fontFamily: "Newsreader", monoFontFamily: "Red Hat Mono", baseSize: 16, headingWeight: 600 },
    radius: { sm: 2, default: 4, lg: 8 },
  }),
];
export const DEFAULT_DNA = BUILTIN_DNA[0];
