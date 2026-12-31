"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Field, Loading, PageHeader } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import { ALL_CATEGORIES, categoryLabel } from "@/lib/constants";
import type { SkillTemplate } from "@/lib/templates";
import { isTestingConfig } from "@/lib/testing";
import type { ProjectDetail } from "@/lib/types";

export default function TemplateLibraryPage() {
  const router = useRouter();
  const { data, error, reload } = useLoad<{ templates: SkillTemplate[] }>("/api/templates");
  const [query, setQuery] = useState("");
  const [builderFilter, setBuilderFilter] = useState<"all" | "frontend" | "testing">("all");
  const [category, setCategory] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>();

  const templates = data?.templates ?? [];
  const needle = query.trim().toLowerCase();
  const shown = templates.filter((t) => {
    const tType = isTestingConfig(t.config) ? "testing" : "frontend";
    return (
      (builderFilter === "all" || tType === builderFilter) &&
      (category === "all" || t.category === category) &&
      `${t.name} ${t.summary} ${t.modules.join(" ")}`.toLowerCase().includes(needle)
    );
  });

  async function applyTemplate(tpl: SkillTemplate) {
    setBusyId(tpl.id);
    setActionError(undefined);
    try {
      const created = await api<ProjectDetail>("/api/templates", "POST", { templateId: tpl.id });
      const target = isTestingConfig(created.config) ? "testing" : "visual";
      router.push(`/skills/${created.project.id}/${target}`);
    } catch (e) {
      setActionError((e as Error).message);
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader title="Template Library" description="Start from a curated Frontend (WCAG AA) or Testing (QA Strategy) template.">
        <Link className="btn btn-secondary" href="/skills/import">Import Skill</Link>
        <Link className="btn btn-primary" href="/skills/new">Create Custom Skill</Link>
      </PageHeader>
      {actionError && <Alert>{actionError}</Alert>}
      {!data ? (
        <Loading error={error} retry={reload} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Builder type filter">
            {([["all", "All"], ["frontend", "Frontend"], ["testing", "Testing"]] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={builderFilter === key}
                className={`btn min-h-9 px-3 py-1 text-xs ${builderFilter === key ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setBuilderFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="Search templates">
              {(props) => (
                <input
                  {...props}
                  type="search"
                  className="input"
                  placeholder="Dashboard, dark console, QA, Playwright…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              )}
            </Field>
            <Field label="Category">
              {(props) => (
                <select {...props} className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="all">All categories</option>
                  {ALL_CATEGORIES.map(([value, label]) => (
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
                const isTesting = isTestingConfig(tpl.config);
                const c = tpl.config.designDna.colors;
                const p = tpl.config.testing?.pyramid;
                return (
                  <article key={tpl.id} className="card flex flex-col gap-3">
                    {isTesting && p ? (
                      <div aria-hidden="true" className="flex h-14 flex-col justify-center gap-1.5 rounded-lg border border-line bg-subtle p-2.5">
                        <div className="flex h-4 w-full overflow-hidden rounded border border-line bg-surface">
                          <span className="bg-primary" style={{ width: `${p.unitPct}%` }} />
                          <span className="bg-success" style={{ width: `${p.integrationPct}%` }} />
                          <span className="bg-warning" style={{ width: `${p.e2ePct}%` }} />
                        </div>
                        <p className="font-mono text-[10px] text-muted">
                          Unit {p.unitPct}% · Integration {p.integrationPct}% · E2E {p.e2ePct}%
                        </p>
                      </div>
                    ) : (
                      <div aria-hidden="true" className="flex h-14 items-end gap-2 rounded-lg border border-line p-2" style={{ background: c.canvas }}>
                        {[c.surface, c.primary, c.secondary, c.text].map((hex, i) => (
                          <span key={i} className="size-7 rounded-md border border-line" style={{ background: hex }} />
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold">{tpl.name}</h2>
                        <p className="text-xs text-muted">
                          {categoryLabel(tpl.category)} · {isTesting ? `${tpl.config.testing?.coverageTarget ?? 80}% coverage target` : tpl.config.designDna.name}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={isTesting ? "warning" : "neutral"}>{isTesting ? "Testing" : "Frontend"}</Badge>
                        <Badge tone="success">Built-in</Badge>
                      </div>
                    </div>
                    <p className="text-sm text-muted">{tpl.summary}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tpl.modules.map((m) => (
                        <Badge key={m} tone="neutral">{m}</Badge>
                      ))}
                    </div>
                    {previewId === tpl.id && (
                      <div className="rounded-xl border border-line bg-subtle p-3 text-xs">
                        <p className="mb-1.5 font-semibold text-ink">Template preview</p>
                        <p className="mb-2 text-muted">{tpl.config.project.description}</p>
                        {isTesting && tpl.config.testing ? (
                          <p className="font-mono text-ink">
                            {tpl.config.testing.unitFramework} · {tpl.config.testing.e2eFramework} · {tpl.config.testing.strictness} ({tpl.config.testing.coverageTarget}% cov)
                          </p>
                        ) : (
                          <p className="font-mono text-ink">
                            {tpl.config.designDna.typography.fontFamily} · {tpl.config.layout?.template ?? "default"} layout · {tpl.config.motion?.preset ?? "none"} motion
                          </p>
                        )}
                      </div>
                    )}
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        className="btn btn-secondary flex-1"
                        aria-expanded={previewId === tpl.id}
                        onClick={() => setPreviewId(previewId === tpl.id ? null : tpl.id)}
                      >
                        {previewId === tpl.id ? "Hide Preview" : "Preview Details"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary flex-1"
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
