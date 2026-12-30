import { NextResponse, type NextRequest } from "next/server";
import { appendClearSessionCookies, appendSessionCookies, verifyRequestAuth } from "./lib/auth";
import { getAuthConfig, safeNextPath } from "./lib/auth-shared";

const PUBLIC_PATHS = new Set(["/login", "/api/auth/login", "/api/auth/logout", "/api/auth/session"]);

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const config = getAuthConfig();
  if (!config.enabled) return NextResponse.next();

  const auth = await verifyRequestAuth(request, { config });
  const isApi = pathname.startsWith("/api/");

  if (!auth.ok) {
    if (isApi) {
      const res = NextResponse.json({ error: { code: auth.code, message: auth.message } }, { status: auth.status });
      res.headers.set("cache-control", "private, no-store");
      if (auth.clearCookies) appendClearSessionCookies(res.headers, config.secureCookies);
      return res;
    }

    const loginUrl = new URL("/login", request.url);
    if (auth.status === 503) {
      loginUrl.searchParams.set("error", "config");
    } else if (auth.status === 403) {
      loginUrl.searchParams.set("error", "forbidden");
    } else {
      const target = safeNextPath(`${pathname}${search}`);
      if (target !== "/dashboard") loginUrl.searchParams.set("next", target);
    }
    const res = NextResponse.redirect(loginUrl);
    if (auth.clearCookies) appendClearSessionCookies(res.headers, config.secureCookies);
    return res;
  }

  const res = NextResponse.next();
  if (isApi) res.headers.set("cache-control", "private, no-store");
  if (auth.refreshed) appendSessionCookies(res.headers, auth.refreshed, config.secureCookies);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
