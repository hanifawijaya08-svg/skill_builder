import { ApiError } from "../errors";
import type { AiImageMeta, AiKeySource, AiProviderId, AiProviderKeyRow, AiProviderStatus, AiVariant, SkillConfig } from "../types";
import { generateHeuristicVariants } from "./heuristic";

export const MAX_AI_IMAGE_BYTES = 2 * 1024 * 1024;
const AI_TIMEOUT_MS = 25_000;
const TEST_TIMEOUT_MS = 10_000;

export const PROVIDER_CATALOG: Record<
  AiProviderId,
  { label: string; envVar: string | null; keyUrl: string | null; keyNote: string | null; models: string[]; description: string }
> = {
  builtin: {
    label: "Built-in Heuristic",
    envVar: null,
    keyUrl: null,
    keyNote: null,
    models: ["heuristic-v1"],
    description: "Deterministic WCAG AA-checked generator running locally on the server with zero API keys.",
  },
  gemini: {
    label: "Google Gemini",
    envVar: "GEMINI_API_KEY",
    keyUrl: "https://aistudio.google.com/apikey",
    keyNote: "Free tier available on Google AI Studio.",
    models: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
    description: "Uses Google Gemini REST API via x-goog-api-key header.",
  },
  openai: {
    label: "OpenAI",
    envVar: "OPENAI_API_KEY",
    keyUrl: "https://platform.openai.com/api-keys",
    keyNote: "Requires active OpenAI API billing balance.",
    models: ["gpt-4.1-mini", "gpt-4o-mini", "gpt-4.1"],
    description: "Uses OpenAI Chat Completions REST API.",
  },
  openrouter: {
    label: "OpenRouter",
    envVar: "OPENROUTER_API_KEY",
    keyUrl: "https://openrouter.ai/keys",
    keyNote: "Supports multiple vendors (free & paid models).",
    models: ["google/gemini-2.5-flash", "openai/gpt-4o-mini", "anthropic/claude-3.5-sonnet"],
    description: "Multi-model gateway via OpenRouter REST API.",
  },
  groq: {
    label: "Groq",
    envVar: "GROQ_API_KEY",
    keyUrl: "https://console.groq.com/keys",
    keyNote: "Free tier available with ultra-fast inference.",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    description: "Fast OpenAI-compatible inference via Groq REST API.",
  },
};

export function listProviderStatuses(
  env: Record<string, string | undefined> = process.env,
  dbKeys: Pick<AiProviderKeyRow, "provider" | "key_hint">[] = [],
): AiProviderStatus[] {
  const byProvider = new Map(dbKeys.map((k) => [k.provider, k.key_hint]));
  return (Object.keys(PROVIDER_CATALOG) as AiProviderId[]).map((id) => {
    const info = PROVIDER_CATALOG[id];
    let source: AiKeySource = "none";
    let keyHint: string | null = null;
    if (id === "builtin") {
      source = "builtin";
    } else if (byProvider.has(id)) {
      source = "db";
      keyHint = byProvider.get(id) ?? null;
    } else if (info.envVar && env[info.envVar]?.trim()) {
      source = "env";
    }
    return {
      id,
      label: info.label,
      envVar: info.envVar,
      configured: source !== "none",
      source,
      keyHint,
      keyUrl: info.keyUrl,
      keyNote: info.keyNote,
      models: info.models,
      description: info.description,
    };
  });
}

function matchesMagicBytes(buf: Buffer, mime: AiImageMeta["mime"]): boolean {
  if (mime === "image/png") {
    return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/webp") {
    return buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  }
  return false;
}

export function validateImageReference(imageBase64: unknown, imageMime: unknown, dominantHex?: unknown): { meta: AiImageMeta; base64: string } {
  const mime = imageMime === "image/png" || imageMime === "image/jpeg" || imageMime === "image/webp" ? imageMime : null;
  if (!mime) throw new ApiError(400, "BAD_IMAGE", "Reference image must be PNG, JPEG, or WebP.");
  if (typeof imageBase64 !== "string" || !imageBase64.trim()) {
    throw new ApiError(400, "BAD_IMAGE", "Reference image data is missing.");
  }
  const clean = imageBase64.replace(/^data:[^;]+;base64,/, "").trim();
  const buf = Buffer.from(clean, "base64");
  if (!buf.length) throw new ApiError(400, "BAD_IMAGE", "Reference image is empty or invalid base64.");
  if (buf.length > MAX_AI_IMAGE_BYTES) throw new ApiError(400, "BAD_IMAGE", "Reference image exceeds the 2 MB limit.");
  if (!matchesMagicBytes(buf, mime)) throw new ApiError(400, "BAD_IMAGE", "Reference image contents do not match its declared MIME type.");

  const hex = typeof dominantHex === "string" && /^#[0-9A-Fa-f]{6}$/.test(dominantHex.trim()) ? dominantHex.trim().toUpperCase() : undefined;
  return { meta: { mime, bytes: buf.length, ...(hex ? { dominantHex: hex } : {}) }, base64: clean };
}

function buildSystemPrompt(currentConfig: SkillConfig, variantCount: number): string {
  return [
    "You are an expert UI Design System architect.",
    `Return ONLY valid JSON with shape: {"variants":[{"name":"string","rationale":"string","patch":{"designDna":{},"layout":{},"components":{},"responsive":{},"authUi":{},"motion":{}}}]}`,
    `Return exactly ${variantCount} distinct variants.`,
    "All hex colors must be #RRGGBB and meet WCAG 2.2 AA contrast (>=4.5:1 for text/onPrimary).",
    `Current project: ${currentConfig.project.displayName} (${currentConfig.project.category}).`,
    `Current colors: ${JSON.stringify(currentConfig.designDna.colors)}.`,
    "Do not return markdown code fences or prose outside JSON.",
  ].join("\n");
}

function parseJsonResponse(raw: string): AiVariant[] {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new ApiError(502, "AI_INVALID_OUTPUT", "AI provider returned invalid JSON. Your project was not modified.");
  }
  const variants = (parsed as { variants?: unknown })?.variants;
  if (!Array.isArray(variants) || !variants.length) {
    throw new ApiError(502, "AI_INVALID_OUTPUT", "AI provider returned no configuration variants.");
  }
  return variants.slice(0, 3).map((v, i) => {
    const item = v as { name?: unknown; rationale?: unknown; patch?: unknown };
    if (!item || typeof item !== "object" || !item.patch || typeof item.patch !== "object" || Array.isArray(item.patch)) {
      throw new ApiError(502, "AI_INVALID_OUTPUT", `AI variant ${i + 1} is missing a valid patch object.`);
    }
    return {
      name: typeof item.name === "string" && item.name.trim() ? item.name.trim().slice(0, 80) : `AI Variant ${i + 1}`,
      rationale: typeof item.rationale === "string" && item.rationale.trim() ? item.rationale.trim().slice(0, 400) : "Generated from prompt.",
      patch: item.patch as AiVariant["patch"],
    };
  });
}

async function fetchJsonWithTimeout(url: string, init: RequestInit): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) {
      throw new ApiError(502, "AI_PROVIDER_ERROR", `AI provider returned HTTP ${res.status}. Your project was not modified.`);
    }
    return await res.json();
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(502, "AI_PROVIDER_ERROR", "Could not reach the configured AI provider.");
  } finally {
    clearTimeout(timer);
  }
}

export async function generateAiVariants({
  provider,
  model,
  prompt,
  currentConfig,
  variantCount,
  image,
  apiKeyOverride,
  env = process.env,
}: {
  provider: AiProviderId;
  model: string;
  prompt: string;
  currentConfig: SkillConfig;
  variantCount: number;
  image?: { meta: AiImageMeta; base64: string };
  apiKeyOverride?: string;
  env?: Record<string, string | undefined>;
}): Promise<AiVariant[]> {
  if (provider === "builtin") {
    return generateHeuristicVariants({ prompt, currentConfig, variantCount, dominantHex: image?.meta.dominantHex });
  }

  const info = PROVIDER_CATALOG[provider];
  const apiKey = apiKeyOverride?.trim() || (info.envVar ? env[info.envVar]?.trim() : "") || "";
  if (!apiKey) {
    throw new ApiError(503, "AI_NOT_CONFIGURED", `${info.label} has no API key configured. Save a key in AI Settings, set ${info.envVar}, or switch to Built-in Heuristic.`);
  }

  const system = buildSystemPrompt(currentConfig, variantCount);

  if (provider === "gemini") {
    const parts: unknown[] = [{ text: `${system}\n\nUser request:\n${prompt}` }];
    if (image) parts.push({ inline_data: { mime_type: image.meta.mime, data: image.base64 } });
    const data = await fetchJsonWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json" } }),
      },
    );
    const text = (data as { candidates?: { content?: { parts?: { text?: string }[] } }[] })?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    return parseJsonResponse(text);
  }

  const endpoint =
    provider === "openai"
      ? "https://api.openai.com/v1/chat/completions"
      : provider === "groq"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : "https://openrouter.ai/api/v1/chat/completions";
  const userContent = image
    ? [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: `data:${image.meta.mime};base64,${image.base64}` } },
      ]
    : prompt;
  const headers: Record<string, string> = { "content-type": "application/json", authorization: `Bearer ${apiKey}` };
  if (provider === "openrouter") headers["x-title"] = "Frontend Skill Builder";
  const data = await fetchJsonWithTimeout(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: userContent },
      ],
    }),
  });
  const text = (data as { choices?: { message?: { content?: string } }[] })?.choices?.[0]?.message?.content ?? "";
  return parseJsonResponse(text);
}

export async function testProviderConnection({
  provider,
  model,
  apiKeyOverride,
  env = process.env,
}: {
  provider: AiProviderId;
  model: string;
  apiKeyOverride?: string;
  env?: Record<string, string | undefined>;
}): Promise<{ ok: boolean; provider: AiProviderId; model: string; latencyMs: number; message: string }> {
  const started = Date.now();
  if (provider === "builtin") {
    return { ok: true, provider, model, latencyMs: Date.now() - started, message: "Built-in Heuristic engine is ready." };
  }

  const info = PROVIDER_CATALOG[provider];
  const apiKey = apiKeyOverride?.trim() || (info.envVar ? env[info.envVar]?.trim() : "") || "";
  if (!apiKey) {
    return { ok: false, provider, model, latencyMs: Date.now() - started, message: `No API key configured for ${info.label}.` };
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TEST_TIMEOUT_MS);
  try {
    let url: string;
    const headers: Record<string, string> = {};
    if (provider === "gemini") {
      url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`;
      headers["x-goog-api-key"] = apiKey;
    } else if (provider === "openai") {
      url = `https://api.openai.com/v1/models/${encodeURIComponent(model)}`;
      headers.authorization = `Bearer ${apiKey}`;
    } else if (provider === "groq") {
      url = `https://api.groq.com/openai/v1/models/${encodeURIComponent(model)}`;
      headers.authorization = `Bearer ${apiKey}`;
    } else {
      url = "https://openrouter.ai/api/v1/auth/key";
      headers.authorization = `Bearer ${apiKey}`;
      headers["x-title"] = "Frontend Skill Builder";
    }
    const res = await fetch(url, { method: "GET", headers, signal: ctrl.signal });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return { ok: false, provider, model, latencyMs, message: `${info.label} returned HTTP ${res.status}. Verify the API key and model ID.` };
    }
    return { ok: true, provider, model, latencyMs, message: `Connected to ${info.label} (${model}) in ${latencyMs}ms.` };
  } catch {
    return { ok: false, provider, model, latencyMs: Date.now() - started, message: `Could not reach ${info.label}. Check network connectivity.` };
  } finally {
    clearTimeout(timer);
  }
}
