"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Badge, Field, Loading, PageHeader, Stepper } from "@/components/ui";
import { api, type RequestError, useLoad, useUnsavedWarning } from "@/lib/client";
import { autoFixColors, generateDarkPalette, textPairs } from "@/lib/contrast";
import type { Colors, DesignDna, DnaEntry } from "@/lib/types";

const COLOR_FIELDS: [keyof Colors, string][] = [["canvas", "Canvas"], ["surface", "Surface"], ["primary", "Primary"], ["onPrimary", "On primary"], ["secondary", "Secondary text"], ["text", "Primary text"]];
const HEX = /^#[0-9a-fA-F]{6}$/;
const parseScale = (s: string) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean).map(Number).filter(Number.isInteger))];

export default function DnaEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useLoad<{ entries: DnaEntry[] }>("/api/design-dna");
  const [start, setStart] = useState<DesignDna>();
  const [dna, setDna] = useState<DesignDna>();
  const [scale, setScale] = useState("");
  const [skill, setSkill] = useState<string | null>(null);
  const [tab, setTab] = useState("Components");
  const [failure, setFailure] = useState<RequestError>();
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const isNew = id === "new";
  const dirty = !!dna && !!start && JSON.stringify(dna) !== JSON.stringify(start);
  useUnsavedWarning(dirty && !busy);

  useEffect(() => {
    if (!data) return;
    const query = new URLSearchParams(window.location.search);
    setSkill(query.get("skill"));
    const source = data.entries.find((e) => e.id === (isNew ? query.get("from") : id)) ?? (isNew ? data.entries[0] : undefined);
    if (!source || (!isNew && source.builtin)) return setMissing(true);
    const tokens = structuredClone(source.tokens);
    if (isNew) tokens.name = query.get("from") ? `${tokens.name} (copy)`.slice(0, 80) : "My Design DNA";
    setStart(tokens); setDna(tokens); setScale(tokens.spacing.scale.join(", "));
  }, [data, id, isNew]);

  if (missing) return <Alert>This Design DNA cannot be edited. <Link className="underline" href="/design-dna">Back to the library</Link></Alert>;
  if (!dna || !start) return <Loading error={error} retry={reload} />;

  const set = (patch: Partial<DesignDna>) => setDna({ ...dna, ...patch });
  const c = dna.colors;
  const validColors = COLOR_FIELDS.every(([k]) => HEX.test(c[k]));
  const pairs = validColors ? textPairs(c) : [];
  const low = pairs.filter((p) => p.ratio < 4.5);
  const dc = dna.darkColors;
  const validDark = Boolean(dc && COLOR_FIELDS.every(([k]) => HEX.test(dc[k])));
  const darkLow = dc && validDark ? textPairs(dc).filter((p) => p.ratio < 4.5) : [];
  const fieldError = (path: string) => failure?.fields.find((f) => f.path.startsWith(`designDna.${path}`))?.message;
  const libraryUrl = skill ? `/skills/${skill}/design` : "/design-dna";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setFailure(undefined);
    try {
      const saved = await api<DnaEntry>(isNew ? "/api/design-dna" : `/api/design-dna/${id}`, isNew ? "POST" : "PATCH", { tokens: dna });
      router.push(`${libraryUrl}?selected=${saved.id}`);
    } catch (err) {
      setFailure(err as RequestError); setBusy(false);
    }
  }

  const num = (label: string, value: number, apply: (n: number) => void, min: number, max: number, path: string) => (
    <Field label={label} error={fieldError(path)}>{(p) => <input {...p} type="number" className="input" min={min} max={max} value={value} onChange={(e) => apply(Number(e.target.value))} />}</Field>
  );
  const text = (label: string, value: string, apply: (s: string) => void, path: string) => (
    <Field label={label} error={fieldError(path)}>{(p) => <input {...p} className="input" required maxLength={80} value={value} onChange={(e) => apply(e.target.value)} />}</Field>
  );

  return (
    <form onSubmit={save}>
      {skill && <Stepper step={3} skillId={skill} />}
      <PageHeader title="Design DNA Editor" description={isNew ? "Create your own design tokens." : "Saving creates a new version."}>
        <Link className="btn btn-secondary" href={libraryUrl}>Cancel</Link>
        <button type="button" className="btn btn-secondary" disabled={!dirty} onClick={() => { if (confirm("Discard your changes?")) { setDna(start); setScale(start.spacing.scale.join(", ")); } }}>Reset Defaults</button>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save Design DNA"}</button>
      </PageHeader>
      {failure && <Alert>{failure.message} {failure.fields.map((f) => `${f.path}: ${f.message}`).join("; ")}</Alert>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <section className="card">{text("DNA Name", dna.name, (name) => set({ name }), "name")}</section>
          <section className="card grid gap-4 sm:grid-cols-2">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
              <h2 className="font-semibold">Color Roles</h2>
              {validColors && low.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary min-h-8 px-3 py-1 text-xs"
                  onClick={() => set({ colors: autoFixColors(c, 4.5).colors })}
                >
                  Auto-Fix Contrast
                </button>
              )}
            </div>
            {COLOR_FIELDS.map(([key, label]) => (
              <Field key={key} label={label} error={HEX.test(c[key]) ? undefined : "Use #RRGGBB."}>
                {(p) => (
                  <span className="flex gap-2">
                    <input type="color" aria-label={`${label} picker`} className="h-11 w-12 shrink-0 rounded-lg border border-field" value={HEX.test(c[key]) ? c[key] : "#000000"} onChange={(e) => set({ colors: { ...c, [key]: e.target.value.toUpperCase() } })} />
                    <input {...p} className="input font-mono" maxLength={7} value={c[key]} onChange={(e) => set({ colors: { ...c, [key]: e.target.value } })} />
                  </span>
                )}
              </Field>
            ))}
          </section>
          <section className="card grid gap-4 sm:grid-cols-2">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
              <h2 className="font-semibold">Dark Palette (Optional)</h2>
              {dc && (
                <Badge tone={validDark && darkLow.length === 0 ? "success" : "warning"}>
                  {validDark ? (darkLow.length ? `${darkLow.length} warning(s)` : "WCAG AA passing") : "Invalid hex"}
                </Badge>
              )}
            </div>
            {!dc ? (
              <div className="flex flex-col gap-3 sm:col-span-2">
                <p className="text-xs text-muted">Add a companion dark color set so exported CSS and design-system docs cover both Light and Dark modes.</p>
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary text-xs"
                    disabled={!validColors}
                    onClick={() => set({ darkColors: generateDarkPalette(c) })}
                  >
                    Enable &amp; Generate Dark Palette
                  </button>
                </div>
              </div>
            ) : (
              <>
                {validDark && darkLow.length > 0 && (
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      className="btn btn-secondary min-h-8 px-3 py-1 text-xs"
                      onClick={() => set({ darkColors: autoFixColors(dc, 4.5).colors })}
                    >
                      Auto-Fix Dark Contrast
                    </button>
                  </div>
                )}
                {COLOR_FIELDS.map(([key, label]) => (
                  <Field key={`dark-${key}`} label={`Dark ${label}`} error={HEX.test(dc[key]) ? undefined : "Use #RRGGBB."}>
                    {(p) => (
                      <span className="flex gap-2">
                        <input type="color" aria-label={`Dark ${label} picker`} className="h-11 w-12 shrink-0 rounded-lg border border-field" value={HEX.test(dc[key]) ? dc[key] : "#000000"} onChange={(e) => set({ darkColors: { ...dc, [key]: e.target.value.toUpperCase() } })} />
                        <input {...p} className="input font-mono" maxLength={7} value={dc[key]} onChange={(e) => set({ darkColors: { ...dc, [key]: e.target.value } })} />
                      </span>
                    )}
                  </Field>
                ))}
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <button type="button" className="btn btn-secondary text-xs" disabled={!validColors} onClick={() => set({ darkColors: generateDarkPalette(c) })}>
                    Regenerate from Light
                  </button>
                  <button type="button" className="btn btn-secondary text-xs" onClick={() => {
                    const next = { ...dna };
                    delete next.darkColors;
                    setDna(next);
                  }}>
                    Remove Dark Palette
                  </button>
                </div>
              </>
            )}
          </section>
          <section className="card grid gap-4 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">Typography</h2>
            {text("Interface font", dna.typography.fontFamily, (fontFamily) => set({ typography: { ...dna.typography, fontFamily } }), "typography.fontFamily")}
            {text("Monospace font", dna.typography.monoFontFamily, (monoFontFamily) => set({ typography: { ...dna.typography, monoFontFamily } }), "typography.monoFontFamily")}
            {num("Base size (px)", dna.typography.baseSize, (baseSize) => set({ typography: { ...dna.typography, baseSize } }), 14, 20, "typography.baseSize")}
            <Field label="Heading weight">{(p) => <select {...p} className="input" value={dna.typography.headingWeight} onChange={(e) => set({ typography: { ...dna.typography, headingWeight: Number(e.target.value) } })}>{[500, 600, 700, 800].map((w) => <option key={w}>{w}</option>)}</select>}</Field>
          </section>
          <section className="card grid gap-4 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">Spacing</h2>
            <Field label="Base unit">{(p) => <select {...p} className="input" value={dna.spacing.baseUnit} onChange={(e) => set({ spacing: { ...dna.spacing, baseUnit: Number(e.target.value) } })}><option value={4}>4px</option><option value={8}>8px</option></select>}</Field>
            <Field label="Scale (px)" hint="At least 4 values, comma separated." error={fieldError("spacing.scale")}>{(p) => <input {...p} className="input" value={scale} onChange={(e) => { setScale(e.target.value); set({ spacing: { ...dna.spacing, scale: parseScale(e.target.value) } }); }} />}</Field>
          </section>
          <section className="card grid gap-4 sm:grid-cols-3">
            <h2 className="font-semibold sm:col-span-3">Shape &amp; Elevation</h2>
            {(["sm", "default", "lg"] as const).map((k) => <div key={k}>{num(`Radius ${k} (px)`, dna.radius[k], (n) => set({ radius: { ...dna.radius, [k]: n } }), 0, 48, `radius.${k}`)}</div>)}
            <Field label="Shadow">{(p) => <select {...p} className="input" value={dna.shadow.style} onChange={(e) => set({ shadow: { style: e.target.value as DesignDna["shadow"]["style"] } })}><option value="none">None</option><option value="low">Low</option><option value="medium">Medium</option></select>}</Field>
            <Field label="Density">{(p) => <select {...p} className="input" value={dna.density} onChange={(e) => set({ density: e.target.value as DesignDna["density"] })}><option value="compact">Compact</option><option value="balanced">Balanced</option><option value="comfortable">Comfortable</option></select>}</Field>
          </section>
        </div>
        <section className="card lg:sticky lg:top-4" aria-labelledby="preview">
          <h2 id="preview" className="mb-2 font-semibold">Preview</h2>
          <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Preview type">
            {["Components", "Typography", "Contrast"].map((t) => <button key={t} type="button" aria-pressed={tab === t} className={`btn ${tab === t ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab(t)}>{t}</button>)}
          </div>
          {low.length > 0 && <Alert tone="warning">{low.length} text pair(s) below 4.5:1.</Alert>}
          {tab === "Contrast" ? (
            <ul className="text-sm">{pairs.map((p) => <li key={p.label} className="flex justify-between gap-3 border-t border-line py-2"><span>{p.label}</span><Badge tone={p.ratio >= 4.5 ? "success" : "warning"}>{p.ratio.toFixed(2)}:1 {p.ratio >= 4.5 ? "passes AA" : "fails AA"}</Badge></li>)}</ul>
          ) : (
            <div aria-hidden="true" className="flex flex-col gap-3 p-4" style={{ background: c.canvas, color: c.text, fontFamily: dna.typography.fontFamily, fontSize: dna.typography.baseSize, borderRadius: dna.radius.lg }}>
              <div className="flex flex-col gap-2 p-4" style={{ background: c.surface, borderRadius: dna.radius.default, boxShadow: { none: "none", low: "0 1px 3px rgba(15,23,42,.12)", medium: "0 4px 12px rgba(15,23,42,.18)" }[dna.shadow.style] }}>
                <span style={{ fontWeight: dna.typography.headingWeight, fontSize: "1.4em" }}>Heading sample</span>
                <span style={{ color: c.secondary }}>Secondary text on a surface.</span>
                {tab === "Typography" ? <code style={{ fontFamily: dna.typography.monoFontFamily }}>const token = &quot;mono&quot;;</code> : (
                  <span className="flex gap-2">
                    <span className="px-4 py-2 font-semibold" style={{ background: c.primary, color: c.onPrimary, borderRadius: dna.radius.sm }}>Primary action</span>
                    <span className="border px-4 py-2" style={{ borderColor: c.secondary, borderRadius: dna.radius.sm }}>Secondary</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </form>
  );
}
