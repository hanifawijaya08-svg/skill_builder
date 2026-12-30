import type { AuthUiConfig, ComponentsConfig, EmbedsConfig, LayoutConfig, MotionConfig, ResponsiveConfig, SkillConfig } from "./types";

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
