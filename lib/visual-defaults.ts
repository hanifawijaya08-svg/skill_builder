import type { AuthUiConfig, ComponentsConfig, LayoutConfig, ResponsiveConfig, SkillConfig } from "./types";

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

export function resolvedVisual(config: SkillConfig) {
  return {
    layout: config.layout ?? DEFAULT_LAYOUT,
    components: config.components ?? DEFAULT_COMPONENTS,
    responsive: config.responsive ?? DEFAULT_RESPONSIVE,
    authUi: config.authUi ?? DEFAULT_AUTH_UI,
  };
}
