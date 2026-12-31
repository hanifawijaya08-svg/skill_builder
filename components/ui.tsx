"use client";
import Link from "next/link";
import { useId } from "react";

export const STEPS = ["Create", "Details", "Design DNA", "Rules", "Review & Export"];
export const TESTING_STEPS = ["Create", "Details", "Test Strategy", "Rules", "Review & Export"];

export function Stepper({ step, skillId, builderType = "frontend" }: { step: number; skillId?: string; builderType?: "frontend" | "testing" }) {
  const isTesting = builderType === "testing";
  const labels = isTesting ? TESTING_STEPS : STEPS;
  const links = skillId ? [null, "details", isTesting ? "testing" : "design", "rules", "instructions"] : [];
  return (
    <nav aria-label="Progress" className="mb-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-primary">Step {step} of 5</p>
        {skillId && (
          <div className="flex flex-wrap gap-2 text-xs">
            {isTesting ? (
              <Link className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink hover:border-primary" href={`/skills/${skillId}/testing`}>
                Strategy Studio
              </Link>
            ) : (
              <>
                <Link className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink hover:border-primary" href={`/skills/${skillId}/visual`}>
                  Visual Studio
                </Link>
                <Link className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink hover:border-primary" href={`/skills/${skillId}/ai`}>
                  AI Studio
                </Link>
              </>
            )}
            <Link className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink hover:border-primary" href={`/skills/${skillId}/versions`}>
              Versions
            </Link>
          </div>
        )}
      </div>
      <ol className="flex flex-wrap gap-2 text-xs">
        {labels.map((label, i) => {
          const style = `rounded-full px-3 py-1 ${i + 1 === step ? "bg-primary font-semibold text-white" : "bg-subtle text-muted"}`;
          return (
            <li key={label} aria-current={i + 1 === step ? "step" : undefined}>
              {links[i] && i + 1 !== step ? <Link className={`${style} inline-block hover:underline`} href={`/skills/${skillId}/${links[i]}`}>{label}</Link> : <span className={`${style} inline-block`}>{label}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

type FieldProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (props: FieldProps) => React.ReactNode }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
      {note && <p id={`${id}-note`} className={`text-xs ${error ? "text-danger" : "text-muted"}`}>{note}</p>}
    </div>
  );
}

const TONES = { success: "bg-success-bg text-success", warning: "bg-warning-bg text-warning", danger: "bg-danger-bg text-danger", neutral: "bg-subtle text-muted" };
export type Tone = keyof typeof TONES;
export const Badge = ({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) => (
  <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TONES[tone]}`}>{children}</span>
);
export const StatusBadge = ({ status }: { status: string }) => (
  <Badge tone={status === "validated" || status === "exported" ? "success" : status === "archived" ? "neutral" : "warning"}>{status[0].toUpperCase() + status.slice(1)}</Badge>
);
export const Alert = ({ tone = "danger", children }: { tone?: Tone; children: React.ReactNode }) => (
  <div role={tone === "danger" ? "alert" : "status"} className={`mb-4 rounded-xl p-4 text-sm ${TONES[tone]}`}>{children}</div>
);

export function Loading({ error, retry }: { error?: string; retry: () => void }) {
  if (!error) return <p role="status" className="text-sm text-muted">Loading…</p>;
  return (
    <Alert>
      <p className="mb-2">{error}</p>
      <button type="button" className="btn btn-secondary" onClick={retry}>Retry</button>
    </Alert>
  );
}

export const formatDate = (iso: string) => <time dateTime={iso}>{new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time>;
