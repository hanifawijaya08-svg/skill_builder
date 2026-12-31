"use client";
import { useState, type FormEvent } from "react";
import { Alert, Badge, Field, Loading, PageHeader } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import type { AiProviderId, AiProviderSettingsRow, AiProviderStatus } from "@/lib/types";

type AiSettingsResponse = { settings: AiProviderSettingsRow; providers: AiProviderStatus[] };
type TestResult = { ok: boolean; provider: AiProviderId; model: string; latencyMs: number; message: string };

const SOURCE_BADGE: Record<AiProviderStatus["source"], { text: string; tone: "success" | "warning" | "neutral" }> = {
  builtin: { text: "Ready", tone: "success" },
  db: { text: "Saved key", tone: "success" },
  env: { text: "Server env", tone: "success" },
  none: { text: "Not configured", tone: "warning" },
};

export default function AiSettingsPage() {
  const { data, error, reload, setData } = useLoad<AiSettingsResponse>("/api/ai/settings");
  const [providerDraft, setProviderDraft] = useState<AiProviderId | null>(null);
  const [modelDraft, setModelDraft] = useState<string | null>(null);
  const [customModel, setCustomModel] = useState<string | null>(null);
  const [variantsDraft, setVariantsDraft] = useState<number | null>(null);
  const [rateDraft, setRateDraft] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string }>();
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [testedMap, setTestedMap] = useState<Partial<Record<AiProviderId, TestResult & { testedAt: string }>>>({});

  if (!data) return <Loading error={error} retry={reload} />;

  const activeProvider = providerDraft ?? data.settings.active_provider;
  const currentMeta = data.providers.find((p) => p.id === activeProvider) ?? data.providers[0];
  const savedIsCustom = data.settings.active_provider === activeProvider && !currentMeta.models.includes(data.settings.model);
  const presetModel = modelDraft ?? (currentMeta.models.includes(data.settings.model) ? data.settings.model : currentMeta.models[0]);
  const customModelValue = customModel ?? (savedIsCustom ? data.settings.model : "");
  const effectiveModel = customModelValue.trim() || presetModel;
  const defaultVariants = variantsDraft ?? data.settings.default_variants;
  const rateText = rateDraft ?? String(data.settings.max_requests_per_hour);

  function selectProvider(next: AiProviderId) {
    const meta = data!.providers.find((x) => x.id === next);
    setProviderDraft(next);
    setModelDraft(meta?.models[0] ?? "heuristic-v1");
    setCustomModel("");
    setKeyInput("");
    setTestResult(null);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const parsedRate = Number(rateText.trim());
    if (!Number.isInteger(parsedRate) || parsedRate < 1 || parsedRate > 500) {
      setFeedback({ tone: "danger", text: "Max requests per hour must be a whole number between 1 and 500." });
      return;
    }
    setBusy(true);
    setFeedback(undefined);
    try {
      const updated = await api<AiSettingsResponse>("/api/ai/settings", "PATCH", {
        active_provider: activeProvider,
        model: effectiveModel,
        default_variants: defaultVariants,
        max_requests_per_hour: parsedRate,
      });
      setData(updated);
      setProviderDraft(null);
      setModelDraft(null);
      setCustomModel(null);
      setVariantsDraft(null);
      setRateDraft(null);
      setFeedback({ tone: "success", text: "Saved AI provider settings." });
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function saveKey(e: FormEvent) {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setBusy(true);
    setFeedback(undefined);
    setTestResult(null);
    try {
      const updated = await api<AiSettingsResponse>("/api/ai/keys", "POST", {
        provider: activeProvider,
        apiKey: keyInput,
      });
      setData(updated);
      setKeyInput("");
      setFeedback({ tone: "success", text: `Encrypted API key saved for ${currentMeta.label}.` });
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function removeKey() {
    if (!confirm(`Remove the saved API key for ${currentMeta.label}?`)) return;
    setBusy(true);
    setFeedback(undefined);
    setTestResult(null);
    try {
      const updated = await api<AiSettingsResponse>("/api/ai/keys", "DELETE", { provider: activeProvider });
      setData(updated);
      setFeedback({ tone: "success", text: `Removed saved API key for ${currentMeta.label}.` });
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function testConnection() {
    setTesting(true);
    setTestResult(null);
    setFeedback(undefined);
    try {
      const res = await api<TestResult>("/api/ai/test", "POST", {
        provider: activeProvider,
        model: effectiveModel,
      });
      setTestResult(res);
      setTestedMap((prev) => ({
        ...prev,
        [activeProvider]: { ...res, testedAt: new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) },
      }));
    } catch (err) {
      const failRes: TestResult = { ok: false, provider: activeProvider, model: effectiveModel, latencyMs: 0, message: (err as Error).message };
      setTestResult(failRes);
      setTestedMap((prev) => ({
        ...prev,
        [activeProvider]: { ...failRes, testedAt: new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) },
      }));
    } finally {
      setTesting(false);
    }
  }

  function resetDefaults() {
    setProviderDraft("builtin");
    setModelDraft("heuristic-v1");
    setCustomModel("");
    setVariantsDraft(2);
    setRateDraft("30");
    setTestResult(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="AI Provider Settings"
        description="Select a provider, customize the model, manage encrypted API keys (AES-256-GCM), and test connectivity."
      />

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="group" aria-label="AI providers">
        {data.providers.map((p) => {
          const isSelected = activeProvider === p.id;
          const isSavedActive = data.settings.active_provider === p.id;
          const badge = SOURCE_BADGE[p.source];
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => selectProvider(p.id)}
              className={`card flex flex-col gap-2 text-left transition-colors ${isSelected ? "border-2 border-primary bg-subtle/40" : "hover:border-primary"}`}
            >
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-ink">{p.label}</h2>
                <div className="flex flex-wrap gap-1.5">
                  {isSavedActive && <Badge tone="neutral">Active</Badge>}
                  <Badge tone={badge.tone}>{badge.text}</Badge>
                </div>
              </div>
              <p className="text-sm text-muted">{p.description}</p>
              <p className="font-mono text-xs text-muted break-all">
                {p.source === "db" && p.keyHint
                  ? `Encrypted vault: ${p.keyHint}`
                  : p.envVar
                    ? `Env fallback: ${p.envVar}`
                    : "No API key required"}
              </p>
              {(() => {
                const last = testedMap[p.id];
                if (last?.ok) {
                  return <Badge tone="success">Connection verified · {last.latencyMs}ms ({last.testedAt})</Badge>;
                }
                if (last && !last.ok) {
                  return <Badge tone="danger">Test failed ({last.testedAt})</Badge>;
                }
                if (p.id !== "builtin" && p.configured) {
                  return <Badge tone="neutral">Not tested yet</Badge>;
                }
                return null;
              })()}
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="card flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Active Configuration</h2>
            <Badge tone={currentMeta.configured ? "success" : "warning"}>
              {SOURCE_BADGE[currentMeta.source].text}
            </Badge>
          </div>

          {!currentMeta.configured && (
            <Alert tone="warning">
              <p className="mb-2">
                <strong>{currentMeta.label}</strong> has no API key yet. Add one in the API Key Vault or set <code>{currentMeta.envVar}</code> on the server.
              </p>
              <div className="flex flex-wrap gap-2">
                {currentMeta.keyUrl && (
                  <a
                    href={currentMeta.keyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary text-xs"
                  >
                    Get {currentMeta.label} API Key ↗
                  </a>
                )}
                <button type="button" className="btn btn-secondary text-xs" onClick={() => selectProvider("builtin")}>
                  Switch to Built-in Heuristic
                </button>
              </div>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Active provider">
              {(props) => (
                <select
                  {...props}
                  className="input"
                  value={activeProvider}
                  onChange={(e) => selectProvider(e.target.value as AiProviderId)}
                >
                  {data.providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}{p.configured ? "" : " (not configured)"}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Model preset">
              {(props) => (
                <select {...props} className="input" value={presetModel} onChange={(e) => { setModelDraft(e.target.value); setCustomModel(""); }}>
                  {currentMeta.models.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              )}
            </Field>
          </div>

          <Field label="Custom model ID (optional)" hint={`Overrides the preset dropdown. Active model: ${effectiveModel}`}>
            {(props) => (
              <input
                {...props}
                className="input font-mono text-xs"
                maxLength={80}
                placeholder={currentMeta.models[0]}
                value={customModelValue}
                onChange={(e) => setCustomModel(e.target.value)}
              />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Default variants" hint="Synced automatically to AI Studio (1–3).">
              {(props) => (
                <select {...props} className="input" value={defaultVariants} onChange={(e) => setVariantsDraft(Number(e.target.value))}>
                  <option value={1}>1 variant</option>
                  <option value={2}>2 variants</option>
                  <option value={3}>3 variants</option>
                </select>
              )}
            </Field>
            <Field label="Max requests per hour" hint="Per-project rate limit (1–500).">
              {(props) => (
                <input
                  {...props}
                  type="number"
                  min={1}
                  max={500}
                  className="input"
                  value={rateText}
                  onChange={(e) => setRateDraft(e.target.value)}
                />
              )}
            </Field>
          </div>

          {testResult && (
            <Alert tone={testResult.ok ? "success" : "danger"}>
              {testResult.message}
            </Alert>
          )}

          <p className="text-xs text-muted">
            Testing or generating with external providers may consume your API quota. Built-in Heuristic runs locally at zero cost.
          </p>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save AI Settings"}
            </button>
            <button type="button" className="btn btn-secondary" disabled={testing || busy} onClick={testConnection}>
              {testing ? "Testing…" : "Test Connection"}
            </button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={resetDefaults}>
              Reset Defaults
            </button>
          </div>
        </form>

        {activeProvider !== "builtin" ? (
          <form onSubmit={saveKey} className="card flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">API Key Vault ({currentMeta.label})</h2>
              <Badge tone={currentMeta.source === "db" ? "success" : "neutral"}>
                {currentMeta.source === "db" ? "AES-256-GCM" : "Optional"}
              </Badge>
            </div>
            <p className="text-sm text-muted">
              Current source:{" "}
              <strong>
                {currentMeta.source === "db"
                  ? `Saved (encrypted): ${currentMeta.keyHint}`
                  : currentMeta.source === "env"
                    ? `Server environment (${currentMeta.envVar})`
                    : "Not configured"}
              </strong>
            </p>
            {currentMeta.keyUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-subtle/60 p-3 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">Need an API key?</p>
                  {currentMeta.keyNote && <p className="text-muted">{currentMeta.keyNote}</p>}
                </div>
                <a
                  href={currentMeta.keyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary min-h-9 shrink-0 px-3 py-1 text-xs"
                >
                  Get API Key ↗
                </a>
              </div>
            )}
            <Field
              label={`API key for ${currentMeta.label}`}
              hint="Encrypted on the server with AES-256-GCM before saving to Supabase. Never returned in plaintext."
            >
              {(props) => (
                <input
                  {...props}
                  type="password"
                  autoComplete="off"
                  className="input font-mono text-xs"
                  placeholder="Paste API key…"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                />
              )}
            </Field>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn btn-primary" disabled={busy || keyInput.trim().length < 8}>
                Save Encrypted Key
              </button>
              {currentMeta.source === "db" && (
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={removeKey}>
                  Remove Saved Key
                </button>
              )}
            </div>
            <p className="text-xs text-muted">
              Saved keys override <code>{currentMeta.envVar}</code>. For production key rotation, you can also set <code>AI_ENCRYPTION_SECRET</code> in Vercel.
            </p>
          </form>
        ) : (
          <section className="card flex flex-col gap-2 text-sm">
            <h2 className="font-semibold">Built-in Heuristic Engine</h2>
            <p className="text-muted">
              Runs deterministically on your server with no external API calls, no API key required, and guaranteed WCAG 2.2 AA contrast.
            </p>
            <p className="text-xs text-muted">
              Select <strong>Google Gemini</strong>, <strong>OpenAI</strong>, <strong>OpenRouter</strong>, or <strong>Groq</strong> above to configure an encrypted API key.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
