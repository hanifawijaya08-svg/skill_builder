import { describe, expect, it } from "vitest";
import { generateHeuristicVariants } from "../lib/ai/heuristic";
import { mergeVariantPatch } from "../lib/ai/merge";
import { listProviderStatuses, MAX_AI_IMAGE_BYTES, validateImageReference } from "../lib/ai/providers";
import { textPairs } from "../lib/contrast";
import { localStore } from "../lib/db/local";
import { configErrors } from "../lib/schema";
import { makeService } from "../lib/service";

const input = {
  displayName: "M4a AI Skill",
  slug: "m4a-ai-skill",
  description: "Tests AI proposals and approval safety. Use for UI design.",
  category: "design-system-tokens",
};

const VALID_PNG_B64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString("base64");
const fresh = () => makeService(localStore());

describe("M4a AI Providers, Heuristic Engine & Image Validation", () => {
  it("exposes boolean provider configuration without leaking secret values", () => {
    const statuses = listProviderStatuses({ GEMINI_API_KEY: "super-secret-value" });
    expect(statuses.find((p) => p.id === "builtin")?.configured).toBe(true);
    expect(statuses.find((p) => p.id === "gemini")?.configured).toBe(true);
    expect(statuses.find((p) => p.id === "openai")?.configured).toBe(false);
    expect(JSON.stringify(statuses)).not.toContain("super-secret-value");
  });

  it("generates WCAG AA compliant, schema-valid heuristic variants for diverse prompts", async () => {
    const s = fresh();
    const d = await s.createProject(input);
    for (const prompt of [
      "Dark developer console with green accents and skeleton loaders",
      "Warm editorial blog with comfortable spacing and expressive motion",
      "Enterprise SaaS dashboard with purple accent and split-screen auth",
    ]) {
      const variants = generateHeuristicVariants({ prompt, currentConfig: d.config, variantCount: 3 });
      expect(variants).toHaveLength(3);
      for (const v of variants) {
        const merged = mergeVariantPatch(d.config, v.patch);
        expect(configErrors(merged)).toEqual([]);
        const pairs = textPairs(merged.designDna.colors);
        expect(pairs.every((p) => p.ratio >= 4.5)).toBe(true);
      }
    }
  });

  it("validates image magic bytes, MIME type, and 2 MB size cap", () => {
    const ok = validateImageReference(VALID_PNG_B64, "image/png", "#1d4ed8");
    expect(ok.meta).toMatchObject({ mime: "image/png", dominantHex: "#1D4ED8" });

    expect(() => validateImageReference(Buffer.from("not-a-png").toString("base64"), "image/png")).toThrow(/do not match/i);
    expect(() => validateImageReference(VALID_PNG_B64, "image/svg+xml")).toThrow(/PNG, JPEG, or WebP/i);
    expect(() => validateImageReference(Buffer.alloc(MAX_AI_IMAGE_BYTES + 1).toString("base64"), "image/png")).toThrow(/2 MB/i);
  });
});

describe("M4a AI Settings, Proposals, Approval & Rate Limiting", () => {
  it("persists non-secret AI settings and validates bounds", async () => {
    const s = fresh();
    const updated = await s.updateAiSettings({ active_provider: "builtin", model: "heuristic-v1", default_variants: 3, max_requests_per_hour: 5 });
    expect(updated.settings).toMatchObject({ active_provider: "builtin", default_variants: 3, max_requests_per_hour: 5 });

    await expect(s.updateAiSettings({ active_provider: "unknown" })).rejects.toMatchObject({ status: 400 });
    await expect(s.updateAiSettings({ active_provider: "builtin", max_requests_per_hour: 999 })).rejects.toMatchObject({ status: 400 });
  });

  it("keeps pending proposals isolated, applies with pre-restore backup, preserves custom instructions, and rejects", async () => {
    const s = fresh();
    let d = await s.createProject(input);
    d = await s.generate(d.project.id);
    d = await s.saveFile(d.project.id, "SKILL.md", `${d.files[0].content}\nMy manual AI note.\n`, d.project.revision);

    const beforeName = d.config.designDna.name;
    const prop = await s.generateAiProposal(d.project.id, {
      prompt: "Dark console with green accents and snappy motion",
      variantCount: 2,
      imageBase64: VALID_PNG_B64,
      imageMime: "image/png",
      dominantHex: "#166534",
    });
    expect(prop.status).toBe("pending");
    expect(prop.mode).toBe("image");
    expect(prop.variants).toHaveLength(2);

    // Config MUST remain untouched while proposal is pending
    const unchanged = await s.detail(d.project.id);
    expect(unchanged.config.designDna.name).toBe(beforeName);

    // Apply variant 0
    const applied = await s.applyAiProposal(d.project.id, prop.id, 0, d.project.revision);
    expect(applied.config.designDna.name).toBe("AI Dark Studio");
    expect(applied.files.find((f) => f.path === "SKILL.md")!.content).toContain("My manual AI note.");

    const snaps = await s.listSnapshots(d.project.id);
    expect(snaps.some((x) => x.source === "pre-restore")).toBe(true);

    // Cannot apply same proposal twice
    await expect(s.applyAiProposal(d.project.id, prop.id, 0, applied.project.revision)).rejects.toMatchObject({ code: "ALREADY_RESOLVED" });

    // Reject a second proposal
    const prop2 = await s.generateAiProposal(d.project.id, { prompt: "Warm editorial blog", variantCount: 1 });
    const rejected = await s.rejectAiProposal(d.project.id, prop2.id);
    expect(rejected.status).toBe("rejected");
  });

  it("enforces per-project hourly rate limit (429 RATE_LIMITED)", async () => {
    const s = fresh();
    const d = await s.createProject(input);
    await s.updateAiSettings({ active_provider: "builtin", model: "heuristic-v1", default_variants: 1, max_requests_per_hour: 1 });
    await s.generateAiProposal(d.project.id, { prompt: "First request" });
    await expect(s.generateAiProposal(d.project.id, { prompt: "Second request" })).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });
  });
});
