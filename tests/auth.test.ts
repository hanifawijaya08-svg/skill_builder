import { describe, expect, it } from "vitest";
import { signInWithAllowlist, verifyRequestAuth, type AuthClient } from "../lib/auth";
import { ACCESS_COOKIE, REFRESH_COOKIE, formatCookie, getAuthConfig, isEmailAllowed, parseCookieHeader, safeNextPath, type AuthConfig } from "../lib/auth-shared";

const BASE_CONFIG: AuthConfig = {
  enabled: true,
  configured: true,
  supabaseUrl: "https://example.supabase.co",
  anonKey: "anon-key",
  allowedEmail: "owner@example.com",
  secureCookies: true,
};

function makeClient(overrides: Partial<AuthClient> = {}): AuthClient {
  return {
    getUser: async () => ({ user: null, error: true }),
    refreshSession: async () => ({ user: null, tokens: null, error: true }),
    signInWithPassword: async () => ({ user: null, tokens: null, error: true }),
    ...overrides,
  };
}

const reqWithCookies = (pairs: Record<string, string>) =>
  new Request("https://app.example/api/skills", {
    headers: { cookie: Object.entries(pairs).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") },
  });

describe("auth shared helpers", () => {
  it("enforces fail-closed auth policy on Vercel and production", () => {
    expect(getAuthConfig({ VERCEL: "1", DATA_BACKEND: "local" }).enabled).toBe(true);
    expect(getAuthConfig({ VERCEL: "1" }).configured).toBe(false);
    expect(getAuthConfig({ DATA_BACKEND: "local" }).enabled).toBe(false);
    expect(getAuthConfig({ DATA_BACKEND: "local", AUTH_ENABLED: "true" }).enabled).toBe(true);
    expect(getAuthConfig({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "k", ALLOWED_ADMIN_EMAIL: " Owner@Example.com " })).toMatchObject({
      enabled: true,
      configured: true,
      allowedEmail: "owner@example.com",
    });
  });

  it("matches only the single allowlisted email case-insensitively", () => {
    expect(isEmailAllowed("OWNER@example.com", "owner@example.com")).toBe(true);
    expect(isEmailAllowed("other@example.com", "owner@example.com")).toBe(false);
    expect(isEmailAllowed("", "owner@example.com")).toBe(false);
    expect(isEmailAllowed("owner@example.com", "")).toBe(false);
  });

  it("sanitizes next redirect paths against open redirects", () => {
    expect(safeNextPath("/skills/abc?tab=rules")).toBe("/skills/abc?tab=rules");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil")).toBe("/dashboard");
    expect(safeNextPath("/login")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });

  it("formats HttpOnly SameSite=Lax cookies and parses them back", () => {
    const cookie = formatCookie(ACCESS_COOKIE, "tok+1/=", { maxAge: 3600, secure: true });
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Secure");
    const parsed = parseCookieHeader(cookie.split(";")[0]);
    expect(parsed.get(ACCESS_COOKIE)).toBe("tok+1/=");
  });
});

describe("verifyRequestAuth", () => {
  it("skips checks only when auth is explicitly disabled", async () => {
    const res = await verifyRequestAuth(new Request("http://127.0.0.1/api/skills"), {
      config: { ...BASE_CONFIG, enabled: false },
    });
    expect(res).toMatchObject({ ok: true, authEnabled: false });
  });

  it("fails closed with 503 when auth env vars are missing", async () => {
    const res = await verifyRequestAuth(new Request("https://app.example/api/skills"), {
      config: { ...BASE_CONFIG, configured: false },
    });
    expect(res).toMatchObject({ ok: false, status: 503, code: "AUTH_NOT_CONFIGURED" });
  });

  it("rejects missing cookies with 401", async () => {
    const res = await verifyRequestAuth(new Request("https://app.example/api/skills"), {
      config: BASE_CONFIG,
      client: makeClient(),
    });
    expect(res).toMatchObject({ ok: false, status: 401, code: "UNAUTHORIZED" });
  });

  it("allows valid allowlisted access token", async () => {
    const res = await verifyRequestAuth(reqWithCookies({ [ACCESS_COOKIE]: "good" }), {
      config: BASE_CONFIG,
      client: makeClient({ getUser: async () => ({ user: { id: "u1", email: "OWNER@example.com" }, error: false }) }),
    });
    expect(res).toMatchObject({ ok: true, email: "owner@example.com", userId: "u1" });
  });

  it("blocks non-allowlisted user with 403 and clears cookies", async () => {
    const res = await verifyRequestAuth(reqWithCookies({ [ACCESS_COOKIE]: "other" }), {
      config: BASE_CONFIG,
      client: makeClient({ getUser: async () => ({ user: { id: "u2", email: "intruder@example.com" }, error: false }) }),
    });
    expect(res).toMatchObject({ ok: false, status: 403, code: "FORBIDDEN", clearCookies: true });
  });

  it("refreshes expired access token when refresh token belongs to allowlisted user", async () => {
    const tokens = { accessToken: "new-a", refreshToken: "new-r", expiresIn: 3600 };
    const res = await verifyRequestAuth(reqWithCookies({ [ACCESS_COOKIE]: "old", [REFRESH_COOKIE]: "r1" }), {
      config: BASE_CONFIG,
      client: makeClient({
        getUser: async () => ({ user: null, error: true }),
        refreshSession: async () => ({ user: { id: "u1", email: "owner@example.com" }, tokens, error: false }),
      }),
    });
    expect(res).toMatchObject({ ok: true, email: "owner@example.com", refreshed: tokens });
  });

  it("rejects refreshed session for non-allowlisted user with 403", async () => {
    const res = await verifyRequestAuth(reqWithCookies({ [REFRESH_COOKIE]: "r1" }), {
      config: BASE_CONFIG,
      client: makeClient({
        refreshSession: async () => ({
          user: { id: "u2", email: "other@example.com" },
          tokens: { accessToken: "a", refreshToken: "r", expiresIn: 3600 },
          error: false,
        }),
      }),
    });
    expect(res).toMatchObject({ ok: false, status: 403, code: "FORBIDDEN", clearCookies: true });
  });
});

describe("signInWithAllowlist", () => {
  it("returns generic 401 on invalid credentials", async () => {
    const res = await signInWithAllowlist("owner@example.com", "wrong", {
      config: BASE_CONFIG,
      client: makeClient(),
    });
    expect(res).toMatchObject({ ok: false, status: 401, code: "INVALID_CREDENTIALS" });
  });

  it("returns 403 when valid Supabase user is not the allowlisted email", async () => {
    const res = await signInWithAllowlist("other@example.com", "secret", {
      config: BASE_CONFIG,
      client: makeClient({
        signInWithPassword: async () => ({
          user: { id: "u2", email: "other@example.com" },
          tokens: { accessToken: "a", refreshToken: "r", expiresIn: 3600 },
          error: false,
        }),
      }),
    });
    expect(res).toMatchObject({ ok: false, status: 403, code: "FORBIDDEN" });
  });

  it("returns session tokens for the allowlisted owner", async () => {
    const tokens = { accessToken: "a", refreshToken: "r", expiresIn: 3600 };
    const res = await signInWithAllowlist("Owner@example.com", "secret", {
      config: BASE_CONFIG,
      client: makeClient({
        signInWithPassword: async () => ({ user: { id: "u1", email: "owner@example.com" }, tokens, error: false }),
      }),
    });
    expect(res).toMatchObject({ ok: true, email: "owner@example.com", userId: "u1", tokens });
  });
});
