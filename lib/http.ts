import { appendClearSessionCookies, appendSessionCookies, verifyRequestAuth } from "./auth";
import { getAuthConfig } from "./auth-shared";
import { ApiError } from "./errors";

type Ctx<P> = { params: Promise<P> };
type Handler<P> = (args: { req: Request; params: P; body: Record<string, unknown> }) => Promise<unknown>;
type RouteOptions = { public?: boolean };

const fail = (status: number, code: string, message: string, extra: object = {}) =>
  Response.json({ error: { code, message, ...extra } }, { status, headers: { "cache-control": "private, no-store" } });

function requestHost(req: Request): string | null {
  const forwarded = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("host");
}

export function route<P = Record<string, never>>(handler: Handler<P>, options: RouteOptions = {}) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const authConfig = getAuthConfig();
      let refreshedTokens: Parameters<typeof appendSessionCookies>[1] | undefined;

      if (!options.public) {
        const auth = await verifyRequestAuth(req, { config: authConfig });
        if (!auth.ok) {
          const res = fail(auth.status, auth.code, auth.message);
          if (auth.clearCookies) appendClearSessionCookies(res.headers, authConfig.secureCookies);
          return res;
        }
        refreshedTokens = auth.refreshed;
      }

      let body: Record<string, unknown> = {};
      if (req.method !== "GET") {
        // Requiring JSON and a same-origin request stops other websites from writing through the user's browser.
        const origin = req.headers.get("origin");
        const host = requestHost(req);
        if (origin && host) {
          let originHost: string | null = null;
          try {
            originHost = new URL(origin).host;
          } catch {
            return fail(403, "FORBIDDEN", "Cross-origin request refused.");
          }
          if (originHost !== host) return fail(403, "FORBIDDEN", "Cross-origin request refused.");
        }
        if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415, "BAD_CONTENT_TYPE", "Send JSON.");
        const parsed: unknown = await req.json().catch(() => null);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail(400, "BAD_JSON", "The request body is not a JSON object.");
        body = parsed as Record<string, unknown>;
      }

      const result = await handler({ req, params: await ctx.params, body });
      const res = result instanceof Response ? result : Response.json(result);
      res.headers.set("cache-control", "private, no-store");
      if (refreshedTokens) appendSessionCookies(res.headers, refreshedTokens, authConfig.secureCookies);
      return res;
    } catch (e) {
      if (e instanceof ApiError) return fail(e.status, e.code, e.message, { fields: e.fields, data: e.data });
      console.error(e instanceof Error ? e.message : e);
      return fail(500, "SERVER_ERROR", "Something went wrong on the server.");
    }
  };
}
