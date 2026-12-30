import { createClient } from "@supabase/supabase-js";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  formatCookie,
  getAuthConfig,
  isEmailAllowed,
  parseCookieHeader,
  type AuthConfig,
} from "./auth-shared";

export type SessionTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

export type AuthUser = { id: string; email?: string | null };

export type AuthClient = {
  getUser(token: string): Promise<{ user: AuthUser | null; error: boolean }>;
  refreshSession(refreshToken: string): Promise<{ user: AuthUser | null; tokens: SessionTokens | null; error: boolean }>;
  signInWithPassword(email: string, password: string): Promise<{ user: AuthUser | null; tokens: SessionTokens | null; error: boolean }>;
};

export type AuthCheck =
  | { ok: true; authEnabled: boolean; email: string; userId: string; refreshed?: SessionTokens }
  | { ok: false; status: 401 | 403 | 503; code: string; message: string; clearCookies?: boolean };

export type SignInResult =
  | { ok: true; email: string; userId: string; tokens: SessionTokens }
  | { ok: false; status: 401 | 403 | 503; code: string; message: string };

const REFRESH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function makeSupabaseAuthClient(config: AuthConfig): AuthClient {
  const client = createClient(config.supabaseUrl, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return {
    async getUser(token: string) {
      const { data, error } = await client.auth.getUser(token);
      return { user: data?.user ?? null, error: Boolean(error) };
    },
    async refreshSession(refreshToken: string) {
      const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
      const s = data?.session;
      return {
        user: data?.user ?? s?.user ?? null,
        tokens: s ? { accessToken: s.access_token, refreshToken: s.refresh_token, expiresIn: s.expires_in ?? 3600 } : null,
        error: Boolean(error || !s),
      };
    },
    async signInWithPassword(email: string, password: string) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      const s = data?.session;
      return {
        user: data?.user ?? s?.user ?? null,
        tokens: s ? { accessToken: s.access_token, refreshToken: s.refresh_token, expiresIn: s.expires_in ?? 3600 } : null,
        error: Boolean(error || !s),
      };
    },
  };
}

export function appendSessionCookies(headers: Headers, tokens: SessionTokens, secure: boolean) {
  headers.append("set-cookie", formatCookie(ACCESS_COOKIE, tokens.accessToken, { maxAge: tokens.expiresIn, secure }));
  headers.append("set-cookie", formatCookie(REFRESH_COOKIE, tokens.refreshToken, { maxAge: REFRESH_COOKIE_MAX_AGE, secure }));
}

export function appendClearSessionCookies(headers: Headers, secure: boolean) {
  headers.append("set-cookie", formatCookie(ACCESS_COOKIE, "", { maxAge: 0, secure }));
  headers.append("set-cookie", formatCookie(REFRESH_COOKIE, "", { maxAge: 0, secure }));
}

export async function verifyRequestAuth(
  req: Request,
  opts?: { config?: AuthConfig; client?: AuthClient },
): Promise<AuthCheck> {
  const config = opts?.config ?? getAuthConfig();
  if (!config.enabled) {
    return { ok: true, authEnabled: false, email: "local@localhost", userId: "local" };
  }
  if (!config.configured) {
    return {
      ok: false,
      status: 503,
      code: "AUTH_NOT_CONFIGURED",
      message: "Access protection is not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY, and ALLOWED_ADMIN_EMAIL.",
    };
  }

  const cookies = parseCookieHeader(req.headers.get("cookie"));
  const accessToken = cookies.get(ACCESS_COOKIE);
  const refreshToken = cookies.get(REFRESH_COOKIE);

  if (!accessToken && !refreshToken) {
    return { ok: false, status: 401, code: "UNAUTHORIZED", message: "Please sign in to continue." };
  }

  const client = opts?.client ?? makeSupabaseAuthClient(config);

  if (accessToken) {
    const { user, error } = await client.getUser(accessToken);
    if (!error && user) {
      if (!isEmailAllowed(user.email, config.allowedEmail)) {
        return { ok: false, status: 403, code: "FORBIDDEN", message: "This account is not authorized to access this workspace.", clearCookies: true };
      }
      return { ok: true, authEnabled: true, email: user.email!.toLowerCase(), userId: user.id };
    }
  }

  if (refreshToken) {
    const { user, tokens, error } = await client.refreshSession(refreshToken);
    if (!error && user && tokens) {
      if (!isEmailAllowed(user.email, config.allowedEmail)) {
        return { ok: false, status: 403, code: "FORBIDDEN", message: "This account is not authorized to access this workspace.", clearCookies: true };
      }
      return { ok: true, authEnabled: true, email: user.email!.toLowerCase(), userId: user.id, refreshed: tokens };
    }
  }

  return { ok: false, status: 401, code: "UNAUTHORIZED", message: "Your session has expired. Please sign in again.", clearCookies: true };
}

export async function signInWithAllowlist(
  email: string,
  password: string,
  opts?: { config?: AuthConfig; client?: AuthClient },
): Promise<SignInResult> {
  const config = opts?.config ?? getAuthConfig();
  if (!config.enabled) {
    return { ok: false, status: 503, code: "AUTH_DISABLED", message: "Authentication is disabled in local backend mode." };
  }
  if (!config.configured) {
    return {
      ok: false,
      status: 503,
      code: "AUTH_NOT_CONFIGURED",
      message: "Access protection is not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY, and ALLOWED_ADMIN_EMAIL.",
    };
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { ok: false, status: 401, code: "INVALID_CREDENTIALS", message: "Invalid email or password." };
  }

  const client = opts?.client ?? makeSupabaseAuthClient(config);
  const { user, tokens, error } = await client.signInWithPassword(cleanEmail, password);
  if (error || !user || !tokens) {
    return { ok: false, status: 401, code: "INVALID_CREDENTIALS", message: "Invalid email or password." };
  }

  if (!isEmailAllowed(user.email, config.allowedEmail)) {
    return { ok: false, status: 403, code: "FORBIDDEN", message: "This account is not authorized to access this workspace." };
  }

  return { ok: true, email: user.email!.toLowerCase(), userId: user.id, tokens };
}
