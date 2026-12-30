export const ACCESS_COOKIE = "fsb_access";
export const REFRESH_COOKIE = "fsb_refresh";

export type AuthConfig = {
  enabled: boolean;
  configured: boolean;
  supabaseUrl: string;
  anonKey: string;
  allowedEmail: string;
  secureCookies: boolean;
};

/**
 * Auth policy:
 * - Always enabled on Vercel (fail-closed even if DATA_BACKEND/AUTH_ENABLED are mis-set).
 * - Enabled when AUTH_ENABLED=true.
 * - Disabled only for explicit local demo/test runs (DATA_BACKEND=local, not on Vercel).
 * - Enabled by default for Supabase backends and production builds.
 */
export function getAuthConfig(env: Record<string, string | undefined> = process.env): AuthConfig {
  const onVercel = env.VERCEL === "1";
  const isLocalBackend = env.DATA_BACKEND === "local";
  const enabled = onVercel || env.AUTH_ENABLED === "true" || !isLocalBackend;

  const supabaseUrl = (env.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const anonKey = (env.SUPABASE_ANON_KEY ?? "").trim();
  const allowedEmail = (env.ALLOWED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const configured = Boolean(supabaseUrl && anonKey && allowedEmail);
  const secureCookies = onVercel || env.NODE_ENV === "production";

  return { enabled, configured, supabaseUrl, anonKey, allowedEmail, secureCookies };
}

export function isEmailAllowed(email: string | null | undefined, allowedEmail: string): boolean {
  const normalized = (email ?? "").trim().toLowerCase();
  const expected = allowedEmail.trim().toLowerCase();
  return Boolean(normalized && expected && normalized === expected);
}

/** Prevents open redirects by allowing only single-leading-slash relative paths. */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/dashboard";
  if (raw === "/login" || raw.startsWith("/login?")) return "/dashboard";
  return raw;
}

export function parseCookieHeader(header: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!header) return map;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      map.set(key, decodeURIComponent(val));
    } catch {
      map.set(key, val);
    }
  }
  return map;
}

export function formatCookie(name: string, value: string, { maxAge, secure }: { maxAge: number; secure: boolean }): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.max(0, Math.floor(maxAge))}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}
