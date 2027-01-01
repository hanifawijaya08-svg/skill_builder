"use client";
import Link from "next/link";
import { useState } from "react";
import { Alert, Badge, Field, PageHeader } from "@/components/ui";
import {
  BEGINNER_INTRO,
  GUIDE_FAQS,
  GUIDE_SECTIONS,
  INSTALL_PLATFORMS,
  INSTALL_STEPS,
  INSTALL_TREE,
  WORKFLOW_OVERVIEW,
  type GuideCategory,
} from "@/lib/guide-content";

type FilterMode = "all" | GuideCategory;

const FILTERS: [FilterMode, string][] = [
  ["all", "Semua"],
  ["menu", "Menu Utama"],
  ["studio", "Studio Lanjutan"],
  ["install", "Instalasi & FAQ"],
];

export default function UserGuidePage() {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const visibleSections =
    filter === "install"
      ? []
      : GUIDE_SECTIONS.filter((s) => {
          if (filter !== "all" && s.category !== filter) return false;
          if (!needle) return true;
          const haystack = [
            s.badge,
            s.title,
            s.route,
            s.summary,
            s.usefulness,
            ...s.steps,
            ...(s.highlights ?? []),
            s.tip?.title ?? "",
            s.tip?.text ?? "",
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(needle);
        });

  const visibleFaqs =
    filter === "menu" || filter === "studio"
      ? []
      : GUIDE_FAQS.filter((f) => !needle || `${f.q} ${f.a}`.toLowerCase().includes(needle));

  const installHaystack = [
    "instalasi pasang zip antigravity .agents/skills/ skill.md ekstrak combined markdown",
    ...INSTALL_PLATFORMS.flatMap((p) => [p.id, p.name, p.recommendedFormat, p.targetLocation, p.howToUse, p.beginnerNote]),
  ]
    .join(" ")
    .toLowerCase();

  const showInstall =
    filter === "all" || filter === "install" ? !needle || installHaystack.includes(needle) : false;

  const hasResults = visibleSections.length > 0 || showInstall || visibleFaqs.length > 0;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        title="Panduan Penggunaan"
        description="Penjelasan fungsi, kegunaan, dan cara pakai setiap menu & fitur terbaru di Skill Builder — ditulis sederhana untuk pemula."
      >
        <Link className="btn btn-secondary" href="/templates">Browse Templates</Link>
        <Link className="btn btn-primary" href="/skills/new">Create New Skill</Link>
      </PageHeader>

      <section aria-label="Pengantar pemula" className="card flex min-w-0 flex-col gap-3 border-l-4 border-l-primary">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success">Ramah Pemula</Badge>
          <h2 className="text-base font-semibold text-ink">{BEGINNER_INTRO.title}</h2>
        </div>
        <p className="text-sm leading-relaxed text-muted">{BEGINNER_INTRO.body}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Pembaruan Terbaru:</span>
          {BEGINNER_INTRO.updates.map((u) => (
            <a
              key={u.href}
              href={u.href}
              className="rounded-full border border-line bg-subtle px-3 py-1 text-xs font-medium text-primary break-words hover:border-primary"
            >
              {u.label} →
            </a>
          ))}
        </div>
      </section>

      <section aria-label="Alur kerja 5 tahap" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {WORKFLOW_OVERVIEW.map((item) => (
          <div key={item.step} className="card flex min-w-0 flex-col gap-1 border-t-4 border-t-primary p-4">
            <span className="text-xs font-bold uppercase tracking-wide text-primary">Tahap {item.step}</span>
            <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
            <p className="text-xs text-muted break-words">{item.desc}</p>
          </div>
        ))}
      </section>

      <section className="card flex min-w-0 flex-col gap-4" aria-label="Pencarian panduan">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Cari panduan menu atau fitur">
            {(props) => (
              <input
                {...props}
                type="search"
                className="input"
                placeholder="Misalnya: Sidebar, Font, ChatGPT, Auto-Fix, Testing, API key…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
          </Field>
          {(query || filter !== "all") && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Reset Filter
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Kategori panduan">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              className={`btn min-h-9 px-3 py-1 text-xs ${filter === key ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {(visibleSections.length > 0 || showInstall || visibleFaqs.length > 0) && (
          <nav aria-label="Daftar cepat panduan" className="flex flex-wrap gap-2 border-t border-line pt-3">
            {visibleSections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="rounded-full border border-line bg-subtle px-3 py-1 text-xs font-medium text-ink break-words hover:border-primary hover:text-primary"
              >
                {s.badge}: {s.title.split(" — ")[0]}
              </a>
            ))}
            {showInstall && (
              <a
                href="#instalasi"
                className="rounded-full border border-line bg-subtle px-3 py-1 text-xs font-medium text-ink hover:border-primary hover:text-primary"
              >
                Instalasi 5 Platform AI
              </a>
            )}
            {visibleFaqs.length > 0 && (
              <a
                href="#faq"
                className="rounded-full border border-line bg-subtle px-3 py-1 text-xs font-medium text-ink hover:border-primary hover:text-primary"
              >
                FAQ ({visibleFaqs.length})
              </a>
            )}
          </nav>
        )}
      </section>

      {!hasResults && (
        <div className="card text-sm font-semibold">
          Tidak ada panduan yang cocok dengan &ldquo;{query}&rdquo;.
        </div>
      )}

      {visibleSections.length > 0 && (
        <div className="flex flex-col gap-4">
          {visibleSections.map((s) => (
            <article key={s.id} id={s.id} className="card flex min-w-0 scroll-mt-4 flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <Badge tone={s.category === "studio" ? "warning" : "neutral"}>{s.badge}</Badge>
                    <code className="rounded bg-subtle px-2 py-0.5 font-mono text-xs text-primary break-all">
                      {s.route}
                    </code>
                  </div>
                  <h2 className="text-lg font-semibold text-ink break-words">{s.title}</h2>
                </div>
                {s.actionHref && s.actionLabel && (
                  <Link className="btn btn-secondary min-h-9 shrink-0 px-3 py-1 text-xs" href={s.actionHref}>
                    {s.actionLabel} →
                  </Link>
                )}
              </div>

              <div className="grid gap-2.5 rounded-xl border border-line bg-subtle/60 p-3.5 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wide text-primary">Fungsi</p>
                  <p className="mt-1 text-ink break-words">{s.summary}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wide text-primary">Kegunaan</p>
                  <p className="mt-1 text-muted break-words">{s.usefulness}</p>
                </div>
              </div>

              {s.highlights && (
                <div className="flex flex-wrap gap-1.5">
                  {s.highlights.map((h) => (
                    <Badge key={h} tone="neutral">{h}</Badge>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-muted">Cara Pakai</h3>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink">
                  {s.steps.map((step, i) => (
                    <li key={i} className="break-words">{step}</li>
                  ))}
                </ol>
              </div>

              {s.tip && (
                <Alert tone={s.tip.tone === "warn" ? "warning" : s.tip.tone === "success" ? "success" : "neutral"}>
                  <p className="font-semibold">{s.tip.title}</p>
                  <p className="mt-0.5 break-words">{s.tip.text}</p>
                </Alert>
              )}
            </article>
          ))}
        </div>
      )}

      {showInstall && (
        <section id="instalasi" className="card flex min-w-0 scroll-mt-4 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">Instalasi</Badge>
            <code className="rounded bg-subtle px-2 py-0.5 font-mono text-xs text-primary break-all">
              ZIP / Combined Markdown
            </code>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink">Cara Memasang &amp; Memakai Skill di 5 Platform AI</h2>
            <p className="mt-1 text-sm text-muted">
              Pilih format yang paling cocok dengan aplikasi AI favorit Anda. Semua bisa diekspor langsung dari menu Export proyek skill.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {INSTALL_PLATFORMS.map((p) => (
              <div key={p.id} className="flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-subtle/60 p-3.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-ink break-words">{p.name}</h3>
                  <Badge tone={p.recommendedFormat.includes("ZIP") ? "success" : "neutral"}>{p.recommendedFormat}</Badge>
                </div>
                <p className="text-xs text-muted">
                  <span className="font-semibold text-ink">Lokasi pasang: </span>
                  <code className="font-mono text-primary break-all">{p.targetLocation}</code>
                </p>
                <p className="text-xs text-ink break-words">{p.howToUse}</p>
                <p className="mt-auto border-t border-line pt-2 text-xs text-muted break-words">{p.beginnerNote}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <h3 className="text-sm font-semibold text-ink">Struktur Folder ZIP di Google Antigravity</h3>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink">
              {INSTALL_STEPS.map((step, i) => (
                <li key={i} className="break-words">{step}</li>
              ))}
            </ol>
            <pre className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-xs leading-5 text-white">
              <code>{INSTALL_TREE}</code>
            </pre>
          </div>
        </section>
      )}

      {visibleFaqs.length > 0 && (
        <section id="faq" className="card flex min-w-0 scroll-mt-4 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">FAQ</Badge>
            <h2 className="text-lg font-semibold text-ink">Tanya Jawab Pemula</h2>
          </div>
          <div className="flex flex-col gap-3">
            {visibleFaqs.map((item, idx) => (
              <div key={idx} className="min-w-0 rounded-xl border border-line bg-subtle/60 p-3.5 text-sm">
                <h3 className="font-semibold text-ink break-words">{idx + 1}. {item.q}</h3>
                <p className="mt-1 text-muted break-words">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
