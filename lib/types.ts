export type BuilderType = "frontend" | "testing";
export type TestingProfileId = "fullstack-web" | "api-backend" | "lightweight";
export type TestingSecurityCheck = "auth-rls" | "input-validation" | "xss-csrf" | "secret-hygiene";
export type TestingCiGate = "typecheck" | "lint" | "unit" | "e2e" | "build";

export type TestingConfig = {
  profile: TestingProfileId;
  unitFramework: "vitest" | "jest" | "pytest" | "go-test";
  e2eFramework: "playwright" | "cypress" | "none";
  apiTool: "fetch-supertest" | "httpx-pytest" | "supabase-live" | "none";
  strictness: "light" | "balanced" | "strict";
  coverageTarget: number;
  pyramid: { unitPct: number; integrationPct: number; e2ePct: number };
  mockingPolicy: "minimal-boundaries" | "mock-external-only" | "strict-isolation";
  dataIsolation: "isolated-cleanup" | "transactional-rollback" | "ephemeral-seed";
  antiFlaky: boolean;
  requireRealRun: boolean;
  securityChecks: TestingSecurityCheck[];
  ciGate: TestingCiGate[];
};

export type Colors = { canvas: string; surface: string; primary: string; onPrimary: string; secondary: string; text: string };
export type DesignDna = {
  name: string;
  sourceDnaId?: string;
  sourceDnaVersion?: number;
  colors: Colors;
  darkColors?: Colors;
  typography: { fontFamily: string; monoFontFamily: string; baseSize: number; headingWeight: number };
  spacing: { baseUnit: number; scale: number[] };
  radius: { sm: number; default: number; lg: number };
  shadow: { style: "none" | "low" | "medium" };
  density: "compact" | "balanced" | "comfortable";
  motion?: { duration?: number; easing?: string };
};
export type Rules = {
  stack: string[];
  guardrails: string[];
  components: string[];
  workflow: string[];
  accessibility: { level: "WCAG 2.2 AA"; rules: string[] };
};
export type NavStyle = "sidebar-full" | "sidebar-rail" | "hybrid-top-sidebar" | "top-bar" | "floating-pill";
export type LayoutConfig = {
  template: "dashboard" | "sidebar" | "top-nav" | "split" | "full-width" | "centered" | "landing";
  navStyle?: NavStyle;
  sidebarWidth: number;
  headerHeight: number;
  containerMaxWidth: number;
  gridColumns: 4 | 8 | 12;
  stickyHeader: boolean;
  collapsibleSidebar: boolean;
  mobileNav: "drawer" | "bottom-bar" | "top-menu";
};
export type ComponentsConfig = {
  buttonVariant: "solid" | "outline" | "soft" | "ghost";
  buttonSize: "sm" | "md" | "lg";
  inputStyle: "outlined" | "filled" | "underlined";
  cardStyle: "bordered" | "elevated" | "flat";
  states: {
    hover: "darken" | "lift" | "border";
    focusRingPx: number;
    disabledOpacity: number;
    loadingIndicator: "spinner" | "skeleton" | "pulse";
  };
};
export type ResponsiveConfig = {
  breakpoints: { mobileMax: number; tabletMax: number; desktopMin: number };
  mobileLayout: "stack" | "compact-grid";
  tabletLayout: "two-column" | "collapsible-sidebar";
  desktopLayout: "sidebar-grid" | "top-nav-grid";
  typeScale: "compact" | "fluid" | "fixed";
  spacingScale: "compact" | "adaptive" | "fixed";
  hideSecondaryOnMobile: boolean;
};
export type AuthUiConfig = {
  template: "centered" | "split-screen" | "minimal" | "enterprise" | "mobile" | "register" | "forgot-password" | "otp";
  formPosition: "center" | "left" | "right";
  cardWidth: number;
  background: "solid" | "subtle-grid" | "split-brand";
  inputStyle: "outlined" | "filled";
  buttonStyle: "full-width" | "auto";
  showPasswordToggle: boolean;
  validationStyle: "inline" | "summary";
  loadingStyle: "button-spinner" | "disabled-label";
};
export type MotionConfig = {
  preset: "none" | "subtle" | "snappy" | "expressive";
  durationMs: number;
  easing: "linear" | "ease-out" | "ease-in-out" | "cubic-bezier(0.22,1,0.36,1)";
  transitionProperties: ("opacity" | "transform" | "colors" | "shadow" | "border-color")[];
  hoverAnimation: "none" | "lift" | "scale" | "color-shift";
  pageTransition: "none" | "fade" | "slide-up";
  loadingAnimation: "spinner" | "skeleton" | "pulse" | "none";
  reducedMotion: "disable" | "fade-only" | "instant";
};
export type EmbedsConfig = {
  contentType: "iframe" | "video" | "dashboard" | "map" | "widget" | "document";
  aspectRatio: "16:9" | "4:3" | "1:1" | "auto";
  maxWidthPx: number;
  responsive: boolean;
  loading: "lazy" | "eager";
  sandbox: ("allow-scripts" | "allow-forms" | "allow-popups" | "allow-same-origin" | "allow-presentation")[];
  allowedOrigins: string[];
  fallbackText: string;
};
export type ProjectMeta = {
  displayName: string;
  slug: string;
  description: string;
  category: string;
  tags?: string[];
  version: string;
  targetAgent: "antigravity";
  builderType?: BuilderType;
  builderMode: "guided" | "visual" | "ai";
  startMode: "blank" | "preset";
};
export type SkillConfig = {
  schemaVersion: "1";
  project: ProjectMeta;
  designDna: DesignDna;
  rules: Rules;
  layout?: LayoutConfig;
  components?: ComponentsConfig;
  responsive?: ResponsiveConfig;
  authUi?: AuthUiConfig;
  motion?: MotionConfig;
  embeds?: EmbedsConfig;
  testing?: TestingConfig;
};
export type FileMap = Record<string, string>;
export type Finding = {
  ruleId: string;
  title: string;
  severity: "error" | "warning";
  passed: boolean;
  message: string;
  fix: string;
  file?: string;
  line?: number;
};
export type Report = { id: string; revision: number; errors: number; warnings: number; findings: Finding[]; created_at: string };
export type ProjectRow = {
  id: string;
  display_name: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  version: string;
  status: "draft" | "validated" | "exported" | "archived";
  revision: number;
  last_exported_revision?: number | null;
  export_outdated?: boolean;
  created_at: string;
  updated_at: string;
};
export type FileRow = { project_id: string; path: string; generated_content: string; content: string; updated_at: string };
export type ExportRow = {
  id: string;
  project_id: string;
  report_id: string;
  revision: number;
  version: string;
  files: { path: string; content: string; sha256: string; bytes: number }[];
  zip_sha256: string;
  zip_bytes: number;
  created_at: string;
};
export type SnapshotFile = { path: string; generated_content: string; content: string };
export type SnapshotSource = "manual" | "export" | "pre-restore";
export type SnapshotRow = {
  id: string;
  project_id: string;
  revision: number;
  version: string;
  label: string;
  source: SnapshotSource;
  config: SkillConfig;
  files: SnapshotFile[];
  created_at: string;
};
export type ProjectDetail = {
  project: ProjectRow;
  config: SkillConfig;
  files: FileRow[];
  report: Report | null;
  stale: boolean;
  lastExport: Omit<ExportRow, "files"> | null;
};
export type DnaEntry = { id: string; builtin: boolean; version: number; description: string; tokens: DesignDna };

export type AiProviderId = "builtin" | "gemini" | "openai" | "openrouter" | "groq";
export type AiExternalProviderId = Exclude<AiProviderId, "builtin">;
export type AiKeySource = "builtin" | "db" | "env" | "none";
export type AiProposalMode = "generate" | "refine" | "image";
export type AiProposalStatus = "pending" | "approved" | "rejected";

export type AiProviderSettingsRow = {
  id: "default";
  active_provider: AiProviderId;
  model: string;
  default_variants: number;
  max_requests_per_hour: number;
  updated_at?: string;
};

export type AiProviderKeyRow = {
  provider: AiExternalProviderId;
  encrypted_key: string;
  key_hint: string;
  updated_at?: string;
};

export type AiProviderStatus = {
  id: AiProviderId;
  label: string;
  envVar: string | null;
  configured: boolean;
  source: AiKeySource;
  keyHint: string | null;
  keyUrl: string | null;
  keyNote: string | null;
  models: string[];
  description: string;
};

export type AiVariantPatch = {
  designDna?: Partial<DesignDna>;
  layout?: Partial<LayoutConfig>;
  components?: Partial<ComponentsConfig>;
  responsive?: Partial<ResponsiveConfig>;
  authUi?: Partial<AuthUiConfig>;
  motion?: Partial<MotionConfig>;
};

export type AiVariant = {
  name: string;
  rationale: string;
  patch: AiVariantPatch;
};

export type AiImageMeta = {
  mime: "image/png" | "image/jpeg" | "image/webp";
  bytes: number;
  dominantHex?: string;
};

export type AiProposalRow = {
  id: string;
  project_id: string;
  mode: AiProposalMode;
  provider: AiProviderId;
  model: string;
  prompt: string;
  image_meta: AiImageMeta | null;
  variants: AiVariant[];
  status: AiProposalStatus;
  applied_variant_index: number | null;
  created_at: string;
};
