import { appendClearSessionCookies } from "@/lib/auth";
import { getAuthConfig } from "@/lib/auth-shared";
import { route } from "@/lib/http";

export const POST = route(
  async () => {
    const res = Response.json({ ok: true });
    appendClearSessionCookies(res.headers, getAuthConfig().secureCookies);
    return res;
  },
  { public: true },
);
