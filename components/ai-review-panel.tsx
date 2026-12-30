"use client";
import { useState } from "react";
import { LivePreview } from "@/components/live-preview";
import { Alert, Badge } from "@/components/ui";
import { diffSkillConfigs } from "@/lib/ai/diff";
import { mergeVariantPatch } from "@/lib/ai/merge";
import type { AiProposalRow, SkillConfig } from "@/lib/types";

export function AiReviewPanel({
  proposal,
  currentConfig,
  busy,
  onApprove,
  onReject,
}: {
  proposal: AiProposalRow;
  currentConfig: SkillConfig;
  busy: boolean;
  onApprove: (variantIndex: number) => void;
  onReject: () => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeIdx = selectedIdx < proposal.variants.length ? selectedIdx : 0;
  const variant = proposal.variants[safeIdx];
  const proposedConfig = mergeVariantPatch(currentConfig, variant.patch);
  const diffs = diffSkillConfigs(currentConfig, proposedConfig);

  return (
    <section aria-label="AI change review" className="card flex min-w-0 flex-col gap-4 border-primary">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">UI-23 Change Review &amp; Diff</p>
          <h2 className="text-lg font-semibold break-words">{variant.name}</h2>
          <p className="text-sm text-muted">{variant.rationale}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={proposal.status === "approved" ? "success" : proposal.status === "rejected" ? "neutral" : "warning"}>
            {proposal.status[0].toUpperCase() + proposal.status.slice(1)}
          </Badge>
          <Badge tone="neutral">{diffs.length} field change(s)</Badge>
        </div>
      </div>

      {proposal.variants.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Proposal variants">
          {proposal.variants.map((v, idx) => (
            <button
              key={`${proposal.id}-v-${idx}`}
              type="button"
              aria-pressed={safeIdx === idx}
              className={`btn min-h-9 px-3 py-1 text-xs ${safeIdx === idx ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setSelectedIdx(idx)}
            >
              Variant {idx + 1}: {v.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="text-sm font-semibold">Field Changes (Before → After)</h3>
          {!diffs.length ? (
            <p className="rounded-lg bg-subtle p-3 text-xs text-muted">No field differences detected compared to current configuration.</p>
          ) : (
            <div className="max-h-[420px] overflow-auto rounded-xl border border-line">
              <ul className="divide-y divide-line text-xs">
                {diffs.map((item) => (
                  <li key={item.path} className="flex flex-col gap-1 p-2.5">
                    <span className="font-mono font-semibold text-ink break-all">{item.path}</span>
                    <div className="flex flex-wrap gap-2 font-mono">
                      <span className="rounded bg-danger-bg px-1.5 py-0.5 text-danger break-all">- {item.before}</span>
                      <span className="rounded bg-success-bg px-1.5 py-0.5 text-success break-all">+ {item.after}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Alert tone="neutral">
            Custom instructions are never overwritten. An automatic <strong>Pre-restore backup</strong> is saved before applying.
          </Alert>

          {proposal.status === "pending" && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => onApprove(safeIdx)}
              >
                {busy ? "Applying…" : "Approve & Apply"}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={onReject}
              >
                Reject Proposal
              </button>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <LivePreview config={proposedConfig} />
        </div>
      </div>
    </section>
  );
}
