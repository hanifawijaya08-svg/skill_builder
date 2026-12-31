"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useRegenerate } from "@/components/regenerate-dialog";
import { Alert, Badge, Loading, PageHeader, Stepper } from "@/components/ui";
import { api } from "@/lib/client";
import type { Finding, ProjectDetail } from "@/lib/types";

const FILTERS: [string, (f: Finding) => boolean][] = [
  ["All", () => true],
  ["Errors", (f) => !f.passed && f.severity === "error"],
  ["Warnings", (f) => !f.passed && f.severity === "warning"],
  ["Passed", (f) => f.passed],
];

export default function Validate() {
  const { id } = useParams<{ id: string }>();
  const { runRegenerate, dialog } = useRegenerate();
  const [detail, setDetail] = useState<ProjectDetail>();
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (work: () => Promise<ProjectDetail | null>) => {
    setBusy(true); setError(undefined);
    try { const d = await work(); if (d) setDetail(d); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }, []);
  const check = useCallback(() => api<ProjectDetail>(`/api/skills/${id}/validate`, "POST"), [id]);
  const load = useCallback(() => run(async () => {
    const d = await api<ProjectDetail>(`/api/skills/${id}`);
    return d.files.length && !d.report ? check() : d;
  }), [id, run, check]);
  useEffect(() => void load(), [load]);

  if (!detail) return <Loading error={error} retry={load} />;
  const { report, stale, files } = detail;
  const findings = report?.findings ?? [];
  const shown = findings.filter(FILTERS.find(([n]) => n === filter)![1]).sort((a, b) => Number(a.passed) - Number(b.passed) || a.severity.localeCompare(b.severity));
  const ready = !!report && report.errors === 0 && !stale;

  return (
    <>
      <Stepper step={5} skillId={id} builderType={detail.config.project.builderType} />
      <PageHeader title="Skill Validation Center" description={`Package checks for ${detail.project.slug}.`}>
        <Link className="btn btn-secondary" href={`/skills/${id}/instructions`}>Back to Editor</Link>
        <button type="button" className="btn btn-secondary" disabled={busy || !files.length} onClick={() => run(check)}>{busy ? "Checking…" : "Revalidate"}</button>
        {ready ? <Link className="btn btn-primary" href={`/skills/${id}/export`}>Continue to Export</Link> : <button type="button" className="btn btn-primary" disabled>Continue to Export</button>}
      </PageHeader>
      {error && <Alert>{error}</Alert>}
      {!files.length && <Alert tone="warning">There are no files to check yet. <Link className="underline" href={`/skills/${id}/rules`}>Generate the instructions</Link>.</Alert>}
      {stale && files.length > 0 && <Alert tone="warning">Settings changed after the files were generated, so export is locked. <button type="button" className="font-semibold underline" onClick={() => run(async () => ((await runRegenerate(id)) ? check() : null))}>Regenerate and revalidate</button></Alert>}
      {report && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <Badge tone={report.errors ? "danger" : "success"}>
              {report.errors ? `Package check blocked (${report.errors} errors)` : "Package format check passed"}
            </Badge>
            <Badge tone="neutral">Revision checked: rev {report.revision}</Badge>
            <Badge tone="warning">Platform runtime test: not yet performed</Badge>
          </div>
          <div role="status" aria-live="polite" className="mb-4">
            <Alert tone={report.errors ? "danger" : report.warnings ? "warning" : "success"}>{report.errors} error(s), {report.warnings} warning(s), {findings.filter((f) => f.passed).length} of {findings.length} checks passed on rev {report.revision}. {report.errors ? "Export is blocked." : ""}</Alert>
          </div>
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter findings">
            {FILTERS.map(([name, test]) => <button key={name} type="button" aria-pressed={filter === name} className={`btn ${filter === name ? "btn-primary" : "btn-secondary"}`} onClick={() => setFilter(name)}>{name} ({findings.filter(test).length})</button>)}
          </div>
          <ul className="flex flex-col gap-3">
            {shown.map((f) => (
              <li key={f.ruleId} className="card">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={f.passed ? "success" : f.severity === "error" ? "danger" : "warning"}>{f.passed ? "✓ Passed" : f.severity === "error" ? "✕ Error" : "! Warning"}</Badge>
                  <span className="font-mono text-xs text-muted">{f.ruleId}</span>
                  <h2 className="font-semibold">{f.title}</h2>
                </div>
                {!f.passed && (
                  <div className="mt-2 text-sm">
                    <p>{f.message}</p>
                    <p className="text-muted">How to fix: {f.fix}</p>
                    {f.file && files.some((x) => x.path === f.file) && <Link className="btn btn-secondary mt-2" href={`/skills/${id}/instructions?file=${encodeURIComponent(f.file)}${f.line ? `&line=${f.line}` : ""}`}>Open in Editor</Link>}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">Info: Package format checks do not verify runtime behavior in ChatGPT, Claude, Codex, Copilot, or Antigravity, nor prove that generated UI code meets WCAG.</p>
        </>
      )}
      {dialog}
    </>
  );
}
