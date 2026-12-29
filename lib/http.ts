import { ApiError } from "./errors";

type Ctx<P> = { params: Promise<P> };
type Handler<P> = (args: { req: Request; params: P; body: Record<string, unknown> }) => Promise<unknown>;

const fail = (status: number, code: string, message: string, extra: object = {}) => Response.json({ error: { code, message, ...extra } }, { status });

export function route<P = Record<string, never>>(handler: Handler<P>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      let body: Record<string, unknown> = {};
      if (req.method !== "GET") {
        // No login in M1: requiring JSON and a same-origin request stops other websites from writing through the user's browser.
        const origin = req.headers.get("origin");
        if (origin && new URL(origin).host !== req.headers.get("host")) return fail(403, "FORBIDDEN", "Cross-origin request refused.");
        if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415, "BAD_CONTENT_TYPE", "Send JSON.");
        const parsed: unknown = await req.json().catch(() => null);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail(400, "BAD_JSON", "The request body is not a JSON object.");
        body = parsed as Record<string, unknown>;
      }
      const result = await handler({ req, params: await ctx.params, body });
      return result instanceof Response ? result : Response.json(result);
    } catch (e) {
      if (e instanceof ApiError) return fail(e.status, e.code, e.message, { fields: e.fields, data: e.data });
      console.error(e instanceof Error ? e.message : e);
      return fail(500, "SERVER_ERROR", "Something went wrong on the server.");
    }
  };
}
