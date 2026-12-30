"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { safeNextPath } from "@/lib/auth-shared";
import { api, RequestError } from "@/lib/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = safeNextPath(params.get("next"));
  const initialError = params.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError === "config"
      ? "Access protection is not configured on the server. Set SUPABASE_URL, SUPABASE_ANON_KEY, and ALLOWED_ADMIN_EMAIL."
      : initialError === "forbidden"
        ? "This account is not authorized to access this workspace."
        : null,
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api<{ email: string }>("/api/auth/login", "POST", { email, password });
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      if (err instanceof RequestError) setError(err.message);
      else setError("Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="card w-full max-w-[420px]">
        <div className="mb-6">
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">Frontend Skill Builder</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Private single-user workspace protected by Supabase Auth.</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-[10px] border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-ink">
              Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-ink">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn btn-primary w-full">
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-muted">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
