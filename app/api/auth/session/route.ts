import { appendClearSessionCookies, appendSessionCookies, verifyRequestAuth } from "@/lib/auth";
import { getAuthConfig } from "@/lib/auth-shared";
import { route } from "@/lib/http";

export const GET = route(
  async ({ req }) => {
    const config = getAuthConfig();
    if (!config.enabled) {
      return { authEnabled: false, configured: config.configured, authenticated: true, email: null };
    }
    const auth = await verifyRequestAuth(req, { config });
    if (!auth.ok) {
      const res = Response.json({ authEnabled: true, configured: config.configured, authenticated: false, email: null });
      if (auth.clearCookies) appendClearSessionCookies(res.headers, config.secureCookies);
      return res;
    }
    const res = Response.json({ authEnabled: true, configured: true, authenticated: true, email: auth.email });
    if (auth.refreshed) appendSessionCookies(res.headers, auth.refreshed, config.secureCookies);
    return res;
  },
  { public: true },
);
