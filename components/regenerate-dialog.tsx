"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { requestRegenerate, type RegenerateDiffFile } from "@/lib/regenerate";
import type { ProjectDetail } from "@/lib/types";

type PendingConflict = {
  id: string;
  message: string;
  files: RegenerateDiffFile[];
  resolve: (value: ProjectDetail | null) => void;
  reject: (reason: unknown) => void;
};

export function useRegenerate() {
  const [conflict, setConflict] = useState<PendingConflict | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (conflict && !el.open) el.showModal();
    if (!conflict && el.open) el.close();
  }, [conflict]);

  const runRegenerate = useCallback(async (id: string): Promise<ProjectDetail | null> => {
    const res = await requestRegenerate(id);
    if (res.status === "ok") return res.detail;
    return new Promise<ProjectDetail | null>((resolve, reject) => {
      setConflict({ id, message: res.message, files: res.files, resolve, reject });
    });
  }, []);

  const cancel = useCallback(() => {
    setConflict((current) => {
      current?.resolve(null);
      return null;
    });
    setBusy(false);
  }, []);

  const confirmOverwrite = useCallback(async () => {
    if (!conflict || busy) return;
    setBusy(true);
    const current = conflict;
    try {
      const res = await requestRegenerate(current.id, true);
      setConflict(null);
      setBusy(false);
      if (res.status === "ok") current.resolve(res.detail);
      else current.resolve(null);
    } catch (err) {
      setConflict(null);
      setBusy(false);
      current.reject(err);
    }
  }, [conflict, busy]);

  const dialog = conflict ? (
    <dialog
      ref={dialogRef}
      aria-labelledby="regen-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel();
      }}
      className="m-auto max-h-[85vh] w-[min(92vw,56rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-ink shadow-xl backdrop:bg-ink/40"
    >
      <div className="flex flex-col gap-4">
        <div>
          <h2 id="regen-dialog-title" className="text-lg font-bold">Replace manual edits in generated sections?</h2>
          <p className="mt-1 text-sm text-muted">{conflict.message} Your Custom instructions sections are kept.</p>
        </div>
        <div className="flex flex-col gap-4">
          {conflict.files.map((file) => (
            <section key={file.path} className="flex flex-col gap-2">
              <h3 className="font-mono text-xs font-semibold break-all">{file.path}</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-semibold text-danger">Current (your edit)</p>
                  <pre className="max-h-60 overflow-auto rounded-lg border border-danger/30 bg-danger-bg/30 p-3 font-mono text-xs whitespace-pre-wrap break-words">{file.before}</pre>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-semibold text-success">Regenerated</p>
                  <pre className="max-h-60 overflow-auto rounded-lg border border-success/30 bg-success-bg/30 p-3 font-mono text-xs whitespace-pre-wrap break-words">{file.after}</pre>
                </div>
              </div>
            </section>
          ))}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={cancel}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={confirmOverwrite}>{busy ? "Regenerating…" : "Replace & Regenerate"}</button>
        </div>
      </div>
    </dialog>
  ) : null;

  return { runRegenerate, dialog };
}
