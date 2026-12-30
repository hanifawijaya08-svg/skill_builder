"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LivePreview, type PreviewFocus } from "@/components/live-preview";
import { SaveError, SavePill } from "@/components/save-status";
import { Badge, Field, Loading, PageHeader, Stepper } from "@/components/ui";
import { AuthUiPanel, ComponentsPanel, EmbedsPanel, LayoutPanel, MotionPanel, ResponsivePanel } from "@/components/visual-panels";
import { useProject } from "@/lib/client";
import { textPairs } from "@/lib/contrast";
import type { Colors, DesignDna } from "@/lib/types";
import { resolvedVisual } from "@/lib/visual-defaults";

const COLOR_FIELDS: [keyof Colors, string][] = [
  ["canvas", "Canvas"],
  ["surface", "Surface"],
  ["primary", "Primary"],
  ["onPrimary", "On primary"],
  ["secondary", "Secondary text"],
  ["text", "Primary text"],
];

const TABS = [
  ["dna", "Design DNA"],
  ["layout", "Layout"],
  ["components", "Components"],
  ["responsive", "Responsive"],
  ["auth", "Auth UI"],
  ["motion", "Motion"],
  ["embeds", "Embeds"],
] as const;

type PanelTab = (typeof TABS)[number][0];

export default function VisualWorkspace() {
  const { id } = useParams<{ id: string }>();
  const p = useProject(id);
  const [tab, setTab] = useState<PanelTab>("dna");
  const [previewFocus, setPreviewFocus] = useState<PreviewFocus>("overview");

  if (!p.config) return <Loading error={p.error?.message} retry={p.load} />;
  const dna = p.config.designDna;
  const v = resolvedVisual(p.config);
  const pairs = textPairs(dna.colors);
  const failing = pairs.filter((pair) => pair.ratio < 4.5);

  const selectTab = (next: PanelTab) => {
    setTab(next);
    setPreviewFocus(
      next === "dna" ? "overview"
        : next === "components" ? "components"
          : next === "auth" ? "auth"
            : next === "motion" ? "motion"
              : next === "embeds" ? "embeds"
                : "layout",
    );
  };

  const patchDna = (update: (d: DesignDna) => DesignDna) => {
    p.change((c) => ({ ...c, designDna: update(c.designDna) }));
  };

  return (
    <>
      <Stepper step={3} skillId={id} />
      <PageHeader title="Visual Builder Workspace" description="Edit Design DNA tokens and inspect your canonical skill in Live Preview.">
        <SavePill status={p.status} />
        <Link className="btn btn-secondary" href={`/skills/${id}/rules`}>Rules</Link>
        <Link className="btn btn-secondary" href={`/skills/${id}/instructions`}>Instructions</Link>
        <Link className="btn btn-primary" href={`/skills/${id}/validate`}>Validate &amp; Export</Link>
      </PageHeader>
      <SaveError error={p.error} reload={p.load} />

      <div className="grid items-start gap-6 xl:grid-cols-[380px_1fr]">
        <section className="card flex min-w-0 flex-col gap-4" aria-label="Visual configuration">
          <div role="tablist" aria-label="Builder sections" className="flex flex-wrap gap-1.5">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`btn min-h-9 px-3 py-1 text-xs ${tab === key ? "btn-primary" : "btn-secondary"}`}
                onClick={() => selectTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "dna" && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">Colors</h2>
                <Badge tone={failing.length ? "warning" : "success"}>
                  {failing.length ? `${failing.length} contrast warning(s)` : "WCAG AA passing"}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {COLOR_FIELDS.map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 rounded-[10px] border border-line bg-surface p-2 text-xs">
                    <input
                      type="color"
                      aria-label={`${label} color`}
                      value={dna.colors[key]}
                      onChange={(e) => patchDna((d) => ({ ...d, colors: { ...d.colors, [key]: e.target.value.toUpperCase() } }))}
                      className="h-8 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">{label}</span>
                      <span className="font-mono text-muted">{dna.colors[key].toUpperCase()}</span>
                    </span>
                  </label>
                ))}
              </div>

              <h2 className="font-semibold">Typography</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Interface font">
                  {(props) => (
                    <input
                      {...props}
                      className="input"
                      value={dna.typography.fontFamily}
                      onChange={(e) => patchDna((d) => ({ ...d, typography: { ...d.typography, fontFamily: e.target.value } }))}
                    />
                  )}
                </Field>
                <Field label="Mono font">
                  {(props) => (
                    <input
                      {...props}
                      className="input"
                      value={dna.typography.monoFontFamily}
                      onChange={(e) => patchDna((d) => ({ ...d, typography: { ...d.typography, monoFontFamily: e.target.value } }))}
                    />
                  )}
                </Field>
                <Field label="Base size (px)">
                  {(props) => (
                    <input
                      {...props}
                      type="number"
                      min={14}
                      max={20}
                      className="input"
                      value={dna.typography.baseSize}
                      onChange={(e) => {
                        const n = Math.min(20, Math.max(14, Number(e.target.value) || 16));
                        patchDna((d) => ({ ...d, typography: { ...d.typography, baseSize: n } }));
                      }}
                    />
                  )}
                </Field>
                <Field label="Heading weight">
                  {(props) => (
                    <select
                      {...props}
                      className="input"
                      value={dna.typography.headingWeight}
                      onChange={(e) => patchDna((d) => ({ ...d, typography: { ...d.typography, headingWeight: Number(e.target.value) } }))}
                    >
                      {[500, 600, 700, 800].map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                  )}
                </Field>
              </div>

              <h2 className="font-semibold">Spacing, Radius &amp; Shadow</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Spacing base unit">
                  {(props) => (
                    <select
                      {...props}
                      className="input"
                      value={dna.spacing.baseUnit}
                      onChange={(e) => patchDna((d) => ({ ...d, spacing: { ...d.spacing, baseUnit: Number(e.target.value) } }))}
                    >
                      <option value={4}>4px</option>
                      <option value={8}>8px</option>
                    </select>
                  )}
                </Field>
                <Field label="Density">
                  {(props) => (
                    <select
                      {...props}
                      className="input"
                      value={dna.density}
                      onChange={(e) => patchDna((d) => ({ ...d, density: e.target.value as DesignDna["density"] }))}
                    >
                      <option value="compact">Compact</option>
                      <option value="balanced">Balanced</option>
                      <option value="comfortable">Comfortable</option>
                    </select>
                  )}
                </Field>
                <Field label="Shadow style">
                  {(props) => (
                    <select
                      {...props}
                      className="input"
                      value={dna.shadow.style}
                      onChange={(e) => patchDna((d) => ({ ...d, shadow: { style: e.target.value as DesignDna["shadow"]["style"] } }))}
                    >
                      <option value="none">None</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                    </select>
                  )}
                </Field>
                <Field label="Default radius (px)">
                  {(props) => (
                    <input
                      {...props}
                      type="number"
                      min={0}
                      max={48}
                      className="input"
                      value={dna.radius.default}
                      onChange={(e) => {
                        const n = Math.min(48, Math.max(0, Number(e.target.value) || 0));
                        patchDna((d) => ({ ...d, radius: { ...d.radius, default: n } }));
                      }}
                    />
                  )}
                </Field>
                <Field label="Small radius (px)">
                  {(props) => (
                    <input
                      {...props}
                      type="number"
                      min={0}
                      max={48}
                      className="input"
                      value={dna.radius.sm}
                      onChange={(e) => {
                        const n = Math.min(48, Math.max(0, Number(e.target.value) || 0));
                        patchDna((d) => ({ ...d, radius: { ...d.radius, sm: n } }));
                      }}
                    />
                  )}
                </Field>
                <Field label="Large radius (px)">
                  {(props) => (
                    <input
                      {...props}
                      type="number"
                      min={0}
                      max={48}
                      className="input"
                      value={dna.radius.lg}
                      onChange={(e) => {
                        const n = Math.min(48, Math.max(0, Number(e.target.value) || 0));
                        patchDna((d) => ({ ...d, radius: { ...d.radius, lg: n } }));
                      }}
                    />
                  )}
                </Field>
              </div>
              <p className="text-xs text-muted">Changes autosave automatically. Regenerate instructions before exporting if files already exist.</p>
            </div>
          )}

          {tab === "layout" && (
            <LayoutPanel
              value={v.layout}
              isConfigured={Boolean(p.config.layout)}
              onChange={(layout) => p.change((c) => ({ ...c, layout }))}
            />
          )}

          {tab === "components" && (
            <ComponentsPanel
              value={v.components}
              isConfigured={Boolean(p.config.components)}
              onChange={(components) => p.change((c) => ({ ...c, components }))}
            />
          )}

          {tab === "responsive" && (
            <ResponsivePanel
              value={v.responsive}
              isConfigured={Boolean(p.config.responsive)}
              onChange={(responsive) => p.change((c) => ({ ...c, responsive }))}
            />
          )}

          {tab === "auth" && (
            <AuthUiPanel
              value={v.authUi}
              isConfigured={Boolean(p.config.authUi)}
              onChange={(authUi) => p.change((c) => ({ ...c, authUi }))}
            />
          )}

          {tab === "motion" && (
            <MotionPanel
              value={v.motion}
              isConfigured={Boolean(p.config.motion)}
              onChange={(motion) => p.change((c) => ({ ...c, motion }))}
            />
          )}

          {tab === "embeds" && (
            <EmbedsPanel
              value={v.embeds}
              isConfigured={Boolean(p.config.embeds)}
              onChange={(embeds) => p.change((c) => ({ ...c, embeds }))}
            />
          )}
        </section>

        <div className="min-w-0 xl:sticky xl:top-6">
          <LivePreview config={p.config} focus={previewFocus} onFocusChange={setPreviewFocus} />
        </div>
      </div>
    </>
  );
}
