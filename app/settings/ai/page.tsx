"use client";
import { useState, type FormEvent } from "react";
import { Alert, Badge, Field, Loading, PageHeader } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import type { AiProviderId, AiProviderSettingsRow, AiProviderStatus } from "@/lib/types";

type AiSettingsResponse = { settings: AiProviderSettingsRow; providers: AiProviderStatus[] };

export default function AiSettingsPage() {
  const { data, error, reload, setData } = useLoad<AiSettingsResponse>("/api/ai/settings");
  const [providerDraft, setProviderDraft] = useState<AiProviderId | null>(null);
  const [modelDraft, setModelDraft] = useState<string | null>(null);
  const [variantsDraft, setVariantsDraft] = useState<number | null>(null);
  const [rateDraft, setRateDraft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string }>();

  if (!data) return <Loading error={error} retry={reload} />;

  const activeProvider = providerDraft ?? data.settings.active_provider;
  const currentMeta = data.providers.find((p) => p.id === activeProvider) ?? data.providers[0];
  const activeModel = modelDraft ?? (currentMeta.models.includes(data.settings.model) ? data.settings.model : currentMeta.models[0]);
  const defaultVariants = variantsDraft ?? data.settings.default_variants;
  const maxPerHour = rateDraft ?? data.settings.max_requests_per_hour;

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(undefined);
    try {
      const updated = await api<AiSettingsResponse>("/api/ai/settings", "PATCH", {
        active_provider: activeProvider,
        model: activeModel,
        default_variants: defaultVariants,
        max_requests_per_hour: maxPerHour,
      });
      setData(updated);
      setProviderDraft(null);
      setModelDraft(null);
      setVariantsDraft(null);
      setRateDraft(null);
      setFeedback({ tone: "success", text: "Saved AI provider settings." });
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="AI Provider Settings"
        description="Choose the server-side AI adapter and safety limits. API keys stay strictly in server environment variables."
      />
      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        {data.providers.map((p) => (
          <article key={p.id} className={`card flex flex-col gap-2 ${activeProvider === p.id ? "border-primary" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{p.label}</h2>
              <Badge tone={p.configured ? "success" : "warning"}>
                {p.configured ? "Configured" : "Not configured"}
              </Badge>
            </div>
            <p className="text-sm text-muted">{p.description}</p>
            <p className="font-mono text-xs text-muted">
              {p.envVar ? `Server env: ${p.envVar}` : "No API key required"}
            </p>
          </article>
        ))}
      </div>

      <form onSubmit={save} className="card flex max-w-2xl flex-col gap-4">
        <h2 className="font-semibold">Active Configuration</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Active provider">
            {(props) => (
              <select
                {...props}
                className="input"
                value={activeProvider}
                onChange={(e) => {
                  const next = e.target.value as AiProviderId;
                  const meta = data.providers.find((x) => x.id === next);
                  setProviderDraft(next);
                  setModelDraft(meta?.models[0] ?? "heuristic-v1");
                }}
              >
                {data.providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}{p.configured ? "" : " (missing env key)"}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Model">
            {(props) => (
              <select {...props} className="input" value={activeModel} onChange={(e) => setModelDraft(e.target.value)}>
                {currentMeta.models.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Default variants" hint="Number of proposals generated per request (1–3).">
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
                value={maxPerHour}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isInteger(n) && n >= 1 && n <= 500) setRateDraft(n);
                }}
              />
            )}
          </Field>
        </div>
        <p className="text-xs text-muted">
          Keys are never entered in the browser, logged, or stored in Supabase. Set optional keys in <code>.env.local</code> or Vercel Environment Variables.
        </p>
        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save AI Settings"}
          </button>
        </div>
      </form>
    </>
  );
}
