import { appendSessionCookies, signInWithAllowlist } from "@/lib/auth";
import { getAuthConfig } from "@/lib/auth-shared";
import { ApiError } from "@/lib/errors";
import { route } from "@/lib/http";

export const POST = route(
  async ({ body }) => {
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";
    const result = await signInWithAllowlist(email, password);
    if (!result.ok) throw new ApiError(result.status, result.code, result.message);

    const res = Response.json({ email: result.email, userId: result.userId });
    appendSessionCookies(res.headers, result.tokens, getAuthConfig().secureCookies);
    return res;
  },
  { public: true },
);
