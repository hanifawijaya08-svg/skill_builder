import { contrastRatio } from "../contrast";
import type { AiVariant, Colors, DesignDna, SkillConfig } from "../types";
import { DEFAULT_AUTH_UI, DEFAULT_COMPONENTS, DEFAULT_LAYOUT, DEFAULT_RESPONSIVE, MOTION_PRESETS } from "../visual-defaults";

const LIGHT_PALETTES: Record<string, Colors> = {
  blue: { canvas: "#F7F9FC", surface: "#FFFFFF", primary: "#1D4ED8", onPrimary: "#FFFFFF", secondary: "#475569", text: "#0F172A" },
  green: { canvas: "#F4FAF6", surface: "#FFFFFF", primary: "#166534", onPrimary: "#FFFFFF", secondary: "#3F5A4A", text: "#11261B" },
  purple: { canvas: "#F8F6FC", surface: "#FFFFFF", primary: "#6D28D9", onPrimary: "#FFFFFF", secondary: "#4C4563", text: "#1E1533" },
  amber: { canvas: "#FAF8F5", surface: "#FFFFFF", primary: "#9A3412", onPrimary: "#FFFFFF", secondary: "#57534E", text: "#1C1917" },
  teal: { canvas: "#F3FAFA", surface: "#FFFFFF", primary: "#0F766E", onPrimary: "#FFFFFF", secondary: "#3B5557", text: "#0E2426" },
  rose: { canvas: "#FBF5F6", surface: "#FFFFFF", primary: "#9F1239", onPrimary: "#FFFFFF", secondary: "#5C454B", text: "#261117" },
};

const DARK_PALETTES: Record<string, Colors> = {
  blue: { canvas: "#0F172A", surface: "#1E293B", primary: "#38BDF8", onPrimary: "#0F172A", secondary: "#CBD5E1", text: "#F8FAFC" },
  green: { canvas: "#071A14", surface: "#102B22", primary: "#34D399", onPrimary: "#06241B", secondary: "#B7E4D3", text: "#F0FDF4" },
  purple: { canvas: "#141124", surface: "#211D3A", primary: "#C4B5FD", onPrimary: "#1E1533", secondary: "#D8D0F5", text: "#F5F3FF" },
};

function safePrimaryPair(hex: string, fallback: Colors): Pick<Colors, "primary" | "onPrimary"> {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return { primary: fallback.primary, onPrimary: fallback.onPrimary };
  const upper = hex.toUpperCase();
  const whiteRatio = contrastRatio("#FFFFFF", upper);
  const darkRatio = contrastRatio("#0F172A", upper);
  if (whiteRatio >= 4.5 && whiteRatio >= darkRatio) return { primary: upper, onPrimary: "#FFFFFF" };
  if (darkRatio >= 4.5) return { primary: upper, onPrimary: "#0F172A" };
  return { primary: fallback.primary, onPrimary: fallback.onPrimary };
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

export function generateHeuristicVariants({
  prompt,
  currentConfig,
  variantCount,
  dominantHex,
}: {
  prompt: string;
  currentConfig: SkillConfig;
  variantCount: number;
  dominantHex?: string;
}): AiVariant[] {
  const q = prompt.toLowerCase();
  const wantDark = hasAny(q, ["dark", "gelap", "night", "slate", "console", "terminal"]);
  const wantEditorial = hasAny(q, ["editorial", "serif", "blog", "article", "warm", "hangat", "majalah"]);
  const wantCompact = hasAny(q, ["compact", "padat", "dense", "dashboard", "admin", "console"]);
  const wantComfortable = hasAny(q, ["comfortable", "lega", "airy", "minimal", "calm", "tenang"]);
  const wantTopNav = hasAny(q, ["top-nav", "top nav", "navbar", "landing", "portal"]);
  const wantSplitAuth = hasAny(q, ["split-screen", "split screen", "split"]);
  const wantOtp = hasAny(q, ["otp", "2fa", "verification"]);
  const wantSkeleton = hasAny(q, ["skeleton", "shimmer"]);
  const wantNoMotion = hasAny(q, ["no motion", "no animation", "tanpa animasi", "instant"]);
  const wantExpressive = hasAny(q, ["expressive", "playful", "smooth", "ekspresif"]);
  const wantSnappy = hasAny(q, ["snappy", "fast", "cepat", "crisp"]);

  const accentKey = hasAny(q, ["green", "hijau", "emerald", "finance"]) ? "green"
    : hasAny(q, ["purple", "ungu", "violet", "indigo"]) ? "purple"
      : hasAny(q, ["amber", "orange", "oranye", "warm", "hangat", "gold", "editorial"]) ? "amber"
        : hasAny(q, ["teal", "cyan", "tosca", "aqua"]) ? "teal"
          : hasAny(q, ["rose", "red", "merah", "crimson", "pink"]) ? "rose"
            : "blue";

  const basePalette = wantDark
    ? DARK_PALETTES[accentKey in DARK_PALETTES ? accentKey : "blue"]
    : LIGHT_PALETTES[accentKey];

  const primaryOverride = dominantHex ? safePrimaryPair(dominantHex, basePalette) : { primary: basePalette.primary, onPrimary: basePalette.onPrimary };
  const primaryColors: Colors = { ...basePalette, ...primaryOverride };

  const density: DesignDna["density"] = wantCompact ? "compact" : wantComfortable ? "comfortable" : "balanced";
  const fontFamily = wantEditorial ? "Newsreader" : wantDark ? "IBM Plex Sans" : "Inter";
  const monoFontFamily = wantDark ? "IBM Plex Mono" : "Red Hat Mono";
  const motion = wantNoMotion ? MOTION_PRESETS.none : wantExpressive ? MOTION_PRESETS.expressive : wantSnappy ? MOTION_PRESETS.snappy : MOTION_PRESETS.subtle;
  const count = Math.min(3, Math.max(1, Math.floor(variantCount)));

  const variantA: AiVariant = {
    name: wantDark ? "Precision Dark Proposal" : wantEditorial ? "Warm Editorial Proposal" : "Balanced Studio Proposal",
    rationale: `Aligned to prompt keywords (${wantDark ? "dark mode" : "light mode"}, ${density} density, ${accentKey} accent${dominantHex ? `, image color checked for WCAG AA` : ""}).`,
    patch: {
      designDna: {
        name: wantDark ? "AI Dark Studio" : wantEditorial ? "AI Warm Editorial" : "AI Balanced Studio",
        colors: primaryColors,
        typography: { fontFamily, monoFontFamily, baseSize: density === "compact" ? 14 : 16, headingWeight: wantEditorial ? 600 : 700 },
        radius: wantEditorial ? { sm: 2, default: 6, lg: 10 } : wantDark ? { sm: 4, default: 8, lg: 12 } : { sm: 6, default: 10, lg: 16 },
        shadow: { style: wantEditorial ? "none" : wantDark ? "medium" : "low" },
        density,
      },
      layout: {
        ...DEFAULT_LAYOUT,
        ...(currentConfig.layout ?? {}),
        template: wantTopNav ? "top-nav" : wantDark ? "sidebar" : "dashboard",
        gridColumns: wantEditorial ? 8 : 12,
        stickyHeader: true,
        collapsibleSidebar: !wantTopNav,
      },
      components: {
        ...DEFAULT_COMPONENTS,
        ...(currentConfig.components ?? {}),
        buttonVariant: wantDark ? "outline" : "solid",
        cardStyle: wantEditorial ? "flat" : wantDark ? "bordered" : "elevated",
        states: {
          ...DEFAULT_COMPONENTS.states,
          ...(currentConfig.components?.states ?? {}),
          loadingIndicator: wantSkeleton ? "skeleton" : wantDark ? "skeleton" : "spinner",
        },
      },
      authUi: {
        ...DEFAULT_AUTH_UI,
        ...(currentConfig.authUi ?? {}),
        template: wantOtp ? "otp" : wantSplitAuth ? "split-screen" : wantDark ? "minimal" : "enterprise",
      },
      motion: structuredClone(motion),
    },
  };

  const altPalette = wantDark ? LIGHT_PALETTES[accentKey] : DARK_PALETTES[accentKey in DARK_PALETTES ? accentKey : "blue"];
  const variantB: AiVariant = {
    name: wantDark ? "Crisp Light Alternative" : "High-Contrast Dark Alternative",
    rationale: `Contrasting ${wantDark ? "light" : "dark"} direction keeping WCAG AA contrast >= 4.5:1 across text pairs.`,
    patch: {
      designDna: {
        name: wantDark ? "AI Crisp Light" : "AI High-Contrast Dark",
        colors: altPalette,
        typography: { fontFamily: wantDark ? "Inter" : "IBM Plex Sans", monoFontFamily: wantDark ? "Red Hat Mono" : "IBM Plex Mono", baseSize: 16, headingWeight: 600 },
        radius: { sm: 4, default: 8, lg: 12 },
        shadow: { style: wantDark ? "low" : "medium" },
        density: "balanced",
      },
      layout: {
        ...DEFAULT_LAYOUT,
        ...(currentConfig.layout ?? {}),
        template: wantTopNav ? "dashboard" : "top-nav",
        gridColumns: 12,
      },
      components: {
        ...DEFAULT_COMPONENTS,
        ...(currentConfig.components ?? {}),
        buttonVariant: wantDark ? "solid" : "outline",
        inputStyle: wantDark ? "outlined" : "filled",
      },
      motion: structuredClone(MOTION_PRESETS.snappy),
    },
  };

  const variantC: AiVariant = {
    name: "Minimal Accessible Alternative",
    rationale: "Calm minimal surface with generous spacing, flat cards, clear focus ring, and subtle fade motion.",
    patch: {
      designDna: {
        name: "AI Calm Minimal",
        colors: LIGHT_PALETTES.teal,
        typography: { fontFamily: "Inter", monoFontFamily: "Red Hat Mono", baseSize: 16, headingWeight: 600 },
        radius: { sm: 4, default: 6, lg: 10 },
        shadow: { style: "none" },
        density: "comfortable",
      },
      components: {
        ...DEFAULT_COMPONENTS,
        ...(currentConfig.components ?? {}),
        buttonVariant: "soft",
        cardStyle: "bordered",
        states: { hover: "border", focusRingPx: 3, disabledOpacity: 0.5, loadingIndicator: "pulse" },
      },
      responsive: {
        ...DEFAULT_RESPONSIVE,
        ...(currentConfig.responsive ?? {}),
        typeScale: "fluid",
        spacingScale: "adaptive",
      },
      motion: structuredClone(MOTION_PRESETS.subtle),
    },
  };

  return [variantA, variantB, variantC].slice(0, count);
}
