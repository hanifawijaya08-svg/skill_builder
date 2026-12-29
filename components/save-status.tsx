"use client";
import { Alert, Badge } from "@/components/ui";
import type { RequestError, SaveStatus } from "@/lib/client";

const LABEL = { saved: "Saved", unsaved: "Unsaved", saving: "Saving…", failed: "Save failed" };

export const SavePill = ({ status }: { status: SaveStatus }) => (
  <span role="status" aria-live="polite"><Badge tone={status === "saved" ? "success" : status === "failed" ? "danger" : "warning"}>{LABEL[status]}</Badge></span>
);

export function SaveError({ error, reload }: { error?: RequestError; reload: () => void }) {
  if (!error) return null;
  return (
    <Alert>
      {error.message}
      {error.fields.length > 0 && <ul className="list-disc pl-5">{error.fields.map((f) => <li key={f.path}>{f.path}: {f.message}</li>)}</ul>}
      {error.code === "REVISION_CONFLICT" && <button type="button" className="btn btn-secondary mt-2" onClick={reload}>Reload</button>}
    </Alert>
  );
}
