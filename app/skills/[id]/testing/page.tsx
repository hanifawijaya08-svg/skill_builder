"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRegenerate } from "@/components/regenerate-dialog";
import { SaveError, SavePill } from "@/components/save-status";
import { TestingPreview } from "@/components/testing-preview";
import { Alert, Badge, Field, Loading, PageHeader, Stepper } from "@/components/ui";
import { useProject } from "@/lib/client";
import {
  API_TOOL_LABELS,
  applyStrictnessPreset,
  CI_GATE_LABELS,
  defaultTestingConfig,
  E2E_FRAMEWORK_LABELS,
  ISOLATION_LABELS,
  MOCKING_LABELS,
  SECURITY_CHECK_LABELS,
  TESTING_PROFILES,
  UNIT_FRAMEWORK_LABELS,
} from "@/lib/testing";
import type { TestingCiGate, TestingConfig, TestingSecurityCheck } from "@/lib/types";

const SECURITY_KEYS: TestingSecurityCheck[] = ["auth-rls", "input-validation", "xss-csrf", "secret-hygiene"];
const CI_KEYS: TestingCiGate[] = ["typecheck", "lint", "unit", "e2e", "build"];

export default function TestingStrategyStudio() {
  const { id } = useParams<{ id: string }>();
  const p = useProject(id);
  const { runRegenerate, dialog } = useRegenerate();

  if (!p.config) return <Loading error={p.error?.message} retry={p.load} />;
  const cfg = p.config.testing ?? defaultTestingConfig();
  const pyramidSum = cfg.pyramid.unitPct + cfg.pyramid.integrationPct + cfg.pyramid.e2ePct;

  const update = (next: TestingConfig) => {
    p.change((c) => ({ ...c, project: { ...c.project, builderType: "testing" }, testing: next }));
  };

  const toggleSecurity = (key: TestingSecurityCheck) => {
    const has = cfg.securityChecks.includes(key);
    update({
      ...cfg,
      securityChecks: has ? cfg.securityChecks.filter((k) => k !== key) : [...cfg.securityChecks, key],
    });
  };

  const toggleCi = (key: TestingCiGate) => {
    const has = cfg.ciGate.includes(key);
    update({
      ...cfg,
      ciGate: has ? cfg.ciGate.filter((k) => k !== key) : [...cfg.ciGate, key],
    });
  };

  return (
    <>
      <Stepper step={3} skillId={id} builderType="testing" />
      <PageHeader
        title="Test Strategy Studio"
        description="Pick a ready-made QA profile or customize frameworks, pyramid ratios, anti-flaky rules, and security checks."
      >
        <SavePill status={p.status} />
        <Link className="btn btn-secondary" href={`/skills/${id}/rules`}>Continue to Rules</Link>
        <Link className="btn btn-primary" href={`/skills/${id}/validate`}>Validate &amp; Export</Link>
      </PageHeader>
      <SaveError error={p.error} reload={p.load} />
      {p.detail?.stale && p.detail.files.length > 0 && (
        <Alert tone="warning">
          Instructions are out of date because settings changed.{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={async () => {
              if (await p.flush()) {
                const updated = await runRegenerate(id);
                if (updated) p.accept(updated);
              }
            }}
          >
            Regenerate instructions now
          </button>
        </Alert>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="card flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">1. Quick Start Profile (1-Click)</h2>
              <Badge tone="neutral">Beginner friendly</Badge>
            </div>
            <div className="grid gap-3 md:grid-cols-3" role="group" aria-label="Testing profiles">
              {TESTING_PROFILES.map((profile) => {
                const active = cfg.profile === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update(structuredClone(profile.config))}
                    className={`rounded-xl border p-3 text-left transition-colors ${active ? "border-2 border-primary bg-subtle" : "border-line bg-surface hover:border-primary"}`}
                  >
                    <p className="text-sm font-semibold text-ink">{profile.label}</p>
                    <p className="mt-1 text-xs text-muted">{profile.summary}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card flex flex-col gap-4">
            <h2 className="font-semibold">2. Frameworks &amp; Strictness</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Unit / Integration framework">
                {(props) => (
                  <select
                    {...props}
                    className="input"
                    value={cfg.unitFramework}
                    onChange={(e) => update({ ...cfg, unitFramework: e.target.value as TestingConfig["unitFramework"] })}
                  >
                    {Object.entries(UNIT_FRAMEWORK_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                )}
              </Field>
              <Field label="E2E browser framework">
                {(props) => (
                  <select
                    {...props}
                    className="input"
                    value={cfg.e2eFramework}
                    onChange={(e) => update({ ...cfg, e2eFramework: e.target.value as TestingConfig["e2eFramework"] })}
                  >
                    {Object.entries(E2E_FRAMEWORK_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                )}
              </Field>
              <Field label="API / DB verification tool">
                {(props) => (
                  <select
                    {...props}
                    className="input"
                    value={cfg.apiTool}
                    onChange={(e) => update({ ...cfg, apiTool: e.target.value as TestingConfig["apiTool"] })}
                  >
                    {Object.entries(API_TOOL_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                )}
              </Field>
              <Field label="Strictness preset" hint="Automatically adjusts coverage target & release gates.">
                {(props) => (
                  <select
                    {...props}
                    className="input"
                    value={cfg.strictness}
                    onChange={(e) => update(applyStrictnessPreset(cfg, e.target.value as TestingConfig["strictness"]))}
                  >
                    <option value="light">Light (fast prototypes)</option>
                    <option value="balanced">Balanced (recommended)</option>
                    <option value="strict">Strict (production critical)</option>
                  </select>
                )}
              </Field>
              <Field label="Coverage target (%)" hint="0–100%.">
                {(props) => (
                  <input
                    {...props}
                    type="number"
                    min={0}
                    max={100}
                    className="input"
                    value={cfg.coverageTarget}
                    onChange={(e) => update({ ...cfg, coverageTarget: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
                  />
                )}
              </Field>
              <Field label="Mocking policy">
                {(props) => (
                  <select
                    {...props}
                    className="input"
                    value={cfg.mockingPolicy}
                    onChange={(e) => update({ ...cfg, mockingPolicy: e.target.value as TestingConfig["mockingPolicy"] })}
                  >
                    {Object.entries(MOCKING_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                )}
              </Field>
            </div>

            <Field label="Test data isolation & cleanup">
              {(props) => (
                <select
                  {...props}
                  className="input"
                  value={cfg.dataIsolation}
                  onChange={(e) => update({ ...cfg, dataIsolation: e.target.value as TestingConfig["dataIsolation"] })}
                >
                  {Object.entries(ISOLATION_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
              )}
            </Field>

            <div className="border-t border-line pt-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Test Pyramid Share (must total 100%)</h3>
                <Badge tone={pyramidSum === 100 ? "success" : "warning"}>Total: {pyramidSum}%</Badge>
              </div>
              {pyramidSum !== 100 && (
                <Alert tone="warning">
                  Adjust Unit, Integration, and E2E shares so they sum to exactly 100% before saving or generating.
                </Alert>
              )}
              <div className="grid gap-3 sm:grid-cols-3">
                {([["unitPct", "Unit (%)"], ["integrationPct", "Integration (%)"], ["e2ePct", "E2E (%)"]] as const).map(([key, label]) => (
                  <Field key={key} label={label}>
                    {(props) => (
                      <input
                        {...props}
                        type="number"
                        min={0}
                        max={100}
                        className="input"
                        value={cfg.pyramid[key]}
                        onChange={(e) =>
                          update({
                            ...cfg,
                            pyramid: { ...cfg.pyramid, [key]: Math.min(100, Math.max(0, Number(e.target.value) || 0)) },
                          })
                        }
                      />
                    )}
                  </Field>
                ))}
              </div>
            </div>
          </section>

          <section className="card flex flex-col gap-4">
            <h2 className="font-semibold">3. Safety, Security &amp; Release Gates</h2>
            <div className="flex flex-col gap-2 text-sm">
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 size-4 shrink-0" checked={cfg.antiFlaky} onChange={(e) => update({ ...cfg, antiFlaky: e.target.checked })} />
                <span><strong>Anti-flaky policy:</strong> forbid hard-coded <code>sleep()</code> and require deterministic waits &amp; accessible selectors.</span>
              </label>
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 size-4 shrink-0" checked={cfg.requireRealRun} onChange={(e) => update({ ...cfg, requireRealRun: e.target.checked })} />
                <span><strong>Require real execution:</strong> never claim a test passed without actually running commands and reporting exact counts.</span>
              </label>
            </div>

            <fieldset className="border-t border-line pt-3">
              <legend className="mb-2 text-sm font-semibold">Security &amp; Edge-Case Checks</legend>
              <div className="grid gap-2 sm:grid-cols-2 text-sm">
                {SECURITY_KEYS.map((key) => (
                  <label key={key} className="flex items-start gap-2.5 rounded-lg border border-line p-2.5">
                    <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={cfg.securityChecks.includes(key)} onChange={() => toggleSecurity(key)} />
                    <span>{SECURITY_CHECK_LABELS[key]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="border-t border-line pt-3">
              <legend className="mb-2 text-sm font-semibold">CI / Release Gates</legend>
              <div className="flex flex-wrap gap-2 text-sm">
                {CI_KEYS.map((key) => (
                  <label key={key} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2">
                    <input type="checkbox" className="size-4 shrink-0" checked={cfg.ciGate.includes(key)} onChange={() => toggleCi(key)} />
                    <span>{CI_GATE_LABELS[key]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </section>
        </div>

        <div className="min-w-0 xl:sticky xl:top-6">
          <TestingPreview config={cfg} />
        </div>
      </div>
      {dialog}
    </>
  );
}
