"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Alert, Loading, PageHeader, Stepper } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import { isTestingConfig } from "@/lib/testing";
import { designTokensCss, designTokensJson } from "@/lib/tokens-export";
import type { ExportRow, ProjectDetail } from "@/lib/types";

function downloadText(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Export() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useLoad<ProjectDetail>(`/api/skills/${id}`);
  const [confirmed, setConfirmed] = useState(false);
  const [created, setCreated] = useState<ExportRow>();
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  if (!data) return <Loading error={error} retry={reload} />;
  const { project, config, report, files, stale, lastExport } = data;
  const ready = !!report && report.errors === 0 && !stale;
  const isTesting = isTestingConfig(config);
  const snapshot = created ?? (lastExport?.revision === project.revision ? lastExport : undefined);

  async function make() {
    setBusy(true); setFailure(undefined);
    try {
      setCreated(await api<ExportRow>(`/api/skills/${id}/export`, "POST", { expectedRevision: project.revision }));
    } catch (e) { setFailure((e as Error).message); reload(); }
    setBusy(false);
  }

  return (
    <>
      <Stepper step={5} skillId={id} builderType={config.project.builderType} />
      <PageHeader title="Skill Export & Package Manager" description="Create a snapshot of this revision and download it as a ZIP or individual files."><Link className="btn btn-secondary" href={`/skills/${id}/validate`}>Back to Validation</Link></PageHeader>
      {!ready && <Alert tone="warning">{stale ? "Settings changed after the files were generated." : "This revision has not passed validation."} <Link className="underline" href={`/skills/${id}/validate`}>Open the Validation Center</Link>.</Alert>}
      {failure && <Alert>{failure} <button type="button" className="font-semibold underline" onClick={make}>Retry</button></Alert>}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section className="card flex flex-col gap-3 text-sm lg:col-span-2">
          <p>Readiness: <strong>{report ? `${report.findings.filter((f) => f.passed).length}/${report.findings.length} checks passed, ${report.errors} errors` : "not validated"}</strong></p>
          <p>Version: <strong>{project.version}</strong> · Target: <strong>Google Antigravity</strong> (runtime not yet tested)</p>
          <h2 className="font-semibold">Files</h2>
          <ul className="font-mono text-xs">
            {files.map((f) => {
              const base = f.path.split("/").at(-1) ?? f.path;
              return (
                <li key={f.path} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2">
                  <span className="break-all">{f.path}</span>
                  <button
                    type="button"
                    className="btn btn-secondary min-h-8 px-3 py-1 font-sans text-xs"
                    onClick={() => downloadText(base, f.content, "text/markdown;charset=utf-8")}
                  >
                    Download
                  </button>
                </li>
              );
            })}
          </ul>
          {!isTesting && (
            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              <button
                type="button"
                className="btn btn-secondary text-xs"
                onClick={() => downloadText(`${project.slug}-tokens.json`, designTokensJson(config.designDna), "application/json;charset=utf-8")}
              >
                Export Tokens JSON
              </button>
              <button
                type="button"
                className="btn btn-secondary text-xs"
                onClick={() => downloadText(`${project.slug}-tokens.css`, designTokensCss(config.designDna), "text/css;charset=utf-8")}
              >
                Export CSS Variables
              </button>
            </div>
          )}
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I have reviewed these files and want to create a snapshot.</label>
          <div><button type="button" className="btn btn-primary" disabled={!ready || !confirmed || busy} onClick={make}>{busy ? "Generating…" : "Generate Package"}</button></div>
          {snapshot && ready && (
            <div role="status" className="rounded-xl bg-success-bg p-4">
              <p className="font-semibold">Package ready · {(snapshot.zip_bytes / 1024).toFixed(1)} KB</p>
              <p className="my-2 font-mono text-xs break-all">SHA-256 {snapshot.zip_sha256}</p>
              <a className="btn btn-primary" href={`/api/exports/${snapshot.id}/download`} download>Download Skill ZIP</a>
            </div>
          )}
        </section>
        <aside className="card text-sm">
          <h2 className="mb-2 font-semibold">Installation</h2>
          <ol className="list-decimal pl-5">
            <li>Extract the ZIP into <code className="break-all">&lt;workspace-root&gt;/.agents/skills/{project.slug}/</code></li>
            <li>Check that <code>SKILL.md</code> is at the root of that folder.</li>
            <li>Type <code>/{project.slug}</code>, or give a task that matches the description.</li>
          </ol>
        </aside>
      </div>
    </>
  );
}
