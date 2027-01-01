"use client";
import { useState, type CSSProperties } from "react";
import { resolvePreviewFont } from "@/lib/fonts";
import { NAV_STYLE_LABELS, resolvedNavStyle, resolvedVisual } from "@/lib/visual-defaults";
import type { SkillConfig } from "@/lib/types";

export type PreviewFocus = "overview" | "components" | "layout" | "auth" | "motion" | "embeds";
export type PreviewTheme = "light" | "dark";
type Viewport = "mobile" | "tablet" | "desktop";
type ComponentState = "default" | "hover" | "focus" | "disabled" | "loading";

const SHADOW_MAP = {
  none: "none",
  low: "0 1px 3px rgba(15, 23, 42, 0.08)",
  medium: "0 4px 12px rgba(15, 23, 42, 0.14)",
};

const DENSITY_PAD = { compact: 10, balanced: 16, comfortable: 22 };
const BTN_PAD = { sm: "6px 12px", md: "10px 16px", lg: "12px 22px" };

export function LivePreview({
  config,
  focus: controlledFocus,
  onFocusChange,
  theme: controlledTheme,
  onThemeChange,
}: {
  config: SkillConfig;
  focus?: PreviewFocus;
  onFocusChange?: (f: PreviewFocus) => void;
  theme?: PreviewTheme;
  onThemeChange?: (t: PreviewTheme) => void;
}) {
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [internalTheme, setInternalTheme] = useState<PreviewTheme>("light");
  const [internalFocus, setInternalFocus] = useState<PreviewFocus>("overview");
  const [state, setState] = useState<ComponentState>("default");
  const [replayKey, setReplayKey] = useState(0);
  const [simulateReduced, setSimulateReduced] = useState(false);
  const [simulateFallback, setSimulateFallback] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const focus = controlledFocus ?? internalFocus;
  const setFocus = (next: PreviewFocus) => {
    setInternalFocus(next);
    onFocusChange?.(next);
  };
  const theme = controlledTheme ?? internalTheme;
  const setTheme = (next: PreviewTheme) => {
    setInternalTheme(next);
    onThemeChange?.(next);
  };

  const d = config.designDna;
  const v = resolvedVisual(config);
  const cmp = v.components;
  const layout = v.layout;
  const resp = v.responsive;

  const palette = theme === "dark"
    ? d.darkColors
      ? { ...d.darkColors, border: "#26344D" }
      : { canvas: "#0B1120", surface: "#131C2E", text: "#F1F5F9", secondary: "#94A3B8", border: "#26344D", primary: d.colors.primary, onPrimary: d.colors.onPrimary }
    : { canvas: d.colors.canvas, surface: d.colors.surface, text: d.colors.text, secondary: d.colors.secondary, border: "#CBD5E1", primary: d.colors.primary, onPrimary: d.colors.onPrimary };

  const basePad = DENSITY_PAD[d.density];
  const padPx = resp.spacingScale === "compact" ? Math.max(8, basePad - 4) : resp.spacingScale === "adaptive" && viewport === "mobile" ? Math.max(10, basePad - 4) : basePad;
  const pad = `${padPx}px`;
  const fontPx = resp.typeScale === "compact" ? Math.max(13, d.typography.baseSize - 1) : resp.typeScale === "fluid" && viewport === "mobile" ? Math.max(14, d.typography.baseSize - 1) : d.typography.baseSize;
  const frameMax = viewport === "mobile" ? "max-w-[375px]" : viewport === "tablet" ? "max-w-[768px]" : "max-w-full";

  const previewStyle = {
    "--pv-canvas": palette.canvas,
    "--pv-surface": palette.surface,
    "--pv-text": palette.text,
    "--pv-secondary": palette.secondary,
    "--pv-border": palette.border,
    "--pv-primary": palette.primary,
    "--pv-on-primary": palette.onPrimary,
    "--pv-radius-sm": `${d.radius.sm}px`,
    "--pv-radius": `${d.radius.default}px`,
    "--pv-radius-lg": `${d.radius.lg}px`,
    "--pv-shadow": SHADOW_MAP[d.shadow.style],
    "--pv-font": resolvePreviewFont(d.typography.fontFamily, "sans"),
    "--pv-mono": resolvePreviewFont(d.typography.monoFontFamily, "mono"),
    "--pv-size": `${fontPx}px`,
    "--pv-heading-weight": String(d.typography.headingWeight),
    "--pv-pad": pad,
    "--pv-focus-w": `${cmp.states.focusRingPx}px`,
    background: palette.canvas,
    color: palette.text,
    fontFamily: "var(--pv-font)",
    fontSize: "var(--pv-size)",
  } as CSSProperties;

  const isDisabled = state === "disabled";
  const isLoading = state === "loading";

  const primaryVariant: CSSProperties =
    cmp.buttonVariant === "outline"
      ? { background: "transparent", color: palette.primary, border: `1px solid ${palette.primary}` }
      : cmp.buttonVariant === "soft"
        ? { background: theme === "dark" ? "#1E293B" : "#E2E8F0", color: palette.primary, border: "1px solid transparent" }
        : cmp.buttonVariant === "ghost"
          ? { background: "transparent", color: palette.primary, border: "1px solid transparent" }
          : { background: palette.primary, color: palette.onPrimary, border: "1px solid transparent" };

  const primaryBorder =
    state === "hover" && cmp.states.hover === "border"
      ? `1px solid ${palette.text}`
      : primaryVariant.border;

  const btnStyle: CSSProperties = {
    ...primaryVariant,
    border: primaryBorder,
    borderRadius: "var(--pv-radius)",
    padding: BTN_PAD[cmp.buttonSize],
    fontWeight: 600,
    fontSize: cmp.buttonSize === "sm" ? "0.75em" : cmp.buttonSize === "lg" ? "0.95em" : "0.875em",
    opacity: isDisabled ? cmp.states.disabledOpacity : 1,
    filter: state === "hover" && cmp.states.hover === "darken" ? "brightness(0.9)" : undefined,
    transform: state === "hover" && cmp.states.hover === "lift" ? "translateY(-1px)" : undefined,
    boxShadow: state === "hover" && cmp.states.hover === "lift" ? "0 6px 16px rgba(15, 23, 42, 0.18)" : undefined,
    outline: state === "focus" ? `var(--pv-focus-w) solid ${palette.primary}` : undefined,
    outlineOffset: state === "focus" ? "2px" : undefined,
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  };

  const secondaryBtnStyle: CSSProperties = {
    background: palette.surface,
    color: palette.text,
    borderRadius: "var(--pv-radius)",
    padding: BTN_PAD[cmp.buttonSize],
    fontWeight: 600,
    fontSize: cmp.buttonSize === "sm" ? "0.75em" : cmp.buttonSize === "lg" ? "0.95em" : "0.875em",
    border: `1px solid ${state === "hover" ? palette.primary : palette.border}`,
    opacity: isDisabled ? cmp.states.disabledOpacity : 1,
    outline: state === "focus" ? `var(--pv-focus-w) solid ${palette.primary}` : undefined,
    outlineOffset: state === "focus" ? "2px" : undefined,
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  };

  const inputStyle: CSSProperties = {
    background: cmp.inputStyle === "filled" ? (theme === "dark" ? "#1E293B" : "#F1F5F9") : cmp.inputStyle === "underlined" ? "transparent" : palette.surface,
    color: palette.text,
    borderRadius: cmp.inputStyle === "underlined" ? "0px" : "var(--pv-radius-sm)",
    border: cmp.inputStyle === "underlined" ? "none" : `1px solid ${state === "hover" || state === "focus" ? palette.primary : palette.border}`,
    borderBottom: `1px solid ${state === "hover" || state === "focus" ? palette.primary : palette.border}`,
    padding: "9px 12px",
    fontSize: "0.875em",
    width: "100%",
    opacity: isDisabled ? cmp.states.disabledOpacity : 1,
    outline: state === "focus" ? `var(--pv-focus-w) solid ${palette.primary}` : undefined,
    outlineOffset: state === "focus" ? "1px" : undefined,
  };

  const cardStyle: CSSProperties = {
    background: palette.surface,
    borderRadius: "var(--pv-radius-lg)",
    border: cmp.cardStyle === "bordered" ? `1px solid ${palette.border}` : "1px solid transparent",
    boxShadow: cmp.cardStyle === "elevated" ? "0 6px 18px rgba(15, 23, 42, 0.14)" : cmp.cardStyle === "flat" ? "none" : "var(--pv-shadow)",
    padding: "var(--pv-pad)",
  };

  const hideSecondary = viewport === "mobile" && resp.hideSecondaryOnMobile;
  const twoColCards =
    viewport === "mobile"
      ? resp.mobileLayout === "compact-grid" && !hideSecondary
        ? "grid-cols-2"
        : "grid-cols-1"
      : hideSecondary
        ? "grid-cols-1"
        : "grid-cols-2";

  const navStyle = resolvedNavStyle(layout);
  const hasSidebar = navStyle === "sidebar-full" || navStyle === "sidebar-rail" || navStyle === "hybrid-top-sidebar";
  const isFullHeightSidebar = navStyle === "sidebar-full" || navStyle === "sidebar-rail";
  const canCollapse = navStyle === "sidebar-rail" || layout.collapsibleSidebar;
  const railActive = canCollapse && sidebarCollapsed;
  const isSplit = layout.template === "split";
  const layoutCardsCols =
    viewport === "mobile"
      ? resp.mobileLayout === "compact-grid"
        ? "grid-cols-2"
        : "grid-cols-1"
      : viewport === "tablet"
        ? "grid-cols-2"
        : layout.gridColumns === 4
          ? "grid-cols-2"
          : "grid-cols-3";

  const renderLoadingLabel = (label: string) => {
    if (!isLoading) return label;
    if (cmp.states.loadingIndicator === "spinner") {
      return (
        <>
          <span aria-hidden="true" className="inline-block size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
          Loading…
        </>
      );
    }
    if (cmp.states.loadingIndicator === "pulse") {
      return (
        <span data-loading-style="pulse" className="animate-pulse">
          Loading…
        </span>
      );
    }
    return <span data-loading-style="skeleton">Loading…</span>;
  };

  return (
    <section aria-label="Live preview" className="card flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Preview view">
          {([["overview", "Overview"], ["components", "Components"], ["layout", "Layout"], ["auth", "Auth UI"], ["motion", "Motion"], ["embeds", "Embeds"]] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={focus === key} className={`btn min-h-9 px-3 py-1 text-xs ${focus === key ? "btn-primary" : "btn-secondary"}`} onClick={() => setFocus(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          <div className="flex gap-1" role="group" aria-label="Preview viewport">
            {([["mobile", "Mobile"], ["tablet", "Tablet"], ["desktop", "Desktop"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={viewport === key} className={`btn min-h-9 px-3 py-1 text-xs ${viewport === key ? "btn-primary" : "btn-secondary"}`} onClick={() => setViewport(key)}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-1" role="group" aria-label="Preview theme">
            {([["light", "Light"], ["dark", "Dark"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={theme === key} className={`btn min-h-9 px-3 py-1 text-xs ${theme === key ? "btn-primary" : "btn-secondary"}`} onClick={() => setTheme(key)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Component state">
        <span className="mr-1 text-xs font-medium text-muted">State:</span>
        {(["default", "hover", "focus", "disabled", "loading"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={state === s} className={`rounded-full px-2.5 py-1 text-xs font-medium ${state === s ? "bg-primary text-white" : "bg-subtle text-muted hover:text-ink"}`} onClick={() => setState(s)}>
            {s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-line bg-subtle p-2 sm:p-4">
        <div style={previewStyle} className={`mx-auto w-full min-w-0 rounded-xl border p-4 transition-all ${frameMax}`}>
          {(focus === "overview" || focus === "components") && (
            <div className="flex flex-col gap-4">
              <div style={cardStyle} className="flex flex-col gap-2">
                <span style={{ fontFamily: "var(--pv-mono)", color: palette.secondary }} className="text-xs uppercase tracking-wide">
                  {d.name} · {viewport} · {theme} · ≤{resp.breakpoints.mobileMax}/{resp.breakpoints.tabletMax}/≥{resp.breakpoints.desktopMin}px
                </span>
                <h3 style={{ fontWeight: d.typography.headingWeight }} className="text-xl leading-tight">
                  {config.project.displayName}
                </h3>
                {isLoading && cmp.states.loadingIndicator === "skeleton" ? (
                  <div data-loading-style="skeleton" className="flex flex-col gap-2 py-1" aria-label="Skeleton loading preview">
                    <div style={{ background: palette.border, borderRadius: "var(--pv-radius-sm)" }} className="h-3 w-3/4 animate-pulse" />
                    <div style={{ background: palette.border, borderRadius: "var(--pv-radius-sm)" }} className="h-3 w-1/2 animate-pulse" />
                  </div>
                ) : (
                  <p style={{ color: palette.secondary }} className="text-sm">
                    {config.project.description || "Preview updates live from your canonical SkillConfig tokens."}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <span style={btnStyle}>{renderLoadingLabel("Primary Action")}</span>
                  <span style={secondaryBtnStyle}>{isLoading ? "Please wait" : "Secondary"}</span>
                </div>
              </div>

              <div className={`grid gap-3 ${twoColCards}`}>
                <div style={cardStyle} className="flex flex-col gap-2">
                  <label className="text-xs font-semibold">Sample Input ({cmp.inputStyle})</label>
                  <input readOnly disabled={isDisabled} value="Enterprise Workspace" style={inputStyle} aria-label="Preview sample input" />
                  <span style={{ color: palette.secondary }} className="text-xs">
                    btn:{cmp.buttonVariant}/{cmp.buttonSize} · card:{cmp.cardStyle}
                  </span>
                </div>
                {!hideSecondary && (
                  <div style={cardStyle} className="flex flex-col justify-between gap-2">
                    <span className="text-xs font-semibold">Spacing &amp; Shadow</span>
                    <div className="flex items-end gap-1.5" aria-hidden="true">
                      {d.spacing.scale.slice(0, 5).map((n) => (
                        <span key={n} style={{ width: Math.max(8, Math.min(32, n)), height: Math.max(8, Math.min(32, n)), background: palette.primary, borderRadius: "var(--pv-radius-sm)" }} className="inline-block opacity-85" />
                      ))}
                    </div>
                    <span style={{ fontFamily: "var(--pv-mono)", color: palette.secondary }} className="text-xs">
                      unit:{d.spacing.baseUnit}px · type:{resp.typeScale} · space:{resp.spacingScale}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {focus === "layout" && (() => {
            const navItems = ["Dashboard", "Projects", "Analytics", "Settings"];
            const renderSidebar = (compactRail: boolean) => (
              <aside
                aria-label="Preview left sidebar"
                style={{
                  background: palette.surface,
                  borderColor: palette.border,
                  borderRadius: "var(--pv-radius)",
                }}
                className="flex min-w-0 flex-col justify-between gap-3 border p-2 text-xs transition-all"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1 px-1 pb-1 border-b" style={{ borderColor: palette.border }}>
                    <span className="truncate font-semibold">{compactRail ? "SB" : "Brand"}</span>
                    {canCollapse && (
                      <button
                        type="button"
                        aria-label={railActive ? "Expand sidebar" : "Collapse sidebar"}
                        aria-expanded={!railActive}
                        onClick={() => setSidebarCollapsed((v) => !v)}
                        style={{ borderColor: palette.border }}
                        className="rounded border px-1.5 py-0.5 text-[10px] font-bold hover:opacity-80"
                      >
                        {railActive ? "»" : "«"}
                      </button>
                    )}
                  </div>
                  {navItems.map((item, idx) => (
                    <span
                      key={item}
                      title={item}
                      style={
                        idx === 0
                          ? { background: palette.primary, color: palette.onPrimary, borderRadius: "var(--pv-radius-sm)" }
                          : { color: palette.secondary }
                      }
                      className={`flex items-center gap-1.5 px-2 py-1 ${compactRail ? "justify-center" : ""}`}
                    >
                      <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full bg-current opacity-80" />
                      {!compactRail && <span className="truncate">{item}</span>}
                    </span>
                  ))}
                </div>
                <div className="border-t pt-1.5 px-1 text-[10px]" style={{ borderColor: palette.border, color: palette.secondary }}>
                  {compactRail ? "●" : `Sidebar ${layout.sidebarWidth}px`}
                </div>
              </aside>
            );

            const cardsGrid = (
              <div className={`grid min-w-0 gap-2 ${isSplit && viewport !== "mobile" ? "grid-cols-2" : layoutCardsCols}`}>
                {(isSplit ? ["Left Pane", "Right Pane"] : hideSecondary ? ["Primary Panel"] : ["Card A", "Card B", "Card C"]).map((label) => (
                  <div key={label} style={cardStyle} className="min-w-0 text-xs">
                    <p className="font-semibold">{label}</p>
                    <p style={{ color: palette.secondary }} className="mt-1 break-words">Grid {layout.gridColumns} cols · max {layout.containerMaxWidth}px</p>
                  </div>
                ))}
              </div>
            );

            const headerBar = (
              <div
                style={{
                  ...cardStyle,
                  minHeight: Math.min(56, layout.headerHeight),
                  padding: "10px 12px",
                }}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <strong style={{ fontWeight: d.typography.headingWeight }} className="text-sm">
                  {layout.template.toUpperCase()} Header
                </strong>
                <span style={{ color: palette.secondary, fontFamily: "var(--pv-mono)" }} className="text-[11px]">
                  {NAV_STYLE_LABELS[navStyle]} · {layout.headerHeight}px · {layout.stickyHeader ? "sticky" : "static"}
                </span>
              </div>
            );

            if (viewport === "mobile") {
              return (
                <div className="flex flex-col gap-3">
                  <div style={{ ...cardStyle, padding: "10px 12px" }} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {layout.mobileNav === "drawer" && (
                        <button
                          type="button"
                          aria-expanded={mobileDrawerOpen}
                          onClick={() => setMobileDrawerOpen((o) => !o)}
                          style={{ borderColor: palette.border, borderRadius: "var(--pv-radius-sm)" }}
                          className="border px-2 py-1 font-semibold"
                        >
                          Menu
                        </button>
                      )}
                      <strong className="text-sm">{layout.template.toUpperCase()}</strong>
                    </div>
                    <span style={{ color: palette.secondary }} className="text-[11px]">Mobile: {layout.mobileNav}</span>
                  </div>
                  {layout.mobileNav === "drawer" && mobileDrawerOpen && (
                    <div style={{ ...cardStyle, padding: "10px 12px" }} className="flex flex-wrap gap-1.5 text-xs">
                      {navItems.map((item, idx) => (
                        <span
                          key={item}
                          style={idx === 0 ? { background: palette.primary, color: palette.onPrimary, borderRadius: "var(--pv-radius-sm)" } : { borderColor: palette.border, borderRadius: "var(--pv-radius-sm)" }}
                          className="border px-2 py-1"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                  {layout.mobileNav === "top-menu" && (
                    <div style={{ ...cardStyle, padding: "8px 10px" }} className="flex gap-2 overflow-x-auto text-xs">
                      {navItems.map((item, idx) => (
                        <span key={item} className="shrink-0 font-medium" style={idx === 0 ? { color: palette.primary } : { color: palette.secondary }}>
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                  {cardsGrid}
                  {layout.mobileNav === "bottom-bar" && (
                    <nav aria-label="Preview bottom bar" style={{ ...cardStyle, padding: "8px 6px" }} className="grid grid-cols-4 gap-1 text-center text-[10px]">
                      {["Home", "Work", "Alerts", "Me"].map((item, idx) => (
                        <span key={item} style={idx === 0 ? { color: palette.primary, fontWeight: 700 } : { color: palette.secondary }}>
                          {item}
                        </span>
                      ))}
                    </nav>
                  )}
                </div>
              );
            }

            if (isFullHeightSidebar && hasSidebar) {
              return (
                <div
                  className="grid min-h-[210px] gap-3"
                  style={{ gridTemplateColumns: railActive ? "54px minmax(0, 1fr)" : "148px minmax(0, 1fr)" }}
                >
                  {renderSidebar(railActive)}
                  <div className="flex min-w-0 flex-col gap-3">
                    {headerBar}
                    {cardsGrid}
                  </div>
                </div>
              );
            }

            if (navStyle === "hybrid-top-sidebar" && hasSidebar) {
              return (
                <div className="flex flex-col gap-3">
                  <div style={{ ...cardStyle, padding: "10px 12px" }} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm">{layout.template.toUpperCase()}</strong>
                      <span style={{ borderColor: palette.border, color: palette.secondary, borderRadius: "var(--pv-radius-sm)" }} className="border px-2 py-0.5 text-[11px]">
                        Search…
                      </span>
                    </div>
                    <span style={{ color: palette.secondary, fontFamily: "var(--pv-mono)" }} className="text-[11px]">
                      {NAV_STYLE_LABELS[navStyle]} · {layout.headerHeight}px
                    </span>
                  </div>
                  <div
                    className="grid min-h-[160px] gap-3"
                    style={{ gridTemplateColumns: railActive ? "54px minmax(0, 1fr)" : "140px minmax(0, 1fr)" }}
                  >
                    {renderSidebar(railActive)}
                    {cardsGrid}
                  </div>
                </div>
              );
            }

            if (navStyle === "floating-pill") {
              return (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-center">
                    <nav
                      aria-label="Preview floating navbar"
                      style={{
                        background: palette.surface,
                        borderColor: palette.border,
                        boxShadow: "0 8px 20px rgba(15, 23, 42, 0.12)",
                      }}
                      className="flex flex-wrap items-center gap-3 rounded-full border px-4 py-2 text-xs"
                    >
                      <strong>{layout.template.toUpperCase()}</strong>
                      <span style={{ color: palette.secondary }}>Features</span>
                      <span style={{ color: palette.secondary }}>Pricing</span>
                      <span style={{ color: palette.secondary }}>Docs</span>
                      <span style={{ background: palette.primary, color: palette.onPrimary }} className="rounded-full px-2.5 py-0.5 font-semibold">
                        Get Started
                      </span>
                    </nav>
                  </div>
                  {cardsGrid}
                </div>
              );
            }

            return (
              <div className="flex flex-col gap-3">
                <nav
                  aria-label="Preview top navbar"
                  style={{ ...cardStyle, padding: "10px 14px" }}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <strong className="text-sm">{layout.template.toUpperCase()}</strong>
                    <span style={{ color: palette.primary, fontWeight: 600 }}>Overview</span>
                    <span style={{ color: palette.secondary }}>Projects</span>
                    <span style={{ color: palette.secondary }}>Reports</span>
                  </div>
                  <span style={{ background: palette.primary, color: palette.onPrimary, borderRadius: "var(--pv-radius-sm)" }} className="px-2.5 py-1 font-semibold">
                    New Action
                  </span>
                </nav>
                {cardsGrid}
              </div>
            );
          })()}

          {focus === "auth" && (() => {
            const auth = v.authUi;
            const justify = auth.formPosition === "left" ? "justify-start" : auth.formPosition === "right" ? "justify-end" : "justify-center";
            const authBg: CSSProperties =
              auth.background === "subtle-grid"
                ? { backgroundImage: `radial-gradient(${palette.border} 1px, transparent 1px)`, backgroundSize: "14px 14px" }
                : auth.background === "split-brand"
                  ? { borderTop: `4px solid ${palette.primary}` }
                  : {};
            const authInputStyle: CSSProperties = {
              ...inputStyle,
              borderRadius: "var(--pv-radius-sm)",
              border: `1px solid ${state === "hover" || state === "focus" ? palette.primary : palette.border}`,
              background: auth.inputStyle === "filled" ? (theme === "dark" ? "#1E293B" : "#F1F5F9") : palette.surface,
            };
            const authCardStyle: CSSProperties = {
              ...cardStyle,
              maxWidth: auth.cardWidth,
              border: auth.template === "minimal" ? "1px solid transparent" : cardStyle.border,
              boxShadow: auth.template === "minimal" ? "none" : cardStyle.boxShadow,
            };
            const title =
              auth.template === "register" ? "Create account"
                : auth.template === "forgot-password" ? "Reset password"
                  : auth.template === "otp" ? "Verify code"
                    : "Sign in";
            const cta =
              auth.template === "register" ? "Create account"
                : auth.template === "forgot-password" ? "Send reset link"
                  : auth.template === "otp" ? "Verify code"
                    : "Sign in";
            const authLoading = isLoading ? (
              auth.loadingStyle === "button-spinner" ? (
                <>
                  <span aria-hidden="true" className="inline-block size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Submitting…
                </>
              ) : (
                "Submitting…"
              )
            ) : cta;

            const formCard = (
              <div style={authCardStyle} className="flex w-full min-w-0 flex-col gap-3">
                <div>
                  <span style={{ color: palette.primary }} className="text-xs font-semibold uppercase tracking-wide">
                    {auth.template} · UI preview only
                  </span>
                  <h3 style={{ fontWeight: d.typography.headingWeight }} className="mt-1 text-lg">{title}</h3>
                  <p style={{ color: palette.secondary }} className="text-xs">Matches your active Design DNA tokens.</p>
                </div>
                {auth.validationStyle === "summary" && (
                  <div style={{ borderColor: palette.primary, background: theme === "dark" ? "#1E293B" : "#EFF6FF", color: palette.text, borderRadius: "var(--pv-radius-sm)" }} className="border px-2.5 py-1.5 text-xs">
                    Validation summary preview: check required fields.
                  </div>
                )}
                {auth.template === "enterprise" && (
                  <span style={{ ...secondaryBtnStyle, justifyContent: "center" }} className="w-full text-xs">
                    Continue with SSO
                  </span>
                )}
                {auth.template === "register" && (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold">Full name</label>
                    <input readOnly disabled={isDisabled} value="Ari Pratama" style={authInputStyle} aria-label="Preview auth name" />
                  </div>
                )}
                {auth.template === "otp" ? (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold">6-digit code</label>
                    <input readOnly disabled={isDisabled} value="482910" style={{ ...authInputStyle, fontFamily: "var(--pv-mono)", letterSpacing: "0.2em" }} aria-label="Preview auth OTP" />
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold">Email</label>
                    <input readOnly disabled={isDisabled} value="designer@example.com" style={authInputStyle} aria-label="Preview auth email" />
                    {auth.validationStyle === "inline" && (
                      <span style={{ color: palette.secondary }} className="text-[11px]">Inline validation message sits under the field.</span>
                    )}
                  </div>
                )}
                {(auth.template !== "forgot-password" && auth.template !== "otp") && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold">Password</label>
                      {auth.showPasswordToggle && (
                        <span style={{ color: palette.primary }} className="text-[11px] font-medium">Show</span>
                      )}
                    </div>
                    <input readOnly type="password" disabled={isDisabled} value="••••••••••" style={authInputStyle} aria-label="Preview auth password" />
                  </div>
                )}
                <div className="flex">
                  <span style={{ ...btnStyle, justifyContent: "center", width: auth.buttonStyle === "full-width" ? "100%" : "auto", opacity: isLoading && auth.loadingStyle === "disabled-label" ? cmp.states.disabledOpacity : btnStyle.opacity }}>
                    {authLoading}
                  </span>
                </div>
              </div>
            );

            return (
              <div style={authBg} className={`flex w-full rounded-lg p-3 sm:p-4 ${justify}`}>
                {auth.template === "split-screen" ? (
                  <div className={`grid w-full min-w-0 gap-3 ${viewport === "mobile" ? "grid-cols-1" : "grid-cols-2"}`}>
                    <div style={{ background: palette.primary, color: palette.onPrimary, borderRadius: "var(--pv-radius-lg)" }} className="flex flex-col justify-between gap-2 p-4">
                      <span className="text-xs font-semibold uppercase tracking-wide">Brand panel</span>
                      <p style={{ fontWeight: d.typography.headingWeight }} className="text-base">{config.project.displayName}</p>
                      <p className="text-xs opacity-85">Split-screen authentication layout ({auth.background}).</p>
                    </div>
                    <div className="flex min-w-0 items-center justify-center">{formCard}</div>
                  </div>
                ) : (
                  formCard
                )}
              </div>
            );
          })()}

          {focus === "motion" && (() => {
            const motion = v.motion;
            const effectiveMs = simulateReduced && motion.reducedMotion !== "fade-only" ? 0 : motion.durationMs;
            const hoverStyle: CSSProperties =
              state === "hover" && !simulateReduced
                ? motion.hoverAnimation === "lift"
                  ? { transform: "translateY(-4px)" }
                  : motion.hoverAnimation === "scale"
                    ? { transform: "scale(1.03)" }
                    : motion.hoverAnimation === "color-shift"
                      ? { borderColor: palette.primary }
                      : {}
                : {};
            return (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-xs" onClick={() => setReplayKey((k) => k + 1)}>
                    Replay Motion
                  </button>
                  <button
                    type="button"
                    aria-pressed={simulateReduced}
                    className={`btn min-h-9 px-3 py-1 text-xs ${simulateReduced ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setSimulateReduced((r) => !r)}
                  >
                    Simulate reduced-motion
                  </button>
                </div>
                <div
                  key={replayKey}
                  style={{
                    ...cardStyle,
                    ...hoverStyle,
                    transitionProperty: motion.transitionProperties.length ? motion.transitionProperties.join(", ") : "none",
                    transitionDuration: `${effectiveMs}ms`,
                    transitionTimingFunction: motion.easing,
                  }}
                  className="flex flex-col gap-2"
                >
                  <span style={{ color: palette.primary, fontFamily: "var(--pv-mono)" }} className="text-xs uppercase">
                    preset:{motion.preset} · {effectiveMs}ms · {motion.easing}
                  </span>
                  <h3 style={{ fontWeight: d.typography.headingWeight }} className="text-lg">
                    Motion preview card
                  </h3>
                  <p style={{ color: palette.secondary }} className="text-xs">
                    Page transition: <strong>{motion.pageTransition}</strong> · Hover: <strong>{motion.hoverAnimation}</strong> · Loading: <strong>{motion.loadingAnimation}</strong>
                  </p>
                  <p style={{ color: palette.secondary }} className="text-xs">
                    Reduced-motion: <strong>{motion.reducedMotion}</strong> ({simulateReduced ? "simulated ON" : "normal"})
                  </p>
                </div>
              </div>
            );
          })()}

          {focus === "embeds" && (() => {
            const emb = v.embeds;
            const ratioStyle: CSSProperties =
              emb.aspectRatio === "16:9" ? { aspectRatio: "16 / 9" }
                : emb.aspectRatio === "4:3" ? { aspectRatio: "4 / 3" }
                  : emb.aspectRatio === "1:1" ? { aspectRatio: "1 / 1" }
                    : { minHeight: 160 };
            return (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span style={{ color: palette.secondary, fontFamily: "var(--pv-mono)" }} className="text-xs">
                    SIMULATION ONLY · no external iframe loaded
                  </span>
                  <button
                    type="button"
                    aria-pressed={simulateFallback}
                    className={`btn min-h-9 px-3 py-1 text-xs ${simulateFallback ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setSimulateFallback((f) => !f)}
                  >
                    Simulate fallback
                  </button>
                </div>
                <div
                  style={{
                    ...cardStyle,
                    ...ratioStyle,
                    maxWidth: emb.responsive ? emb.maxWidthPx : Math.min(emb.maxWidthPx, 480),
                  }}
                  className="mx-auto flex w-full min-w-0 flex-col items-center justify-center gap-2 text-center"
                >
                  {simulateFallback ? (
                    <>
                      <span style={{ color: palette.primary }} className="text-xs font-semibold uppercase">Fallback active</span>
                      <p className="max-w-md text-sm">{emb.fallbackText}</p>
                    </>
                  ) : (
                    <>
                      <span style={{ fontFamily: "var(--pv-mono)", color: palette.primary }} className="text-xs uppercase">
                        {emb.contentType} · {emb.aspectRatio} · loading:{emb.loading}
                      </span>
                      <p style={{ color: palette.secondary }} className="text-xs">
                        Max width: {emb.maxWidthPx}px · Responsive: {emb.responsive ? "yes" : "no"}
                      </p>
                      <div className="flex flex-wrap justify-center gap-1 pt-1">
                        {emb.sandbox.map((flag) => (
                          <span key={flag} style={{ borderColor: palette.border, borderRadius: "var(--pv-radius-sm)" }} className="border px-2 py-0.5 font-mono text-[11px]">
                            {flag}
                          </span>
                        ))}
                      </div>
                      <p style={{ color: palette.secondary }} className="max-w-full break-all font-mono text-[11px]">
                        Origins: {emb.allowedOrigins.length ? emb.allowedOrigins.join(", ") : "none allowlisted"}
                      </p>
                    </>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      <p className="text-xs text-muted">
        Deterministic React preview driven by your canonical configuration schema. No untrusted code or HTML is executed.
      </p>
    </section>
  );
}
