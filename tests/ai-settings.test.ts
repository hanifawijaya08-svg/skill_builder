import { describe, expect, it } from "vitest";
import { decryptApiKey, encryptApiKey, maskApiKey } from "../lib/ai/crypto";
import { localStore } from "../lib/db/local";
import { makeService } from "../lib/service";
import type { AiProviderKeyRow } from "../lib/types";

describe("AI Key AES-256-GCM Encryption & Masking", () => {
  const testEnv = { AI_ENCRYPTION_SECRET: "test-encryption-secret-for-vitest-only" };

  it("encrypts with random IV, decrypts cleanly, rejects tampering, and masks keys", () => {
    const raw = "AIzaSyTestSecretKey987654";
    const c1 = encryptApiKey(raw, testEnv);
    const c2 = encryptApiKey(raw, testEnv);
    expect(c1).not.toBe(c2);
    expect(c1).not.toContain(raw);
    expect(decryptApiKey(c1, testEnv)).toBe(raw);
    expect(decryptApiKey(c2, testEnv)).toBe(raw);

    const tampered = `${c1.slice(0, -2)}AA`;
    expect(() => decryptApiKey(tampered, testEnv)).toThrow(/decrypt/i);
    expect(maskApiKey(raw)).toBe("AIza••••7654");
    expect(maskApiKey("short")).toBe("••••");
  });

  it("fails closed on Vercel when neither AI_ENCRYPTION_SECRET nor SUPABASE_SERVICE_ROLE_KEY is set", () => {
    expect(() => encryptApiKey("AIzaSyTestSecretKey987654", { VERCEL: "1" })).toThrow(/ENCRYPTION_NOT_CONFIGURED|AI_ENCRYPTION_SECRET/i);
  });
});

describe("AI Settings Upgrade (Groq, Custom Model, Key Vault, Test Connection)", () => {
  it("stores encrypted keys in DB, returns only masked hints, and deletes keys cleanly", async () => {
    const store = localStore();
    const s = makeService(store);
    const secret = "AIzaSyVaultDemoKey123456";

    const afterSave = await s.saveAiProviderKey("gemini", secret);
    const gemini = afterSave.providers.find((p) => p.id === "gemini")!;
    expect(gemini.configured).toBe(true);
    expect(gemini.source).toBe("db");
    expect(gemini.keyHint).toBe("AIza••••3456");
    expect(JSON.stringify(afterSave)).not.toContain(secret);
    expect(JSON.stringify(afterSave)).not.toContain("v1:");

    const [stored] = await store.list<AiProviderKeyRow>("ai_provider_keys", { provider: "gemini" });
    expect(stored.encrypted_key).not.toContain(secret);
    expect(stored.encrypted_key.startsWith("v1:")).toBe(true);

    const afterDelete = await s.deleteAiProviderKey("gemini");
    expect(afterDelete.providers.find((p) => p.id === "gemini")!.source).not.toBe("db");
  });

  it("supports Groq, custom model IDs, and test connection", async () => {
    const s = makeService(localStore());
    const updated = await s.updateAiSettings({
      active_provider: "groq",
      model: "custom/llama-fast-v2",
      default_variants: 3,
      max_requests_per_hour: 45,
    });
    expect(updated.settings).toMatchObject({
      active_provider: "groq",
      model: "custom/llama-fast-v2",
      default_variants: 3,
      max_requests_per_hour: 45,
    });
    expect(updated.providers.some((p) => p.id === "groq")).toBe(true);

    const builtinTest = await s.testAiProvider({ provider: "builtin", model: "heuristic-v1" });
    expect(builtinTest.ok).toBe(true);
    expect(builtinTest.message).toMatch(/ready/i);

    const missingKeyTest = await s.testAiProvider({ provider: "groq", model: "llama-3.3-70b-versatile" });
    expect(missingKeyTest.ok).toBe(false);
    expect(missingKeyTest.message).toMatch(/no api key/i);
  });

  it("exposes official HTTPS keyUrl and beginner note for external providers only", async () => {
    const s = makeService(localStore());
    const { providers } = await s.getAiSettings();
    const byId = Object.fromEntries(providers.map((p) => [p.id, p]));

    expect(byId.builtin.keyUrl).toBeNull();
    expect(byId.builtin.keyNote).toBeNull();
    expect(byId.gemini.keyUrl).toBe("https://aistudio.google.com/apikey");
    expect(byId.openai.keyUrl).toBe("https://platform.openai.com/api-keys");
    expect(byId.openrouter.keyUrl).toBe("https://openrouter.ai/keys");
    expect(byId.groq.keyUrl).toBe("https://console.groq.com/keys");

    for (const id of ["gemini", "openai", "openrouter", "groq"] as const) {
      expect(byId[id].keyUrl).toMatch(/^https:\/\//);
      expect(byId[id].keyNote?.length ?? 0).toBeGreaterThan(10);
    }
  });
});
