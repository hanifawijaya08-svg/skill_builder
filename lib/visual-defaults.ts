import type { AuthUiConfig, ComponentsConfig, EmbedsConfig, LayoutConfig, MotionConfig, NavStyle, ResponsiveConfig, SkillConfig } from "./types";

export const DEFAULT_LAYOUT: LayoutConfig = {
  template: "dashboard",
  sidebarWidth: 248,
  headerHeight: 64,
  containerMaxWidth: 1200,
  gridColumns: 12,
  stickyHeader: true,
  collapsibleSidebar: true,
  mobileNav: "drawer",
};

export const NAV_STYLE_LABELS: Record<NavStyle, string> = {
  "sidebar-full": "Full-height left sidebar",
  "sidebar-rail": "Collapsible icon rail",
  "hybrid-top-sidebar": "Hybrid top + left sidebar",
  "top-bar": "Clean top navbar",
  "floating-pill": "Floating pill navbar",
};

export function resolvedNavStyle(layout: LayoutConfig): NavStyle {
  if (layout.navStyle) return layout.navStyle;
  if (layout.template === "sidebar") return layout.collapsibleSidebar ? "sidebar-rail" : "sidebar-full";
  if (layout.template === "dashboard") return "hybrid-top-sidebar";
  if (layout.template === "landing") return "floating-pill";
  return "top-bar";
}

export function defaultNavStyleForTemplate(template: LayoutConfig["template"]): NavStyle {
  if (template === "sidebar") return "sidebar-full";
  if (template === "dashboard") return "hybrid-top-sidebar";
  if (template === "landing") return "floating-pill";
  return "top-bar";
}

export const LAYOUT_NAV_PRESETS: {
  id: string;
  label: string;
  summary: string;
  sketch: "sidebar-full" | "sidebar-rail" | "hybrid" | "top-bar" | "floating-pill" | "split";
  patch: Partial<LayoutConfig>;
}[] = [
  {
    id: "preset-sidebar-full",
    label: "Full-Height Left Sidebar",
    summary: "Classic fixed sidebar from top to bottom",
    sketch: "sidebar-full",
    patch: { template: "sidebar", navStyle: "sidebar-full", sidebarWidth: 248, collapsibleSidebar: false, stickyHeader: true },
  },
  {
    id: "preset-sidebar-rail",
    label: "Collapsible Icon Rail",
    summary: "Sidebar toggles into a narrow icon bar",
    sketch: "sidebar-rail",
    patch: { template: "sidebar", navStyle: "sidebar-rail", sidebarWidth: 240, collapsibleSidebar: true, stickyHeader: true },
  },
  {
    id: "preset-hybrid",
    label: "Hybrid Top + Sidebar",
    summary: "Full top header paired with left navigation",
    sketch: "hybrid",
    patch: { template: "dashboard", navStyle: "hybrid-top-sidebar", sidebarWidth: 248, collapsibleSidebar: true, stickyHeader: true },
  },
  {
    id: "preset-top-bar",
    label: "Clean Top Navbar",
    summary: "Horizontal menu bar with full-width canvas",
    sketch: "top-bar",
    patch: { template: "top-nav", navStyle: "top-bar", collapsibleSidebar: false, stickyHeader: true },
  },
  {
    id: "preset-floating-pill",
    label: "Floating Pill Navbar",
    summary: "Elevated rounded navbar for modern sites",
    sketch: "floating-pill",
    patch: { template: "landing", navStyle: "floating-pill", collapsibleSidebar: false, stickyHeader: true },
  },
  {
    id: "preset-split",
    label: "Split Workspace",
    summary: "Dual side-by-side editor & preview panes",
    sketch: "split",
    patch: { template: "split", navStyle: "top-bar", collapsibleSidebar: false, stickyHeader: true },
  },
];

export const DEFAULT_COMPONENTS: ComponentsConfig = {
  buttonVariant: "solid",
  buttonSize: "md",
  inputStyle: "outlined",
  cardStyle: "bordered",
  states: {
    hover: "darken",
    focusRingPx: 2,
    disabledOpacity: 0.5,
    loadingIndicator: "spinner",
  },
};

export const DEFAULT_RESPONSIVE: ResponsiveConfig = {
  breakpoints: { mobileMax: 639, tabletMax: 1023, desktopMin: 1024 },
  mobileLayout: "stack",
  tabletLayout: "collapsible-sidebar",
  desktopLayout: "sidebar-grid",
  typeScale: "fluid",
  spacingScale: "adaptive",
  hideSecondaryOnMobile: false,
};

export const DEFAULT_AUTH_UI: AuthUiConfig = {
  template: "centered",
  formPosition: "center",
  cardWidth: 420,
  background: "solid",
  inputStyle: "outlined",
  buttonStyle: "full-width",
  showPasswordToggle: true,
  validationStyle: "inline",
  loadingStyle: "button-spinner",
};

export const MOTION_PRESETS: Record<MotionConfig["preset"], MotionConfig> = {
  none: {
    preset: "none",
    durationMs: 0,
    easing: "linear",
    transitionProperties: [],
    hoverAnimation: "none",
    pageTransition: "none",
    loadingAnimation: "none",
    reducedMotion: "instant",
  },
  subtle: {
    preset: "subtle",
    durationMs: 200,
    easing: "ease-out",
    transitionProperties: ["opacity", "colors"],
    hoverAnimation: "color-shift",
    pageTransition: "fade",
    loadingAnimation: "spinner",
    reducedMotion: "fade-only",
  },
  snappy: {
    preset: "snappy",
    durationMs: 140,
    easing: "cubic-bezier(0.22,1,0.36,1)",
    transitionProperties: ["opacity", "transform", "colors"],
    hoverAnimation: "lift",
    pageTransition: "fade",
    loadingAnimation: "skeleton",
    reducedMotion: "disable",
  },
  expressive: {
    preset: "expressive",
    durationMs: 320,
    easing: "ease-in-out",
    transitionProperties: ["opacity", "transform", "colors", "shadow"],
    hoverAnimation: "scale",
    pageTransition: "slide-up",
    loadingAnimation: "pulse",
    reducedMotion: "fade-only",
  },
};

export const DEFAULT_MOTION: MotionConfig = MOTION_PRESETS.subtle;

export const DEFAULT_EMBEDS: EmbedsConfig = {
  contentType: "iframe",
  aspectRatio: "16:9",
  maxWidthPx: 960,
  responsive: true,
  loading: "lazy",
  sandbox: ["allow-scripts", "allow-popups"],
  allowedOrigins: [],
  fallbackText: "Embedded content is unavailable. Open the source link directly.",
};

export function resolvedVisual(config: SkillConfig) {
  return {
    layout: config.layout ?? DEFAULT_LAYOUT,
    components: config.components ?? DEFAULT_COMPONENTS,
    responsive: config.responsive ?? DEFAULT_RESPONSIVE,
    authUi: config.authUi ?? DEFAULT_AUTH_UI,
    motion: config.motion ?? DEFAULT_MOTION,
    embeds: config.embeds ?? DEFAULT_EMBEDS,
  };
}
