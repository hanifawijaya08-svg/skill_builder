"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Badge, Field, formatDate, Loading, PageHeader, Stepper } from "@/components/ui";
import { diffSkillConfigs } from "@/lib/ai/diff";
import { api, useLoad } from "@/lib/client";
import type { ProjectDetail, SnapshotRow, SnapshotSource } from "@/lib/types";

const SOURCE_LABELS: Record<SnapshotSource, { text: string; tone: "neutral" | "success" | "warning" }> = {
  manual: { text: "Manual", tone: "neutral" },
  export: { text: "Export", tone: "success" },
  "pre-restore": { text: "Pre-restore", tone: "warning" },
};

export default function VersionHistory() {
  const { id } = useParams<{ id: string }>();
  const detailLoad = useLoad<ProjectDetail>(`/api/skills/${id}`);
  const snapsLoad = useLoad<{ snapshots: SnapshotRow[] }>(`/api/skills/${id}/snapshots`);
  const [label, setLabel] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string }>();

  const reloadAll = () => {
    detailLoad.reload();
    snapsLoad.reload();
  };

  if (!detailLoad.data || !snapsLoad.data) {
    return <Loading error={detailLoad.error ?? snapsLoad.error} retry={reloadAll} />;
  }

  const project = detailLoad.data.project;
  const builderType = detailLoad.data.config.project.builderType;
  const isTesting = builderType === "testing";
  const snapshots = snapsLoad.data.snapshots;
  const previewSnap = previewId ? snapshots.find((s) => s.id === previewId) ?? null : null;
  const previewDiffs = previewSnap ? diffSkillConfigs(detailLoad.data.config, previewSnap.config) : [];

  async function createCheckpoint(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(undefined);
    try {
      await api<SnapshotRow>(`/api/skills/${id}/snapshots`, "POST", { label });
      setLabel("");
      setMessage({ tone: "success", text: "Checkpoint saved." });
      reloadAll();
    } catch (err) {
      setMessage({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function restore(s: SnapshotRow) {
    if (!confirm(`Restore "${s.label}" (rev ${s.revision})? A Pre-restore backup of your current state will be saved automatically first.`)) return;
    setBusy(true);
    setMessage(undefined);
    try {
      await api<ProjectDetail>(`/api/skills/${id}/snapshots/${s.id}/restore`, "POST", { expectedRevision: project.revision });
      setMessage({ tone: "success", text: `Restored "${s.label}". Revalidate before exporting.` });
      reloadAll();
    } catch (err) {
      setMessage({ tone: "danger", text: (err as Error).message });
      reloadAll();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Stepper step={5} skillId={id} builderType={builderType} />
      <PageHeader title="Version History" description={`Checkpoints and restore points for ${project.display_name} (current rev ${project.revision}).`}>
        <Link className="btn btn-secondary" href={`/skills/${id}/${isTesting ? "testing" : "visual"}`}>
          {isTesting ? "Strategy Studio" : "Visual Studio"}
        </Link>
        <Link className="btn btn-secondary" href={`/skills/${id}/instructions`}>Back to Editor</Link>
      </PageHeader>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      <form onSubmit={createCheckpoint} className="card mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <Field label="Checkpoint label (optional)" hint={`Leave blank to save as "v${project.version} · rev ${project.revision}".`}>
            {(props) => (
              <input
                {...props}
                className="input"
                maxLength={120}
                placeholder="Before changing typography"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            )}
          </Field>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save Checkpoint"}
        </button>
      </form>

      {previewSnap && (
        <section aria-label="Snapshot comparison preview" className="card mb-6 flex flex-col gap-3 border-primary">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">Preview Changes: {previewSnap.label} (rev {previewSnap.revision})</h2>
              <p className="text-xs text-muted">Comparing current configuration (rev {project.revision}) with the selected snapshot.</p>
            </div>
            <Badge tone="neutral">{previewDiffs.length} field difference(s)</Badge>
          </div>
          {!previewDiffs.length ? (
            <p className="rounded-lg bg-subtle p-3 text-xs text-muted">No configuration differences detected.</p>
          ) : (
            <ul className="max-h-64 divide-y divide-line overflow-auto rounded-xl border border-line text-xs">
              {previewDiffs.map((item) => (
                <li key={item.path} className="flex flex-col gap-1 p-2.5">
                  <span className="font-mono font-semibold text-ink break-all">{item.path}</span>
                  <div className="flex flex-wrap gap-2 font-mono">
                    <span className="rounded bg-danger-bg px-1.5 py-0.5 text-danger break-all">- {item.before}</span>
                    <span className="rounded bg-success-bg px-1.5 py-0.5 text-success break-all">+ {item.after}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary text-xs" disabled={busy} onClick={() => restore(previewSnap)}>
              Confirm Restore
            </button>
            <button type="button" className="btn btn-secondary text-xs" onClick={() => setPreviewId(null)}>
              Close Preview
            </button>
          </div>
        </section>
      )}

      {!snapshots.length ? (
        <div className="card text-sm text-muted">No checkpoints yet. Save a manual checkpoint above or export a validated package.</div>
      ) : (
        <>
          <div className="card hidden overflow-x-auto p-0 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-subtle text-muted">
                <tr>
                  {["Label", "Source", "Version", "Revision", "Files", "Created", "Action"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {snapshots.map((s) => {
                  const meta = SOURCE_LABELS[s.source] ?? SOURCE_LABELS.manual;
                  return (
                    <tr key={s.id} className="border-t border-line align-middle">
                      <td className="px-4 py-3 font-medium">{s.label}</td>
                      <td className="px-4 py-3"><Badge tone={meta.tone}>{meta.text}</Badge></td>
                      <td className="px-4 py-3 font-mono text-xs">{s.version}</td>
                      <td className="px-4 py-3 font-mono text-xs">rev {s.revision}</td>
                      <td className="px-4 py-3">{s.files.length}</td>
                      <td className="px-4 py-3">{formatDate(s.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className="btn btn-secondary" onClick={() => setPreviewId(s.id)} aria-label={`Preview changes for ${s.label}`}>
                            Preview Changes
                          </button>
                          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => restore(s)} aria-label={`Restore ${s.label}`}>
                            Restore
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="flex flex-col gap-3 md:hidden">
            {snapshots.map((s) => {
              const meta = SOURCE_LABELS[s.source] ?? SOURCE_LABELS.manual;
              return (
                <li key={s.id} className="card flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{s.label}</p>
                    <Badge tone={meta.tone}>{meta.text}</Badge>
                  </div>
                  <p className="text-xs text-muted">v{s.version} · rev {s.revision} · {s.files.length} file(s)</p>
                  <p className="text-xs text-muted">{formatDate(s.created_at)}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-secondary" onClick={() => setPreviewId(s.id)} aria-label={`Preview changes for ${s.label}`}>
                      Preview Changes
                    </button>
                    <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => restore(s)} aria-label={`Restore ${s.label}`}>
                      Restore
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
