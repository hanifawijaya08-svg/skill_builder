"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";

const NAV = [
  ["/dashboard", "Dashboard"],
  ["/skills/new", "Create Skill"],
  ["/skills", "My Skills"],
  ["/templates", "Templates"],
  ["/design-dna", "Design DNA"],
  ["/validation", "Validation Center"],
  ["/settings/ai", "AI Settings"],
  ["/guide", "User Guide"],
] as const;

type SessionInfo = { authEnabled: boolean; authenticated: boolean; email: string | null };

function Nav() {
  const path = usePathname();
  // The most specific match wins, so /skills/new does not also highlight My Skills.
  const active = NAV.map(([href]) => href).filter((h) => path === h || path.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  return (
    <nav aria-label="Primary" className="flex flex-col gap-1 p-3">
      {NAV.map(([href, label]) => (
        <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-[10px] px-3 text-sm font-medium ${active === href ? "bg-subtle font-semibold text-primary" : "text-muted hover:bg-subtle"}`}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

function SessionBar({ session }: { session: SessionInfo | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!session?.authEnabled || !session.authenticated) return null;

  async function signOut() {
    setBusy(true);
    try {
      await api("/api/auth/logout", "POST", {});
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="mt-auto border-t border-line p-3">
      {session.email && <p className="mb-2 truncate px-1 text-xs text-muted" title={session.email}>{session.email}</p>}
      <button type="button" className="btn btn-secondary w-full" disabled={busy} onClick={signOut}>
        {busy ? "Signing out..." : "Sign out"}
      </button>
    </div>
  );
}

const Brand = () => (
  <div className="flex h-16 flex-col justify-center border-b border-line px-5">
    <span className="font-bold">Skill Builder</span>
    <span className="text-xs text-muted">Frontend &amp; QA · M4</span>
  </div>
);

export function Shell({ children }: { children: React.ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const isLogin = path === "/login";
  const [session, setSession] = useState<SessionInfo | null>(null);

  useEffect(() => drawer.current?.close(), [path]);
  useEffect(() => {
    if (isLogin) return;
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SessionInfo | null) => {
        if (active && d) setSession(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isLogin]);

  if (isLogin) return <main id="main">{children}</main>;

  return (
    <div className="min-h-screen xl:pl-[248px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] flex-col border-r border-line bg-surface xl:flex">
        <Brand />
        <Nav />
        <SessionBar session={session} />
      </aside>
      <header className="flex h-16 items-center gap-3 border-b border-line bg-surface px-4 xl:hidden">
        <button type="button" className="btn btn-secondary" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
          Menu
        </button>
        <span className="font-bold">Skill Builder</span>
      </header>
      {/* A modal dialog traps focus, closes on Escape and returns focus to the Menu button. */}
      <dialog ref={drawer} aria-label="Navigation" className="m-0 h-dvh max-h-none w-[248px] flex-col bg-surface open:flex backdrop:bg-ink/30"
        onClick={(e) => e.target === e.currentTarget && drawer.current?.close()}>
        <Brand />
        <Nav />
        <button type="button" className="btn btn-secondary mx-3" onClick={() => drawer.current?.close()}>
          Close menu
        </button>
        <SessionBar session={session} />
      </dialog>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1200px] p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
