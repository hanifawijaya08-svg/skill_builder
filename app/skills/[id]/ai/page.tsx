"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { AiReviewPanel } from "@/components/ai-review-panel";
import { Alert, Badge, Field, formatDate, Loading, PageHeader, Stepper } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import type { AiProposalRow, AiProviderSettingsRow, AiProviderStatus, ProjectDetail } from "@/lib/types";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

const STARTER_PROMPTS = [
  ["Dark Developer Console", "Compact dark developer console with cyan accents, monospace hierarchy, skeleton loaders, and snappy motion."],
  ["Warm Editorial SaaS", "Warm editorial reading interface with serif headings, comfortable whitespace, flat cards, and subtle transitions."],
  ["High-Contrast Enterprise", "High-contrast enterprise dashboard with green accents, sticky sidebar, crisp borders, and accessible focus rings."],
] as const;

const REFINE_CHIPS = [
  "Make it darker with higher contrast",
  "Switch to top-nav layout with snappy motion",
  "Use warm editorial serif typography with comfortable spacing",
] as const;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function sampleDominantHex(file: File): Promise<string | undefined> {
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(bitmap, 0, 0, 16, 16);
    bitmap.close();
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0, count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      count++;
    }
    if (!count) return undefined;
    const toHex = (n: number) => Math.round(n / count).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  } catch {
    return undefined;
  }
}

export default function AiStudioPage() {
  const { id } = useParams<{ id: string }>();
  const detailLoad = useLoad<ProjectDetail>(`/api/skills/${id}`);
  const propsLoad = useLoad<{ proposals: AiProposalRow[] }>(`/api/skills/${id}/ai/proposals`);
  const settingsLoad = useLoad<{ settings: AiProviderSettingsRow; providers: AiProviderStatus[] }>("/api/ai/settings");

  const [prompt, setPrompt] = useState("");
  const [refineText, setRefineText] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [variantCountDraft, setVariantCountDraft] = useState<number | null>(null);
  const [imageData, setImageData] = useState<{ base64: string; mime: string; name: string; dominantHex?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string }>();

  const reloadAll = () => {
    detailLoad.reload();
    propsLoad.reload();
    settingsLoad.reload();
  };

  if (!detailLoad.data || !propsLoad.data || !settingsLoad.data) {
    return <Loading error={detailLoad.error ?? propsLoad.error ?? settingsLoad.error} retry={reloadAll} />;
  }

  const detail = detailLoad.data;
  const project = detail.project;
  const proposals = propsLoad.data.proposals;
  const activeSettings = settingsLoad.data.settings;
  const variantCount = variantCountDraft ?? activeSettings.default_variants;
  const activeProposal =
    (selectedId ? proposals.find((p) => p.id === selectedId) : undefined) ??
    proposals.find((p) => p.status === "pending") ??
    null;

  async function onImageSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setImageData(null);
      return;
    }
    setFeedback(undefined);
    if (!ALLOWED_MIME.has(file.type)) {
      setImageData(null);
      setFeedback({ tone: "danger", text: "Reference image must be PNG, JPEG, or WebP." });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageData(null);
      setFeedback({ tone: "danger", text: "Reference image exceeds the 2 MB limit." });
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const dominantHex = await sampleDominantHex(file);
    setImageData({ base64: bytesToBase64(bytes), mime: file.type, name: file.name, dominantHex });
  }

  async function generate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(undefined);
    try {
      const created = await api<AiProposalRow>(`/api/skills/${id}/ai/proposals`, "POST", {
        prompt,
        variantCount,
        mode: imageData ? "image" : "generate",
        ...(imageData ? { imageBase64: imageData.base64, imageMime: imageData.mime, dominantHex: imageData.dominantHex } : {}),
      });
      setPrompt("");
      setImageData(null);
      setSelectedId(created.id);
      setFeedback({ tone: "success", text: "Proposals generated as pending review. Your skill config was not modified." });
      propsLoad.reload();
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function sendRefinement(e: FormEvent) {
    e.preventDefault();
    if (!refineText.trim()) return;
    setBusy(true);
    setFeedback(undefined);
    try {
      const created = await api<AiProposalRow>(`/api/skills/${id}/ai/proposals`, "POST", {
        prompt: refineText,
        mode: "refine",
        variantCount: 1,
      });
      setRefineText("");
      setSelectedId(created.id);
      setFeedback({ tone: "success", text: "Refinement proposal created. Review the diff and preview below before applying." });
      propsLoad.reload();
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function approve(proposalId: string, variantIndex: number) {
    setBusy(true);
    setFeedback(undefined);
    try {
      await api<ProjectDetail>(`/api/skills/${id}/ai/proposals/${proposalId}/apply`, "POST", {
        variantIndex,
        expectedRevision: project.revision,
      });
      setFeedback({ tone: "success", text: "Proposal applied with an automatic Pre-restore backup. Regenerate instructions and validate before exporting." });
      setSelectedId(proposalId);
      detailLoad.reload();
      propsLoad.reload();
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
      reloadAll();
    } finally {
      setBusy(false);
    }
  }

  async function reject(proposalId: string) {
    setBusy(true);
    setFeedback(undefined);
    try {
      await api<AiProposalRow>(`/api/skills/${id}/ai/proposals/${proposalId}/reject`, "POST", {});
      setFeedback({ tone: "success", text: "Proposal rejected. Your skill configuration was not changed." });
      setSelectedId(proposalId);
      propsLoad.reload();
    } catch (err) {
      setFeedback({ tone: "danger", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Stepper step={3} skillId={id} />
        <PageHeader
          title="AI Skill Generator"
          description={`Draft and review Design DNA & visual setting proposals for ${project.display_name}. Nothing changes until approved.`}
        >
          <Badge tone="neutral">
            {activeSettings.active_provider === "builtin"
              ? "Built-in · local (free)"
              : `${activeSettings.active_provider} · ${activeSettings.model} (uses API quota)`}
          </Badge>
          <Link className="btn btn-secondary" href="/settings/ai">AI Settings</Link>
          <Link className="btn btn-secondary" href={`/skills/${id}/visual`}>Visual Studio</Link>
          <Link className="btn btn-secondary" href={`/skills/${id}/versions`}>Versions</Link>
        </PageHeader>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <form onSubmit={generate} className="card flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS.map(([label, text]) => (
            <button key={label} type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-xs" onClick={() => setPrompt(text)}>
              {label}
            </button>
          ))}
        </div>

        <Field label="Describe the style, layout, and interaction feel" hint="1–2,000 characters. Generated proposals never overwrite Custom instructions.">
          {(props) => (
            <textarea
              {...props}
              rows={3}
              maxLength={2000}
              className="input"
              placeholder="e.g. Compact dark developer console with teal accents, top-nav layout, skeleton loaders, and snappy motion."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Variants to generate">
            {(props) => (
              <select {...props} className="input" value={variantCount} onChange={(e) => setVariantCountDraft(Number(e.target.value))}>
                <option value={1}>1 variant</option>
                <option value={2}>2 variants</option>
                <option value={3}>3 variants</option>
              </select>
            )}
          </Field>
          <Field
            label="Reference image (optional, PNG/JPEG/WebP ≤ 2 MB)"
            hint={
              activeSettings.active_provider === "builtin"
                ? "Built-in Heuristic samples the dominant color locally in your browser — never sent externally."
                : activeSettings.active_provider === "groq"
                  ? "Groq text models use your prompt plus the dominant color sampled locally in your browser."
                  : `Image is sent ephemerally to ${activeSettings.active_provider} (${activeSettings.model}) for this request only and is never stored.`
            }
          >
            {(props) => <input {...props} type="file" accept="image/png,image/jpeg,image/webp" className="input" onChange={onImageSelect} />}
          </Field>
        </div>

        {imageData && (
          <p role="status" className="flex flex-wrap items-center gap-2 rounded-lg bg-subtle px-3 py-2 text-xs">
            <span className="font-mono">{imageData.name}</span>
            {imageData.dominantHex && (
              <span className="flex items-center gap-1 font-mono">
                <span className="inline-block size-3 rounded border border-line" style={{ background: imageData.dominantHex }} />
                {imageData.dominantHex}
              </span>
            )}
          </p>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={busy || !prompt.trim()}>
            {busy ? "Generating…" : "Generate Proposals"}
          </button>
        </div>
      </form>

      {activeProposal && (
        <AiReviewPanel
          key={activeProposal.id}
          proposal={activeProposal}
          currentConfig={detail.config}
          busy={busy}
          onApprove={(idx) => approve(activeProposal.id, idx)}
          onReject={() => reject(activeProposal.id)}
        />
      )}

      <section aria-label="AI refinement chat" className="card flex flex-col gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">UI-24 Iterative Refinement</p>
          <h2 className="text-lg font-semibold">AI Refinement Chat</h2>
          <p className="text-sm text-muted">Ask for focused adjustments. Every message creates a new pending proposal for review.</p>
        </div>

        <div className="flex max-h-64 flex-col gap-2 overflow-auto rounded-xl border border-line bg-subtle p-3">
          {!proposals.length ? (
            <p className="text-xs text-muted">Conversation starts as soon as you generate or refine a proposal.</p>
          ) : (
            [...proposals].reverse().map((turn) => (
              <div key={`turn-${turn.id}`} className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink">You ({turn.mode})</span>
                  <Badge tone={turn.status === "approved" ? "success" : turn.status === "rejected" ? "neutral" : "warning"}>
                    {turn.status[0].toUpperCase() + turn.status.slice(1)}
                  </Badge>
                </div>
                <p className="break-words">{turn.prompt}</p>
                <p className="text-muted">AI ({turn.provider}): {turn.variants.map((v) => v.name).join(" · ")}</p>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {REFINE_CHIPS.map((chip) => (
            <button key={chip} type="button" className="btn btn-secondary min-h-9 px-3 py-1 text-xs" onClick={() => setRefineText(chip)}>
              {chip}
            </button>
          ))}
        </div>

        <form onSubmit={sendRefinement} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <Field label="Refine current skill">
              {(props) => (
                <input
                  {...props}
                  className="input"
                  maxLength={2000}
                  placeholder="Describe the adjustment you want…"
                  value={refineText}
                  onChange={(e) => setRefineText(e.target.value)}
                />
              )}
            </Field>
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy || !refineText.trim()}>
            {busy ? "Refining…" : "Send Refinement"}
          </button>
        </form>
      </section>

      <section aria-label="Proposal history" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Proposal History ({proposals.length})</h2>
        {!proposals.length ? (
          <div className="card text-sm text-muted">No AI proposals yet.</div>
        ) : (
          proposals.map((prop) => (
            <article key={prop.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words">{prop.prompt}</p>
                <p className="text-xs text-muted">
                  {prop.provider} · {prop.model} · {prop.mode} · {prop.variants.length} variant(s) · {formatDate(prop.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={prop.status === "approved" ? "success" : prop.status === "rejected" ? "neutral" : "warning"}>
                  {prop.status[0].toUpperCase() + prop.status.slice(1)}
                </Badge>
                <button
                  type="button"
                  className="btn btn-secondary min-h-9 px-3 py-1 text-xs"
                  onClick={() => setSelectedId(prop.id)}
                >
                  Review Diff &amp; Preview
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
