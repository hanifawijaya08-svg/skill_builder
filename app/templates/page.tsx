"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Field, Loading, PageHeader } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import { CATEGORIES } from "@/lib/constants";
import type { SkillTemplate } from "@/lib/templates";
import type { ProjectDetail } from "@/lib/types";

export default function TemplateLibraryPage() {
  const router = useRouter();
  const { data, error, reload } = useLoad<{ templates: SkillTemplate[] }>("/api/templates");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>();

  const templates = data?.templates ?? [];
  const needle = query.trim().toLowerCase();
  const shown = templates.filter(
    (t) =>
      (category === "all" || t.category === category) &&
      `${t.name} ${t.summary} ${t.modules.join(" ")}`.toLowerCase().includes(needle),
  );

  const catLabel = (value: string) => CATEGORIES.find(([v]) => v === value)?.[1] ?? value;

  async function applyTemplate(tpl: SkillTemplate) {
    setBusyId(tpl.id);
    setActionError(undefined);
    try {
      const created = await api<ProjectDetail>("/api/templates", "POST", { templateId: tpl.id });
      router.push(`/skills/${created.project.id}/visual`);
    } catch (e) {
      setActionError((e as Error).message);
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader title="Template Library" description="Start from a curated, WCAG AA-checked skill template configured across M1–M3 modules.">
        <Link className="btn btn-secondary" href="/skills/import">Import Skill</Link>
        <Link className="btn btn-primary" href="/skills/new">Create Custom Skill</Link>
      </PageHeader>
      {actionError && <Alert>{actionError}</Alert>}
      {!data ? (
        <Loading error={error} retry={reload} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="Search templates">
              {(props) => (
                <input
                  {...props}
                  type="search"
                  className="input"
                  placeholder="Dashboard, dark console, auth…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              )}
            </Field>
            <Field label="Category">
              {(props) => (
                <select {...props} className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="all">All categories</option>
                  {CATEGORIES.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              )}
            </Field>
          </div>

          {!shown.length ? (
            <div className="card text-sm font-semibold">No matching templates.</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {shown.map((tpl) => {
                const c = tpl.config.designDna.colors;
                return (
                  <article key={tpl.id} className="card flex flex-col gap-3">
                    <div aria-hidden="true" className="flex h-14 items-end gap-2 rounded-lg border border-line p-2" style={{ background: c.canvas }}>
                      {[c.surface, c.primary, c.secondary, c.text].map((hex, i) => (
                        <span key={i} className="size-7 rounded-md border border-line" style={{ background: hex }} />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold">{tpl.name}</h2>
                        <p className="text-xs text-muted">{catLabel(tpl.category)} · {tpl.config.designDna.name}</p>
                      </div>
                      <Badge tone="success">Built-in</Badge>
                    </div>
                    <p className="text-sm text-muted">{tpl.summary}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tpl.modules.map((m) => (
                        <Badge key={m} tone="neutral">{m}</Badge>
                      ))}
                    </div>
                    <div className="mt-auto pt-2">
                      <button
                        type="button"
                        className="btn btn-primary w-full"
                        disabled={busyId === tpl.id}
                        onClick={() => applyTemplate(tpl)}
                        aria-label={`Use template ${tpl.name}`}
                      >
                        {busyId === tpl.id ? "Creating…" : "Use Template"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
