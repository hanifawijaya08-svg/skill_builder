"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SaveError } from "@/components/save-status";
import { Badge, Field, Loading, PageHeader, Stepper } from "@/components/ui";
import { useLoad, useProject } from "@/lib/client";
import { contrastRatio, textPairs } from "@/lib/contrast";
import { designTokensCss, designTokensJson } from "@/lib/tokens-export";
import type { DnaEntry } from "@/lib/types";

function downloadText(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const isDark = (d: DnaEntry) => contrastRatio(d.tokens.colors.canvas, "#000000") < 5;

type Props = { entries: DnaEntry[]; initial: string; skillId?: string; onApply?: (e: DnaEntry) => void };

function Library({ entries, initial, skillId, onApply }: Props) {
  const [tab, setTab] = useState<"all" | "builtin" | "custom">("all");
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("all");
  const [selected, setSelected] = useState(initial);
  const groups = { all: entries, builtin: entries.filter((e) => e.builtin), custom: entries.filter((e) => !e.builtin) };
  const shown = groups[tab].filter((e) => e.tokens.name.toLowerCase().includes(q.trim().toLowerCase()) && (mode === "all" || isDark(e) === (mode === "dark")));
  const current = entries.find((e) => e.id === selected) ?? entries[0];
  const suffix = skillId ? `&skill=${skillId}` : "";
  const worst = Math.min(...textPairs(current.tokens.colors).map((p) => p.ratio));

  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Preset source">
        {([["all", "All"], ["builtin", "Built-in"], ["custom", "Custom"]] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} className={`btn ${tab === key ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab(key)}>{label} ({groups[key].length})</button>
        ))}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="Search Design DNA">{(p) => <input {...p} type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} />}</Field>
        <Field label="Theme mode">{(p) => <select {...p} className="input" value={mode} onChange={(e) => setMode(e.target.value)}><option value="all">All modes</option><option value="light">Light</option><option value="dark">Dark</option></select>}</Field>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <fieldset className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <legend className="sr-only">Design DNA presets</legend>
          {!shown.length && <p className="card text-sm">No matching Design DNA.</p>}
          {shown.map((e) => (
            <label key={e.id} className={`card flex cursor-pointer flex-col gap-3 ${selected === e.id ? "border-2 border-primary" : ""}`}>
              <span aria-hidden="true" className="flex h-16 items-end gap-2 rounded-lg border border-line p-2" style={{ background: e.tokens.colors.canvas }}>
                {[e.tokens.colors.surface, e.tokens.colors.primary, e.tokens.colors.secondary, e.tokens.colors.text].map((c, i) => <span key={i} className="size-8 rounded-md border border-line" style={{ background: c }} />)}
              </span>
              <span className="flex items-center gap-2"><input type="radio" name="dna" checked={selected === e.id} onChange={() => setSelected(e.id)} className="size-4" /><span className="font-semibold">{e.tokens.name}</span></span>
              <span className="text-sm text-muted">{e.description}</span>
              <span className="text-xs text-muted">{e.tokens.typography.fontFamily} · {e.tokens.radius.default}px radius · {e.builtin ? "Built-in" : `Custom v${e.version}`} · {isDark(e) ? "Dark" : "Light"}</span>
              {selected === e.id && <span><Badge tone="success">✓ Selected</Badge></span>}
            </label>
          ))}
        </fieldset>
        <aside className="card flex flex-col gap-3">
          <h2 className="font-semibold">Selected Design DNA</h2>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {[["Name", current.tokens.name], ["Typography", `${current.tokens.typography.fontFamily} / ${current.tokens.typography.monoFontFamily}`], ["Radius", `${current.tokens.radius.sm}–${current.tokens.radius.lg}px`], ["Density", current.tokens.density], ["Lowest text contrast", `${worst.toFixed(1)}:1`]].map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
          </dl>
          {onApply && <button type="button" className="btn btn-primary" onClick={() => onApply(current)}>Apply &amp; Continue to Rules</button>}
          {!current.builtin && <Link className="btn btn-secondary" href={`/design-dna/${current.id}?x=1${suffix}`}>Edit</Link>}
          <Link className={`btn ${onApply ? "btn-secondary" : "btn-primary"}`} href={`/design-dna/new?from=${current.id}${suffix}`}>Duplicate &amp; Customize</Link>
          <div className="flex flex-wrap gap-2 border-t border-line pt-3">
            <button
              type="button"
              className="btn btn-secondary flex-1 text-xs"
              onClick={() => downloadText(`${current.id}-tokens.json`, designTokensJson(current.tokens), "application/json;charset=utf-8")}
            >
              Export JSON
            </button>
            <button
              type="button"
              className="btn btn-secondary flex-1 text-xs"
              onClick={() => downloadText(`${current.id}-tokens.css`, designTokensCss(current.tokens), "text/css;charset=utf-8")}
            >
              Export CSS
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}

const useSelectedParam = () => {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => setValue(new URLSearchParams(window.location.search).get("selected") ?? ""), []);
  return value;
};

export function SidebarLibrary() {
  const { data, error, reload } = useLoad<{ entries: DnaEntry[] }>("/api/design-dna");
  const selected = useSelectedParam();
  return (
    <>
      <PageHeader title="Design DNA Library" description="Browse and customize reusable design system presets."><Link className="btn btn-primary" href="/design-dna/new">New Custom DNA</Link></PageHeader>
      {!data || selected === null ? <Loading error={error} retry={reload} /> : <Library entries={data.entries} initial={selected || data.entries[0].id} />}
    </>
  );
}

export function FlowLibrary({ skillId }: { skillId: string }) {
  const router = useRouter();
  const p = useProject(skillId);
  const { data, error, reload } = useLoad<{ entries: DnaEntry[] }>("/api/design-dna");
  const selected = useSelectedParam();

  const apply = async (e: DnaEntry) => {
    const now = p.config!.designDna;
    if (now.sourceDnaId !== e.id || now.sourceDnaVersion !== e.version) p.change((c) => ({ ...c, designDna: { ...e.tokens, sourceDnaId: e.id, sourceDnaVersion: e.version } }));
    if (await p.flush()) router.push(`/skills/${skillId}/rules`);
  };

  return (
    <>
      <Stepper step={3} skillId={skillId} />
      <PageHeader title="Design DNA Library" description="The selected tokens are copied into this skill.">
        <Link className="btn btn-secondary" href={`/skills/${skillId}/details`}>Back to Skill Details</Link>
        <Link className="btn btn-secondary" href={`/design-dna/new?skill=${skillId}`}>New Custom DNA</Link>
      </PageHeader>
      <SaveError error={p.error} reload={p.load} />
      {!data || !p.config || selected === null ? <Loading error={error} retry={reload} />
        : <Library entries={data.entries} initial={selected || p.config.designDna.sourceDnaId || data.entries[0].id} skillId={skillId} onApply={apply} />}
    </>
  );
}
