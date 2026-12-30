"use client";
import { useState } from "react";
import { Alert, Badge, Field } from "@/components/ui";
import type { AuthUiConfig, ComponentsConfig, LayoutConfig, ResponsiveConfig } from "@/lib/types";
import { DEFAULT_AUTH_UI, DEFAULT_COMPONENTS, DEFAULT_LAYOUT, DEFAULT_RESPONSIVE } from "@/lib/visual-defaults";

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
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Layout Designer</h2>
        <Badge tone={isConfigured ? "success" : "neutral"}>{isConfigured ? "Active" : "Defaults"}</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Layout template">
          {(props) => (
            <select {...props} className="input" value={value.template} onChange={(e) => patch({ template: e.target.value as LayoutConfig["template"] })}>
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
