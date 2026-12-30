import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { ApiError } from "../errors";

const VERSION = "v1";
const SALT = "fsb-ai-keys-v1";
const INFO = "aes-256-gcm";

function deriveKey(env: Record<string, string | undefined> = process.env): Buffer {
  const explicit = env.AI_ENCRYPTION_SECRET?.trim();
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const onVercel = env.VERCEL === "1";
  const isProd = onVercel || (env.NODE_ENV === "production" && env.DATA_BACKEND !== "local");

  const ikm = explicit || serviceKey || (isProd ? "" : env.LOCAL_AI_SECRET?.trim() || "fsb-local-demo-only-key");
  if (!ikm) {
    throw new ApiError(503, "ENCRYPTION_NOT_CONFIGURED", "Set AI_ENCRYPTION_SECRET or SUPABASE_SERVICE_ROLE_KEY on the server to store encrypted API keys.");
  }
  return Buffer.from(hkdfSync("sha256", Buffer.from(ikm, "utf8"), Buffer.from(SALT, "utf8"), Buffer.from(INFO, "utf8"), 32));
}

export function maskApiKey(raw: string): string {
  const clean = raw.trim();
  if (clean.length <= 8) return "••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

export function encryptApiKey(plaintext: string, env: Record<string, string | undefined> = process.env): string {
  const key = deriveKey(env);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${VERSION}:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptApiKey(ciphertext: string, env: Record<string, string | undefined> = process.env): string {
  const parts = ciphertext.split(":");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new ApiError(500, "DECRYPT_FAILED", "Stored API key format is invalid. Please re-save it in AI Settings.");
  }
  try {
    const key = deriveKey(env);
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const data = Buffer.from(parts[3], "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    throw new ApiError(500, "DECRYPT_FAILED", "Could not decrypt stored API key. Check AI_ENCRYPTION_SECRET or re-save the key.");
  }
}
