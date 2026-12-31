"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Loading, PageHeader, Stepper } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import { buildCombinedMarkdown, EXPORT_PLATFORMS, type ExportPlatformId } from "@/lib/platform-export";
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
  const [platform, setPlatform] = useState<ExportPlatformId>("antigravity");
  const [confirmed, setConfirmed] = useState(false);
  const [created, setCreated] = useState<ExportRow>();
  const [failure, setFailure] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!data) return <Loading error={error} retry={reload} />;
  const { project, config, report, files, stale, lastExport } = data;
  const ready = !!report && report.errors === 0 && !stale;
  const isTesting = isTestingConfig(config);
  const snapshot = created ?? (lastExport?.revision === project.revision ? lastExport : undefined);
  const selectedPlatform = EXPORT_PLATFORMS.find((p) => p.id === platform) ?? EXPORT_PLATFORMS[0];
  const combined = files.length ? buildCombinedMarkdown(config, files, platform) : null;
  const exportOutdated = Boolean(lastExport && lastExport.revision < project.revision);

  async function make() {
    setBusy(true); setFailure(undefined);
    try {
      setCreated(await api<ExportRow>(`/api/skills/${id}/export`, "POST", { expectedRevision: project.revision }));
    } catch (e) { setFailure((e as Error).message); reload(); }
    setBusy(false);
  }

  async function copyCombined() {
    if (!combined) return;
    try {
      await navigator.clipboard.writeText(combined.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailure("Could not copy to clipboard. Use Download Combined .md instead.");
    }
  }

  return (
    <>
      <Stepper step={5} skillId={id} builderType={config.project.builderType} />
      <PageHeader title="Skill Export & Package Manager" description="Choose a destination platform and export an Agent Skills ZIP or a single Combined Markdown file.">
        <Link className="btn btn-secondary" href={`/skills/${id}/validate`}>Back to Validation</Link>
      </PageHeader>
      {!ready && (
        <Alert tone="warning">
          {stale ? "Settings changed after the files were generated." : "This revision has not passed validation."}{" "}
          <Link className="underline" href={`/skills/${id}/validate`}>Open the Validation Center</Link>.
        </Alert>
      )}
      {failure && <Alert>{failure} <button type="button" className="font-semibold underline" onClick={make}>Retry</button></Alert>}

      <section className="card mb-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Destination Platform</h2>
          <Badge tone="neutral">Standard: Agent Skills</Badge>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5" role="group" aria-label="Export target platform">
          {EXPORT_PLATFORMS.map((p) => {
            const active = platform === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => { setPlatform(p.id); setCopied(false); }}
                className={`rounded-xl border p-3 text-left text-xs transition-colors ${active ? "border-2 border-primary bg-subtle" : "border-line bg-surface hover:border-primary"}`}
              >
                <span className="block font-semibold text-ink">{p.label}</span>
                <span className="mt-1 block text-muted">{p.recommendedFormat === "zip" ? "ZIP / Markdown" : "Combined .md"}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted">{selectedPlatform.summary}</p>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section className="card flex flex-col gap-3 text-sm lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span>Revision: <strong>rev {project.revision}</strong></span>
            <span>·</span>
            <span>Last ZIP export: <strong>{lastExport ? `rev ${lastExport.revision}` : "Not exported yet"}</strong></span>
            {exportOutdated && <Badge tone="warning">Export outdated</Badge>}
          </div>
          <p>
            Format check: <strong>{report ? `${report.findings.filter((f) => f.passed).length}/${report.findings.length} checks passed, ${report.errors} errors (rev ${report.revision})` : "not validated"}</strong>
          </p>
          <p>Version: <strong>{project.version}</strong> · Runtime test: <strong>Not yet tested in {selectedPlatform.label}</strong></p>

          {combined && (
            <div className="flex flex-col gap-2 rounded-xl border border-line bg-subtle/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink">Combined Markdown ({selectedPlatform.label})</p>
                <Badge tone="neutral">{combined.filename}</Badge>
              </div>
              <p className="text-xs text-muted">Ideal for ChatGPT, Claude Projects, Copilot, or pasting directly into a conversation.</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary text-xs"
                  onClick={() => downloadText(combined.filename, combined.content, "text/markdown;charset=utf-8")}
                >
                  Download Combined .md
                </button>
                <button
                  type="button"
                  className="btn btn-secondary text-xs"
                  onClick={copyCombined}
                >
                  {copied ? "Copied!" : "Copy Combined Markdown"}
                </button>
              </div>
            </div>
          )}

          <h2 className="font-semibold">Individual Files</h2>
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
          <label className="flex items-start gap-3 border-t border-line pt-3"><input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I have reviewed these files and want to create a snapshot.</label>
          <div><button type="button" className="btn btn-primary" disabled={!ready || !confirmed || busy} onClick={make}>{busy ? "Generating…" : "Generate Package"}</button></div>
          {snapshot && ready && (
            <div role="status" className="rounded-xl bg-success-bg p-4">
              <p className="font-semibold">Package ready · {(snapshot.zip_bytes / 1024).toFixed(1)} KB</p>
              <p className="my-2 font-mono text-xs break-all">SHA-256 {snapshot.zip_sha256}</p>
              <a className="btn btn-primary" href={`/api/exports/${snapshot.id}/download`} download>Download Skill ZIP</a>
            </div>
          )}
        </section>
        <aside className="card flex flex-col gap-3 text-sm">
          <h2 className="font-semibold">Install in {selectedPlatform.label}</h2>
          <ol className="list-decimal space-y-1.5 pl-5">
            {selectedPlatform.installSteps(project.slug).map((step, i) => (
              <li key={i} className="break-words">{step}</li>
            ))}
          </ol>
          <p className="rounded-lg bg-subtle p-3 text-xs text-muted">{selectedPlatform.honestNote}</p>
        </aside>
      </div>
    </>
  );
}
