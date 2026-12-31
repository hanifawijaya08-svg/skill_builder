"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LivePreview, type PreviewFocus, type PreviewTheme } from "@/components/live-preview";
import { useRegenerate } from "@/components/regenerate-dialog";
import { SaveError, SavePill } from "@/components/save-status";
import { Alert, Badge, Field, Loading, PageHeader, Stepper } from "@/components/ui";
import { AuthUiPanel, ComponentsPanel, EmbedsPanel, LayoutPanel, MotionPanel, ResponsivePanel } from "@/components/visual-panels";
import { useProject } from "@/lib/client";
import { autoFixColors, generateDarkPalette, textPairs } from "@/lib/contrast";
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
  const { runRegenerate, dialog } = useRegenerate();
  const [tab, setTab] = useState<PanelTab>("dna");
  const [previewFocus, setPreviewFocus] = useState<PreviewFocus>("overview");
  const [paletteMode, setPaletteMode] = useState<PreviewTheme>("light");
  const [fixNote, setFixNote] = useState<string | null>(null);

  if (!p.config) return <Loading error={p.error?.message} retry={p.load} />;
  const dna = p.config.designDna;
  const v = resolvedVisual(p.config);
  const lightFailing = textPairs(dna.colors).filter((pair) => pair.ratio < 4.5);
  const darkFailing = dna.darkColors ? textPairs(dna.darkColors).filter((pair) => pair.ratio < 4.5) : [];
  const activeColors = paletteMode === "dark" ? dna.darkColors : dna.colors;
  const failing = paletteMode === "dark" ? darkFailing : lightFailing;

  const patchDna = (update: (d: DesignDna) => DesignDna) => {
    setFixNote(null);
    p.change((c) => ({ ...c, designDna: update(c.designDna) }));
  };

  const applyAutoFix = () => {
    const target = paletteMode === "dark" ? dna.darkColors : dna.colors;
    if (!target) return;
    const { colors: fixed, changes } = autoFixColors(target, 4.5);
    p.change((c) => ({
      ...c,
      designDna: paletteMode === "dark" ? { ...c.designDna, darkColors: fixed } : { ...c.designDna, colors: fixed },
    }));
    setFixNote(
      changes.length
        ? `Adjusted ${changes.map((x) => `${x.role}: ${x.before} → ${x.after}`).join(", ")}`
        : "All text pairs already pass WCAG AA.",
    );
  };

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
      {p.detail?.stale && p.detail.files.length > 0 && (
        <Alert tone="warning">
          Instructions are out of date because settings changed.{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={async () => {
              if (await p.flush()) {
                const updated = await runRegenerate(id);
                if (updated) p.accept(updated);
              }
            }}
          >
            Regenerate instructions now
          </button>
        </Alert>
      )}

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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Colors</h2>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Color palette mode">
                  <button
                    type="button"
                    aria-pressed={paletteMode === "light"}
                    className={`btn min-h-8 px-2.5 py-1 text-xs ${paletteMode === "light" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => { setPaletteMode("light"); setFixNote(null); }}
                  >
                    Light Palette
                  </button>
                  <button
                    type="button"
                    aria-pressed={paletteMode === "dark"}
                    className={`btn min-h-8 px-2.5 py-1 text-xs ${paletteMode === "dark" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => { setPaletteMode("dark"); setFixNote(null); }}
                  >
                    Dark Palette{dna.darkColors ? " ✓" : ""}
                  </button>
                </div>
              </div>

              {paletteMode === "dark" && !dna.darkColors ? (
                <div className="flex flex-col gap-3 rounded-xl border border-dashed border-line bg-subtle/50 p-4 text-xs">
                  <p className="font-semibold text-ink">Dual Light/Dark tokens are not enabled yet.</p>
                  <p className="text-muted">Generate a WCAG AA-checked dark palette derived from your Light primary hue. Exported CSS variables will include both <code>:root</code> and <code>.dark</code>.</p>
                  <button
                    type="button"
                    className="btn btn-primary w-full text-xs"
                    onClick={() => {
                      const generated = generateDarkPalette(dna.colors);
                      p.change((c) => ({ ...c, designDna: { ...c.designDna, darkColors: generated } }));
                      setFixNote("Generated a WCAG AA-passing dark palette from your Light colors.");
                    }}
                  >
                    Enable &amp; Generate Dark Palette
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={failing.length ? "warning" : "success"}>
                      {failing.length ? `${failing.length} contrast warning(s)` : "WCAG AA passing"}
                    </Badge>
                    {failing.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary min-h-8 px-2.5 py-1 text-xs"
                        onClick={applyAutoFix}
                      >
                        Auto-Fix Contrast
                      </button>
                    )}
                  </div>
                  {fixNote && (
                    <p role="status" className="rounded-lg bg-success-bg px-3 py-2 text-xs text-success">
                      {fixNote}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    {COLOR_FIELDS.map(([key, label]) => (
                      <label key={`${paletteMode}-${key}`} className="flex items-center gap-2 rounded-[10px] border border-line bg-surface p-2 text-xs">
                        <input
                          type="color"
                          aria-label={`${paletteMode === "dark" ? "Dark " : ""}${label} color`}
                          value={activeColors![key]}
                          onChange={(e) => {
                            const hex = e.target.value.toUpperCase();
                            patchDna((d) =>
                              paletteMode === "dark"
                                ? { ...d, darkColors: { ...(d.darkColors ?? d.colors), [key]: hex } }
                                : { ...d, colors: { ...d.colors, [key]: hex } },
                            );
                          }}
                          className="h-8 w-8 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0"
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-ink">{label}</span>
                          <span className="font-mono text-muted">{activeColors![key].toUpperCase()}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  {paletteMode === "dark" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary min-h-8 flex-1 px-2.5 py-1 text-xs"
                        onClick={() => {
                          const generated = generateDarkPalette(dna.colors);
                          p.change((c) => ({ ...c, designDna: { ...c.designDna, darkColors: generated } }));
                          setFixNote("Regenerated dark palette from your Light colors.");
                        }}
                      >
                        Regenerate from Light
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary min-h-8 px-2.5 py-1 text-xs"
                        onClick={() => patchDna((d) => {
                          const rest = { ...d };
                          delete rest.darkColors;
                          return rest;
                        })}
                      >
                        Remove Dark Palette
                      </button>
                    </div>
                  )}
                </>
              )}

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
          <LivePreview config={p.config} focus={previewFocus} onFocusChange={setPreviewFocus} theme={paletteMode} onThemeChange={setPaletteMode} />
        </div>
      </div>
      {dialog}
    </>
  );
}
