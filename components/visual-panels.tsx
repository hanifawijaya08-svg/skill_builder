"use client";
import { useState } from "react";
import { Alert, Badge, Field } from "@/components/ui";
import { HTTPS_ORIGIN_RE } from "@/lib/schema";
import type { AuthUiConfig, ComponentsConfig, EmbedsConfig, LayoutConfig, MotionConfig, NavStyle, ResponsiveConfig } from "@/lib/types";
import {
  DEFAULT_AUTH_UI,
  DEFAULT_COMPONENTS,
  DEFAULT_EMBEDS,
  DEFAULT_LAYOUT,
  DEFAULT_MOTION,
  DEFAULT_RESPONSIVE,
  defaultNavStyleForTemplate,
  LAYOUT_NAV_PRESETS,
  MOTION_PRESETS,
  NAV_STYLE_LABELS,
  resolvedNavStyle,
} from "@/lib/visual-defaults";

function NavSketch({ kind }: { kind: "sidebar-full" | "sidebar-rail" | "hybrid" | "top-bar" | "floating-pill" | "split" }) {
  if (kind === "sidebar-full") {
    return (
      <span aria-hidden="true" className="grid h-10 w-full grid-cols-[18px_1fr] gap-1 rounded-md border border-line bg-subtle p-1">
        <span className="rounded-sm bg-primary/80" />
        <span className="flex flex-col gap-1">
          <span className="h-2 rounded-sm bg-field/40" />
          <span className="flex-1 rounded-sm bg-surface" />
        </span>
      </span>
    );
  }
  if (kind === "sidebar-rail") {
    return (
      <span aria-hidden="true" className="grid h-10 w-full grid-cols-[10px_1fr] gap-1 rounded-md border border-line bg-subtle p-1">
        <span className="flex flex-col gap-0.5 rounded-sm bg-primary/80 p-0.5">
          <span className="h-1 rounded-full bg-white/80" />
          <span className="h-1 rounded-full bg-white/50" />
        </span>
        <span className="flex flex-col gap-1">
          <span className="h-2 rounded-sm bg-field/40" />
          <span className="flex-1 rounded-sm bg-surface" />
        </span>
      </span>
    );
  }
  if (kind === "hybrid") {
    return (
      <span aria-hidden="true" className="flex h-10 w-full flex-col gap-1 rounded-md border border-line bg-subtle p-1">
        <span className="h-2 w-full rounded-sm bg-primary/80" />
        <span className="grid flex-1 grid-cols-[16px_1fr] gap-1">
          <span className="rounded-sm bg-primary/40" />
          <span className="rounded-sm bg-surface" />
        </span>
      </span>
    );
  }
  if (kind === "floating-pill") {
    return (
      <span aria-hidden="true" className="flex h-10 w-full flex-col items-center gap-1 rounded-md border border-line bg-subtle p-1">
        <span className="h-2.5 w-3/4 rounded-full bg-primary/80" />
        <span className="w-full flex-1 rounded-sm bg-surface" />
      </span>
    );
  }
  if (kind === "split") {
    return (
      <span aria-hidden="true" className="flex h-10 w-full flex-col gap-1 rounded-md border border-line bg-subtle p-1">
        <span className="h-2 w-full rounded-sm bg-field/40" />
        <span className="grid flex-1 grid-cols-2 gap-1">
          <span className="rounded-sm bg-surface" />
          <span className="rounded-sm bg-primary/25" />
        </span>
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex h-10 w-full flex-col gap-1 rounded-md border border-line bg-subtle p-1">
      <span className="h-2.5 w-full rounded-sm bg-primary/80" />
      <span className="flex-1 rounded-sm bg-surface" />
    </span>
  );
}

function BoundedNumber({
  label,
  value,
  min,
  max,
  step = 1,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Field label={label} hint={`${min}–${max}`}>
      {(props) => (
        <input
          {...props}
          type="number"
          min={min}
          max={max}
          step={step}
          className="input"
          value={draft ?? String(value)}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            if (!raw.trim()) return;
            const n = Number(raw);
            if (Number.isInteger(n) && n >= min && n <= max) onCommit(n);
          }}
          onBlur={() => setDraft(null)}
        />
      )}
    </Field>
  );
}

export function LayoutPanel({
  value,
  isConfigured,
  onChange,
}: {
  value: LayoutConfig;
  isConfigured: boolean;
  onChange: (next: LayoutConfig) => void;
}) {
  const patch = (partial: Partial<LayoutConfig>) => onChange({ ...value, ...partial });
  const activeNav = resolvedNavStyle(value);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Layout Designer</h2>
        <Badge tone={isConfigured ? "success" : "neutral"}>{isConfigured ? "Active" : "Defaults"}</Badge>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Layout &amp; Navbar Presets (1-Click)</p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Layout and navbar presets">
          {LAYOUT_NAV_PRESETS.map((preset) => {
            const active =
              value.template === preset.patch.template &&
              activeNav === preset.patch.navStyle;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => patch(preset.patch)}
                className={`flex min-w-0 flex-col gap-1.5 rounded-xl border p-2.5 text-left transition-colors ${active ? "border-2 border-primary bg-subtle" : "border-line bg-surface hover:border-primary"}`}
              >
                <NavSketch kind={preset.sketch} />
                <span className="block truncate text-xs font-semibold text-ink">{preset.label}</span>
                <span className="block text-[11px] leading-tight text-muted">{preset.summary}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Navigation style">
          {(props) => (
            <select
              {...props}
              className="input"
              value={activeNav}
              onChange={(e) => {
                const navStyle = e.target.value as NavStyle;
                patch({
                  navStyle,
                  ...(navStyle === "sidebar-rail" ? { collapsibleSidebar: true } : {}),
                });
              }}
            >
              {(Object.entries(NAV_STYLE_LABELS) as [NavStyle, string][]).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Layout template">
          {(props) => (
            <select
              {...props}
              className="input"
              value={value.template}
              onChange={(e) => {
                const template = e.target.value as LayoutConfig["template"];
                patch({ template, navStyle: defaultNavStyleForTemplate(template) });
              }}
            >
              <option value="dashboard">Dashboard</option>
              <option value="sidebar">Sidebar</option>
              <option value="top-nav">Top nav</option>
              <option value="split">Split</option>
              <option value="full-width">Full width</option>
              <option value="centered">Centered</option>
              <option value="landing">Landing</option>
            </select>
          )}
        </Field>
        <Field label="Grid columns">
          {(props) => (
            <select {...props} className="input" value={value.gridColumns} onChange={(e) => patch({ gridColumns: Number(e.target.value) as LayoutConfig["gridColumns"] })}>
              <option value={4}>4 columns</option>
              <option value={8}>8 columns</option>
              <option value={12}>12 columns</option>
            </select>
          )}
        </Field>
        <BoundedNumber label="Sidebar width (px)" value={value.sidebarWidth} min={180} max={360} step={4} onCommit={(sidebarWidth) => patch({ sidebarWidth })} />
        <BoundedNumber label="Header height (px)" value={value.headerHeight} min={48} max={96} step={4} onCommit={(headerHeight) => patch({ headerHeight })} />
        <BoundedNumber label="Container max width (px)" value={value.containerMaxWidth} min={960} max={1600} step={20} onCommit={(containerMaxWidth) => patch({ containerMaxWidth })} />
        <Field label="Mobile navigation">
          {(props) => (
            <select {...props} className="input" value={value.mobileNav} onChange={(e) => patch({ mobileNav: e.target.value as LayoutConfig["mobileNav"] })}>
              <option value="drawer">Drawer</option>
              <option value="bottom-bar">Bottom bar</option>
              <option value="top-menu">Top menu</option>
            </select>
          )}
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 shrink-0" checked={value.stickyHeader} onChange={(e) => patch({ stickyHeader: e.target.checked })} />
          Sticky header
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 shrink-0" checked={value.collapsibleSidebar} onChange={(e) => patch({ collapsibleSidebar: e.target.checked })} />
          Collapsible sidebar
        </label>
      </div>
      <div>
        <button type="button" className="btn btn-secondary text-xs" onClick={() => onChange(DEFAULT_LAYOUT)}>
          Reset layout defaults
        </button>
      </div>
    </div>
  );
}

export function ComponentsPanel({
  value,
  isConfigured,
  onChange,
}: {
  value: ComponentsConfig;
  isConfigured: boolean;
  onChange: (next: ComponentsConfig) => void;
}) {
  const patch = (partial: Partial<ComponentsConfig>) => onChange({ ...value, ...partial });
  const patchStates = (partial: Partial<ComponentsConfig["states"]>) => onChange({ ...value, states: { ...value.states, ...partial } });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Component Designer</h2>
        <Badge tone={isConfigured ? "success" : "neutral"}>{isConfigured ? "Active" : "Defaults"}</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Button variant">
          {(props) => (
            <select {...props} className="input" value={value.buttonVariant} onChange={(e) => patch({ buttonVariant: e.target.value as ComponentsConfig["buttonVariant"] })}>
              <option value="solid">Solid</option>
              <option value="outline">Outline</option>
              <option value="soft">Soft</option>
              <option value="ghost">Ghost</option>
            </select>
          )}
        </Field>
        <Field label="Button size">
          {(props) => (
            <select {...props} className="input" value={value.buttonSize} onChange={(e) => patch({ buttonSize: e.target.value as ComponentsConfig["buttonSize"] })}>
              <option value="sm">Small (sm)</option>
              <option value="md">Medium (md)</option>
              <option value="lg">Large (lg)</option>
            </select>
          )}
        </Field>
        <Field label="Input style">
          {(props) => (
            <select {...props} className="input" value={value.inputStyle} onChange={(e) => patch({ inputStyle: e.target.value as ComponentsConfig["inputStyle"] })}>
              <option value="outlined">Outlined</option>
              <option value="filled">Filled</option>
              <option value="underlined">Underlined</option>
            </select>
          )}
        </Field>
        <Field label="Card style">
          {(props) => (
            <select {...props} className="input" value={value.cardStyle} onChange={(e) => patch({ cardStyle: e.target.value as ComponentsConfig["cardStyle"] })}>
              <option value="bordered">Bordered</option>
              <option value="elevated">Elevated</option>
              <option value="flat">Flat</option>
            </select>
          )}
        </Field>
        <Field label="Hover effect">
          {(props) => (
            <select {...props} className="input" value={value.states.hover} onChange={(e) => patchStates({ hover: e.target.value as ComponentsConfig["states"]["hover"] })}>
              <option value="darken">Darken</option>
              <option value="lift">Lift</option>
              <option value="border">Border</option>
            </select>
          )}
        </Field>
        <BoundedNumber label="Focus ring (px)" value={value.states.focusRingPx} min={1} max={4} onCommit={(focusRingPx) => patchStates({ focusRingPx })} />
        <Field label="Disabled opacity">
          {(props) => (
            <select {...props} className="input" value={String(value.states.disabledOpacity)} onChange={(e) => patchStates({ disabledOpacity: Number(e.target.value) })}>
              {["0.3", "0.4", "0.5", "0.6", "0.7"].map((op) => <option key={op} value={op}>{Math.round(Number(op) * 100)}%</option>)}
            </select>
          )}
        </Field>
        <Field label="Loading indicator">
          {(props) => (
            <select {...props} className="input" value={value.states.loadingIndicator} onChange={(e) => patchStates({ loadingIndicator: e.target.value as ComponentsConfig["states"]["loadingIndicator"] })}>
              <option value="spinner">Spinner</option>
              <option value="skeleton">Skeleton</option>
              <option value="pulse">Pulse</option>
            </select>
          )}
        </Field>
      </div>
      <div>
        <button type="button" className="btn btn-secondary text-xs" onClick={() => onChange(DEFAULT_COMPONENTS)}>
          Reset component defaults
        </button>
      </div>
    </div>
  );
}

export function ResponsivePanel({
  value,
  isConfigured,
  onChange,
}: {
  value: ResponsiveConfig;
  isConfigured: boolean;
  onChange: (next: ResponsiveConfig) => void;
}) {
  const patch = (partial: Partial<ResponsiveConfig>) => onChange({ ...value, ...partial });
  const patchBp = (partial: Partial<ResponsiveConfig["breakpoints"]>) => onChange({ ...value, breakpoints: { ...value.breakpoints, ...partial } });
  const bpOrderWarning = value.breakpoints.mobileMax >= value.breakpoints.tabletMax || value.breakpoints.tabletMax > value.breakpoints.desktopMin;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Responsive Breakpoints</h2>
        <Badge tone={isConfigured ? "success" : "neutral"}>{isConfigured ? "Active" : "Defaults"}</Badge>
      </div>
      {bpOrderWarning && (
        <Alert tone="warning">
          Breakpoints overlap: keep Mobile max &lt; Tablet max &le; Desktop min.
        </Alert>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <BoundedNumber label="Mobile max (px)" value={value.breakpoints.mobileMax} min={480} max={767} onCommit={(mobileMax) => patchBp({ mobileMax })} />
        <BoundedNumber label="Tablet max (px)" value={value.breakpoints.tabletMax} min={768} max={1279} onCommit={(tabletMax) => patchBp({ tabletMax })} />
        <BoundedNumber label="Desktop min (px)" value={value.breakpoints.desktopMin} min={1024} max={1440} onCommit={(desktopMin) => patchBp({ desktopMin })} />
        <Field label="Mobile layout">
          {(props) => (
            <select {...props} className="input" value={value.mobileLayout} onChange={(e) => patch({ mobileLayout: e.target.value as ResponsiveConfig["mobileLayout"] })}>
              <option value="stack">Stack (1 column)</option>
              <option value="compact-grid">Compact grid (2 columns)</option>
            </select>
          )}
        </Field>
        <Field label="Tablet layout">
          {(props) => (
            <select {...props} className="input" value={value.tabletLayout} onChange={(e) => patch({ tabletLayout: e.target.value as ResponsiveConfig["tabletLayout"] })}>
              <option value="two-column">Two column</option>
              <option value="collapsible-sidebar">Collapsible sidebar</option>
            </select>
          )}
        </Field>
        <Field label="Desktop layout">
          {(props) => (
            <select {...props} className="input" value={value.desktopLayout} onChange={(e) => patch({ desktopLayout: e.target.value as ResponsiveConfig["desktopLayout"] })}>
              <option value="sidebar-grid">Sidebar grid</option>
              <option value="top-nav-grid">Top nav grid</option>
            </select>
          )}
        </Field>
        <Field label="Typography scale">
          {(props) => (
            <select {...props} className="input" value={value.typeScale} onChange={(e) => patch({ typeScale: e.target.value as ResponsiveConfig["typeScale"] })}>
              <option value="compact">Compact</option>
              <option value="fluid">Fluid</option>
              <option value="fixed">Fixed</option>
            </select>
          )}
        </Field>
        <Field label="Spacing scale">
          {(props) => (
            <select {...props} className="input" value={value.spacingScale} onChange={(e) => patch({ spacingScale: e.target.value as ResponsiveConfig["spacingScale"] })}>
              <option value="compact">Compact</option>
              <option value="adaptive">Adaptive</option>
              <option value="fixed">Fixed</option>
            </select>
          )}
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 shrink-0" checked={value.hideSecondaryOnMobile} onChange={(e) => patch({ hideSecondaryOnMobile: e.target.checked })} />
        Hide secondary panels on mobile
      </label>
      <div>
        <button type="button" className="btn btn-secondary text-xs" onClick={() => onChange(DEFAULT_RESPONSIVE)}>
          Reset responsive defaults
        </button>
      </div>
    </div>
  );
}

export function AuthUiPanel({
  value,
  isConfigured,
  onChange,
}: {
  value: AuthUiConfig;
  isConfigured: boolean;
  onChange: (next: AuthUiConfig) => void;
}) {
  const patch = (partial: Partial<AuthUiConfig>) => onChange({ ...value, ...partial });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Auth UI Designer</h2>
        <Badge tone={isConfigured ? "success" : "neutral"}>{isConfigured ? "Active" : "Defaults"}</Badge>
      </div>
      <p className="text-xs text-muted">UI design instructions only — does not configure backend authentication.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Auth template">
          {(props) => (
            <select {...props} className="input" value={value.template} onChange={(e) => patch({ template: e.target.value as AuthUiConfig["template"] })}>
              <option value="centered">Centered</option>
              <option value="split-screen">Split screen</option>
              <option value="minimal">Minimal</option>
              <option value="enterprise">Enterprise</option>
              <option value="mobile">Mobile</option>
              <option value="register">Register</option>
              <option value="forgot-password">Forgot password</option>
              <option value="otp">OTP</option>
            </select>
          )}
        </Field>
        <Field label="Form position">
          {(props) => (
            <select {...props} className="input" value={value.formPosition} onChange={(e) => patch({ formPosition: e.target.value as AuthUiConfig["formPosition"] })}>
              <option value="center">Center</option>
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
          )}
        </Field>
        <BoundedNumber label="Card width (px)" value={value.cardWidth} min={320} max={520} step={10} onCommit={(cardWidth) => patch({ cardWidth })} />
        <Field label="Background style">
          {(props) => (
            <select {...props} className="input" value={value.background} onChange={(e) => patch({ background: e.target.value as AuthUiConfig["background"] })}>
              <option value="solid">Solid</option>
              <option value="subtle-grid">Subtle grid</option>
              <option value="split-brand">Split brand</option>
            </select>
          )}
        </Field>
        <Field label="Auth input style">
          {(props) => (
            <select {...props} className="input" value={value.inputStyle} onChange={(e) => patch({ inputStyle: e.target.value as AuthUiConfig["inputStyle"] })}>
              <option value="outlined">Outlined</option>
              <option value="filled">Filled</option>
            </select>
          )}
        </Field>
        <Field label="Auth button style">
          {(props) => (
            <select {...props} className="input" value={value.buttonStyle} onChange={(e) => patch({ buttonStyle: e.target.value as AuthUiConfig["buttonStyle"] })}>
              <option value="full-width">Full width</option>
              <option value="auto">Auto width</option>
            </select>
          )}
        </Field>
        <Field label="Validation feedback">
          {(props) => (
            <select {...props} className="input" value={value.validationStyle} onChange={(e) => patch({ validationStyle: e.target.value as AuthUiConfig["validationStyle"] })}>
              <option value="inline">Inline</option>
              <option value="summary">Summary</option>
            </select>
          )}
        </Field>
        <Field label="Loading feedback">
          {(props) => (
            <select {...props} className="input" value={value.loadingStyle} onChange={(e) => patch({ loadingStyle: e.target.value as AuthUiConfig["loadingStyle"] })}>
              <option value="button-spinner">Button spinner</option>
              <option value="disabled-label">Disabled label</option>
            </select>
          )}
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 shrink-0" checked={value.showPasswordToggle} onChange={(e) => patch({ showPasswordToggle: e.target.checked })} />
        Show password visibility toggle
      </label>
      <div>
        <button type="button" className="btn btn-secondary text-xs" onClick={() => onChange(DEFAULT_AUTH_UI)}>
          Reset auth UI defaults
        </button>
      </div>
    </div>
  );
}

const TRANSITION_PROPS: MotionConfig["transitionProperties"] = ["opacity", "transform", "colors", "shadow", "border-color"];
const SANDBOX_FLAGS: EmbedsConfig["sandbox"] = ["allow-scripts", "allow-forms", "allow-popups", "allow-same-origin", "allow-presentation"];

export function MotionPanel({
  value,
  isConfigured,
  onChange,
}: {
  value: MotionConfig;
  isConfigured: boolean;
  onChange: (next: MotionConfig) => void;
}) {
  const patch = (partial: Partial<MotionConfig>) => onChange({ ...value, ...partial });
  const toggleProp = (prop: MotionConfig["transitionProperties"][number]) => {
    const has = value.transitionProperties.includes(prop);
    const next = has ? value.transitionProperties.filter((p) => p !== prop) : [...value.transitionProperties, prop];
    patch({ transitionProperties: next });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Motion &amp; Animation</h2>
        <Badge tone={isConfigured ? "success" : "neutral"}>{isConfigured ? "Active" : "Defaults"}</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Motion preset">
          {(props) => (
            <select
              {...props}
              className="input"
              value={value.preset}
              onChange={(e) => {
                const preset = e.target.value as MotionConfig["preset"];
                onChange(structuredClone(MOTION_PRESETS[preset]));
              }}
            >
              <option value="none">None (instant)</option>
              <option value="subtle">Subtle (200ms)</option>
              <option value="snappy">Snappy (140ms)</option>
              <option value="expressive">Expressive (320ms)</option>
            </select>
          )}
        </Field>
        <BoundedNumber label="Duration (ms)" value={value.durationMs} min={0} max={1000} step={20} onCommit={(durationMs) => patch({ durationMs })} />
        <Field label="Easing">
          {(props) => (
            <select {...props} className="input" value={value.easing} onChange={(e) => patch({ easing: e.target.value as MotionConfig["easing"] })}>
              <option value="linear">linear</option>
              <option value="ease-out">ease-out</option>
              <option value="ease-in-out">ease-in-out</option>
              <option value="cubic-bezier(0.22,1,0.36,1)">cubic-bezier(0.22,1,0.36,1)</option>
            </select>
          )}
        </Field>
        <Field label="Hover animation">
          {(props) => (
            <select {...props} className="input" value={value.hoverAnimation} onChange={(e) => patch({ hoverAnimation: e.target.value as MotionConfig["hoverAnimation"] })}>
              <option value="none">None</option>
              <option value="lift">Lift</option>
              <option value="scale">Scale</option>
              <option value="color-shift">Color shift</option>
            </select>
          )}
        </Field>
        <Field label="Page transition">
          {(props) => (
            <select {...props} className="input" value={value.pageTransition} onChange={(e) => patch({ pageTransition: e.target.value as MotionConfig["pageTransition"] })}>
              <option value="none">None</option>
              <option value="fade">Fade</option>
              <option value="slide-up">Slide up</option>
            </select>
          )}
        </Field>
        <Field label="Loading animation">
          {(props) => (
            <select {...props} className="input" value={value.loadingAnimation} onChange={(e) => patch({ loadingAnimation: e.target.value as MotionConfig["loadingAnimation"] })}>
              <option value="spinner">Spinner</option>
              <option value="skeleton">Skeleton</option>
              <option value="pulse">Pulse</option>
              <option value="none">None</option>
            </select>
          )}
        </Field>
        <Field label="Reduced motion behavior">
          {(props) => (
            <select {...props} className="input" value={value.reducedMotion} onChange={(e) => patch({ reducedMotion: e.target.value as MotionConfig["reducedMotion"] })}>
              <option value="disable">Disable transitions</option>
              <option value="fade-only">Fade only</option>
              <option value="instant">Instant swap</option>
            </select>
          )}
        </Field>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold">Transition properties</legend>
        <div className="flex flex-wrap gap-3 text-sm">
          {TRANSITION_PROPS.map((prop) => (
            <label key={prop} className="flex items-center gap-1.5">
              <input type="checkbox" className="size-4 shrink-0" checked={value.transitionProperties.includes(prop)} onChange={() => toggleProp(prop)} />
              <span className="font-mono text-xs">{prop}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <button type="button" className="btn btn-secondary text-xs" onClick={() => onChange(structuredClone(DEFAULT_MOTION))}>
          Reset motion defaults
        </button>
      </div>
    </div>
  );
}

export function EmbedsPanel({
  value,
  isConfigured,
  onChange,
}: {
  value: EmbedsConfig;
  isConfigured: boolean;
  onChange: (next: EmbedsConfig) => void;
}) {
  const [originDraft, setOriginDraft] = useState("");
  const [originError, setOriginError] = useState<string>();
  const [sandboxWarning, setSandboxWarning] = useState<string>();
  const [fallbackDraft, setFallbackDraft] = useState<string | null>(null);

  const patch = (partial: Partial<EmbedsConfig>) => onChange({ ...value, ...partial });

  const toggleSandbox = (flag: EmbedsConfig["sandbox"][number]) => {
    const has = value.sandbox.includes(flag);
    if (!has) {
      if (flag === "allow-same-origin" && value.sandbox.includes("allow-scripts")) {
        setSandboxWarning("Cannot combine allow-scripts and allow-same-origin (sandbox escape risk).");
        return;
      }
      if (flag === "allow-scripts" && value.sandbox.includes("allow-same-origin")) {
        setSandboxWarning("Cannot combine allow-scripts and allow-same-origin (sandbox escape risk).");
        return;
      }
    }
    setSandboxWarning(undefined);
    const next = has ? value.sandbox.filter((f) => f !== flag) : [...value.sandbox, flag];
    patch({ sandbox: next });
  };

  const addOrigin = () => {
    const clean = originDraft.trim().replace(/\/+$/, "").toLowerCase();
    if (!HTTPS_ORIGIN_RE.test(clean)) {
      setOriginError("Enter a strict https:// host origin without wildcards or paths (e.g. https://charts.example.com).");
      return;
    }
    if (value.allowedOrigins.includes(clean)) {
      setOriginError("Origin is already in the allowlist.");
      return;
    }
    if (value.allowedOrigins.length >= 10) {
      setOriginError("Maximum 10 allowed origins.");
      return;
    }
    setOriginError(undefined);
    setOriginDraft("");
    patch({ allowedOrigins: [...value.allowedOrigins, clean] });
  };

  const removeOrigin = (origin: string) => {
    patch({ allowedOrigins: value.allowedOrigins.filter((o) => o !== origin) });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Embedded Content Designer</h2>
        <Badge tone={isConfigured ? "success" : "neutral"}>{isConfigured ? "Active" : "Defaults"}</Badge>
      </div>
      <p className="text-xs text-muted">Preview uses a deterministic simulation only — external URLs are never loaded in this editor.</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Content type">
          {(props) => (
            <select {...props} className="input" value={value.contentType} onChange={(e) => patch({ contentType: e.target.value as EmbedsConfig["contentType"] })}>
              <option value="iframe">Iframe</option>
              <option value="video">Video</option>
              <option value="dashboard">Dashboard</option>
              <option value="map">Map</option>
              <option value="widget">Widget</option>
              <option value="document">Document</option>
            </select>
          )}
        </Field>
        <Field label="Aspect ratio">
          {(props) => (
            <select {...props} className="input" value={value.aspectRatio} onChange={(e) => patch({ aspectRatio: e.target.value as EmbedsConfig["aspectRatio"] })}>
              <option value="16:9">16:9</option>
              <option value="4:3">4:3</option>
              <option value="1:1">1:1</option>
              <option value="auto">Auto</option>
            </select>
          )}
        </Field>
        <BoundedNumber label="Max width (px)" value={value.maxWidthPx} min={320} max={1600} step={20} onCommit={(maxWidthPx) => patch({ maxWidthPx })} />
        <Field label="Loading behavior">
          {(props) => (
            <select {...props} className="input" value={value.loading} onChange={(e) => patch({ loading: e.target.value as EmbedsConfig["loading"] })}>
              <option value="lazy">Lazy</option>
              <option value="eager">Eager</option>
            </select>
          )}
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 shrink-0" checked={value.responsive} onChange={(e) => patch({ responsive: e.target.checked })} />
        Responsive embed container
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold">Sandbox policy</legend>
        {sandboxWarning && <Alert tone="warning">{sandboxWarning}</Alert>}
        <div className="flex flex-wrap gap-3 text-sm">
          {SANDBOX_FLAGS.map((flag) => (
            <label key={flag} className="flex items-center gap-1.5">
              <input type="checkbox" className="size-4 shrink-0" checked={value.sandbox.includes(flag)} onChange={() => toggleSandbox(flag)} />
              <span className="font-mono text-xs">{flag}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 basis-48">
            <Field label="Add allowed origin (https://...)" error={originError}>
              {(props) => (
                <input
                  {...props}
                  className="input font-mono text-xs"
                  placeholder="https://charts.example.com"
                  value={originDraft}
                  onChange={(e) => setOriginDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addOrigin();
                    }
                  }}
                />
              )}
            </Field>
          </div>
          <button type="button" className="btn btn-secondary text-xs" onClick={addOrigin}>
            Add origin
          </button>
        </div>
        {value.allowedOrigins.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {value.allowedOrigins.map((origin) => (
              <li key={origin} className="flex items-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-1 font-mono text-xs">
                <span className="break-all">{origin}</span>
                <button type="button" className="font-sans font-bold text-muted hover:text-danger" aria-label={`Remove ${origin}`} onClick={() => removeOrigin(origin)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Field label="Fallback content" hint="Shown when embed fails or is blocked (1–200 characters).">
        {(props) => (
          <input
            {...props}
            className="input"
            maxLength={200}
            value={fallbackDraft ?? value.fallbackText}
            onChange={(e) => {
              const raw = e.target.value;
              setFallbackDraft(raw);
              if (raw.trim().length >= 1 && raw.length <= 200) patch({ fallbackText: raw });
            }}
            onBlur={() => setFallbackDraft(null)}
          />
        )}
      </Field>

      <div>
        <button type="button" className="btn btn-secondary text-xs" onClick={() => { setSandboxWarning(undefined); setOriginError(undefined); onChange(structuredClone(DEFAULT_EMBEDS)); }}>
          Reset embeds defaults
        </button>
      </div>
    </div>
  );
}
