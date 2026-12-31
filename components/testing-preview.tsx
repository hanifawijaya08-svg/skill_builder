"use client";
import { Badge } from "@/components/ui";
import {
  API_TOOL_LABELS,
  CI_GATE_LABELS,
  E2E_FRAMEWORK_LABELS,
  ISOLATION_LABELS,
  SECURITY_CHECK_LABELS,
  testingCodeSample,
  UNIT_FRAMEWORK_LABELS,
} from "@/lib/testing";
import type { TestingConfig } from "@/lib/types";

export function TestingPreview({ config }: { config: TestingConfig }) {
  const { unitPct, integrationPct, e2ePct } = config.pyramid;
  const total = unitPct + integrationPct + e2ePct;
  const sample = testingCodeSample(config);

  return (
    <section aria-label="Testing strategy preview" className="card flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Live Strategy Preview</p>
          <h2 className="text-lg font-semibold">Test Pyramid &amp; Blueprint</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={total === 100 ? "success" : "warning"}>Pyramid {total}%</Badge>
          <Badge tone="neutral">{config.strictness}</Badge>
          <Badge tone="neutral">{config.coverageTarget}% cov</Badge>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        <Badge tone="success">{UNIT_FRAMEWORK_LABELS[config.unitFramework]}</Badge>
        <Badge tone={config.e2eFramework === "none" ? "neutral" : "success"}>{E2E_FRAMEWORK_LABELS[config.e2eFramework]}</Badge>
        <Badge tone={config.apiTool === "none" ? "neutral" : "success"}>{API_TOOL_LABELS[config.apiTool]}</Badge>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-line bg-subtle p-3">
        <p className="text-xs font-semibold text-ink">Test Pyramid Distribution</p>
        <div className="flex h-6 w-full overflow-hidden rounded-lg border border-line bg-surface" aria-label={`Unit ${unitPct}%, Integration ${integrationPct}%, E2E ${e2ePct}%`}>
          {unitPct > 0 && (
            <div className="flex items-center justify-center bg-primary text-[10px] font-bold text-white" style={{ width: `${Math.min(100, unitPct)}%` }}>
              {unitPct >= 15 ? `${unitPct}%` : ""}
            </div>
          )}
          {integrationPct > 0 && (
            <div className="flex items-center justify-center bg-success text-[10px] font-bold text-white" style={{ width: `${Math.min(100, integrationPct)}%` }}>
              {integrationPct >= 15 ? `${integrationPct}%` : ""}
            </div>
          )}
          {e2ePct > 0 && (
            <div className="flex items-center justify-center bg-warning text-[10px] font-bold text-white" style={{ width: `${Math.min(100, e2ePct)}%` }}>
              {e2ePct >= 15 ? `${e2ePct}%` : ""}
            </div>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg bg-surface p-2 border border-line">
            <span className="block text-muted">Unit</span>
            <span className="font-semibold text-ink">{unitPct}%</span>
          </div>
          <div className="rounded-lg bg-surface p-2 border border-line">
            <span className="block text-muted">Integration</span>
            <span className="font-semibold text-ink">{integrationPct}%</span>
          </div>
          <div className="rounded-lg bg-surface p-2 border border-line">
            <span className="block text-muted">E2E</span>
            <span className="font-semibold text-ink">{e2ePct}%</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 text-xs">
        <p className="font-semibold text-ink">Quality &amp; Security Guarantees</p>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={config.antiFlaky ? "success" : "warning"}>{config.antiFlaky ? "Anti-flaky ON" : "Anti-flaky OFF"}</Badge>
          <Badge tone={config.requireRealRun ? "success" : "warning"}>{config.requireRealRun ? "Real run required" : "Real run optional"}</Badge>
          <Badge tone="neutral">{ISOLATION_LABELS[config.dataIsolation]}</Badge>
        </div>
        {config.securityChecks.length > 0 && (
          <ul className="list-disc space-y-1 pl-4 text-muted">
            {config.securityChecks.map((s) => (
              <li key={s}>{SECURITY_CHECK_LABELS[s]}</li>
            ))}
          </ul>
        )}
        <p className="text-muted">
          <strong>Release gate:</strong> {config.ciGate.length ? config.ciGate.map((g) => CI_GATE_LABELS[g]).join(" → ") : "None selected"}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="font-mono text-xs font-semibold text-muted">{sample.filename}</p>
        <pre className="overflow-x-auto rounded-xl bg-ink p-3 font-mono text-[11px] leading-5 text-white">
          <code>{sample.code}</code>
        </pre>
      </div>
    </section>
  );
}
