"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useRegenerate } from "@/components/regenerate-dialog";
import { SaveError, SavePill } from "@/components/save-status";
import { Alert, Field, Loading, PageHeader, Stepper } from "@/components/ui";
import { useProject } from "@/lib/client";
import { RULE_CATALOG, type RuleKey } from "@/lib/rules";
import { isTestingConfig, TESTING_PROFILES, TESTING_RULE_CATALOG } from "@/lib/testing";
import type { Rules } from "@/lib/types";

const FRONTEND_TABS: { label: string; keys: [RuleKey, string][] }[] = [
  { label: "Core Principles & Stack", keys: [["stack", "Target implementation stack (at least 1)"], ["guardrails", "Code quality guardrails"]] },
  { label: "Components & Layout", keys: [["components", "Component, state and layout rules"]] },
  { label: "Workflow Order", keys: [["workflow", "Agent workflow order (at least 1 step)"]] },
  { label: "Accessibility", keys: [["accessibility", "Accessibility rules, WCAG 2.2 AA (at least 1)"]] },
];
const TESTING_TABS: { label: string; keys: [RuleKey, string][] }[] = [
  { label: "Test Stack & Guardrails", keys: [["stack", "Target testing stack (at least 1)"], ["guardrails", "Test quality guardrails"]] },
  { label: "Patterns & Anti-Flaky", keys: [["components", "Deterministic patterns, cleanup & edge-case rules"]] },
  { label: "Workflow Order", keys: [["workflow", "Agent testing workflow order (at least 1 step)"]] },
  { label: "Security & Release Gate", keys: [["accessibility", "Security, RLS & release gate rules (at least 1)"]] },
];
const get = (r: Rules, k: RuleKey) => (k === "accessibility" ? r.accessibility.rules : r[k]);
const put = (r: Rules, k: RuleKey, list: string[]): Rules => (k === "accessibility" ? { ...r, accessibility: { ...r.accessibility, rules: list } } : { ...r, [k]: list });

function RuleList({ title, ruleKey, selected, onChange, catalogSource }: { title: string; ruleKey: RuleKey; selected: string[]; onChange: (list: string[]) => void; catalogSource: Record<RuleKey, { text: string; on: boolean }[]> }) {
  const [draft, setDraft] = useState("");
  const catalog = catalogSource[ruleKey].map((o) => o.text);
  const ordered = ruleKey === "workflow";
  // Workflow keeps the chosen order first; the other lists keep the catalog order.
  const options = ordered ? [...selected, ...catalog.filter((t) => !selected.includes(t))] : [...catalog, ...selected.filter((t) => !catalog.includes(t))];
  const move = (i: number, by: number) => { const next = [...selected]; [next[i], next[i + by]] = [next[i + by], next[i]]; onChange(next); };
  const add = () => { const t = draft.trim(); if (t && !selected.includes(t)) onChange([...selected, t]); setDraft(""); };

  return (
    <fieldset className="mb-5">
      <legend className="mb-2 font-semibold">{title}</legend>
      <ul className="flex flex-col gap-2">
        {options.map((text) => {
          const i = selected.indexOf(text);
          return (
            <li key={text} className="flex items-center gap-2 rounded-[10px] border border-line px-3 py-2">
              <label className="flex flex-1 items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={i >= 0} onChange={() => onChange(i >= 0 ? selected.filter((t) => t !== text) : [...selected, text])} />{ordered && i >= 0 ? `${i + 1}. ` : ""}{text}</label>
              {ordered && i >= 0 && (
                <span className="flex gap-1">
                  <button type="button" className="btn btn-secondary" aria-label={`Move up: ${text}`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="btn btn-secondary" aria-label={`Move down: ${text}`} disabled={i === selected.length - 1} onClick={() => move(i, 1)}>↓</button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex items-end gap-2">
        <div className="flex-1"><Field label="Add your own rule">{(p) => <input {...p} className="input" maxLength={300} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />}</Field></div>
        <button type="button" className="btn btn-secondary" onClick={add}>Add</button>
      </div>
    </fieldset>
  );
}

export default function RulesWizard() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const p = useProject(id);
  const { runRegenerate, dialog } = useRegenerate();
  const [tab, setTab] = useState(0);
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  if (!p.config) return <Loading error={p.error?.message} retry={p.load} />;
  const { rules } = p.config;
  const isTesting = isTestingConfig(p.config);
  const tabs = isTesting ? TESTING_TABS : FRONTEND_TABS;
  const catalogSource = isTesting ? TESTING_RULE_CATALOG : RULE_CATALOG;
  const profileLabel = isTesting ? TESTING_PROFILES.find((x) => x.id === p.config!.testing?.profile)?.label ?? "Custom" : "";

  const missing = ([["stack", "a target stack"], ["workflow", "a workflow step"], ["accessibility", isTesting ? "a security/release rule" : "an accessibility rule"]] as const).filter(([k]) => !get(rules, k).length).map(([, label]) => label);
  const count = tabs.flatMap((t) => t.keys).reduce((n, [k]) => n + get(rules, k).length, 0);

  const onKey = (e: React.KeyboardEvent) => {
    const to = e.key === "ArrowRight" ? (tab + 1) % 4 : e.key === "ArrowLeft" ? (tab + 3) % 4 : e.key === "Home" ? 0 : e.key === "End" ? 3 : null;
    if (to === null) return;
    e.preventDefault(); setTab(to); document.getElementById(`tab-${to}`)?.focus();
  };

  async function generate() {
    setBusy(true); setFailure(undefined);
    try {
      if ((await p.flush()) && (await runRegenerate(id))) return router.push(`/skills/${id}/instructions`);
    } catch (e) {
      setFailure((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <Stepper step={4} skillId={id} builderType={p.config.project.builderType} />
      <PageHeader title={isTesting ? "Testing Rules Wizard" : "Guided Builder Wizard"} description="Choose the rules the agent must follow."><SavePill status={p.status} /></PageHeader>
      <SaveError error={p.error} reload={p.load} />
      {failure && <Alert>{failure}</Alert>}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div role="tablist" aria-label="Rule sections" onKeyDown={onKey} className="mb-4 flex flex-wrap gap-2">
            {tabs.map((t, i) => <button key={t.label} id={`tab-${i}`} type="button" role="tab" aria-selected={tab === i} aria-controls="rule-panel" tabIndex={tab === i ? 0 : -1} className={`btn ${tab === i ? "btn-primary" : "btn-secondary"}`} onClick={() => setTab(i)}>{t.label}</button>)}
          </div>
          <div id="rule-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tabs[tab].keys.map(([key, title]) => <RuleList key={key} ruleKey={key} title={title} catalogSource={catalogSource} selected={get(rules, key)} onChange={(list) => p.change((c) => ({ ...c, rules: put(c.rules, key, list) }))} />)}
          </div>
        </section>
        <aside className="card flex flex-col gap-3 text-sm">
          <h2 className="font-semibold">Configuration Summary</h2>
          <p>{count} rules selected</p>
          <p>Skill: <strong>{p.config.project.displayName}</strong></p>
          {isTesting ? (
            <p>Strategy: <strong>{profileLabel}</strong></p>
          ) : (
            <p>Design DNA: <strong>{p.config.designDna.name}</strong></p>
          )}
          <p id="generate-reason" className="text-muted">{missing.length ? `To generate, add ${missing.join(", ")}.` : "Ready to generate."}</p>
          <button type="button" className="btn btn-primary" aria-describedby="generate-reason" disabled={busy || missing.length > 0} onClick={generate}>{busy ? "Generating…" : "Generate Skill Instructions"}</button>
          <button type="button" className="btn btn-secondary" onClick={() => p.flush()}>Save Draft</button>
          <Link className="btn btn-secondary" href={`/skills/${id}/${isTesting ? "testing" : "design"}`}>
            {isTesting ? "Back to Test Strategy" : "Back to Design DNA"}
          </Link>
        </aside>
      </div>
      {dialog}
    </>
  );
}
