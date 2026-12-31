"use client";
import Link from "next/link";
import { useState } from "react";
import { Alert, Badge, Field, PageHeader } from "@/components/ui";
import { GUIDE_FAQS, GUIDE_SECTIONS, INSTALL_STEPS, INSTALL_TREE, WORKFLOW_OVERVIEW, type GuideCategory } from "@/lib/guide-content";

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

  const showInstall =
    filter === "all" || filter === "install"
      ? !needle || "instalasi pasang zip antigravity .agents/skills/ skill.md ekstrak".includes(needle)
      : false;

  const hasResults = visibleSections.length > 0 || showInstall || visibleFaqs.length > 0;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        title="Panduan Penggunaan"
        description="Panduan lengkap setiap menu dan fitur di Skill Builder — disusun berurutan dan ramah pemula."
      >
        <Link className="btn btn-secondary" href="/templates">Browse Templates</Link>
        <Link className="btn btn-primary" href="/skills/new">Create New Skill</Link>
      </PageHeader>

      <section aria-label="Alur kerja 5 tahap" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {WORKFLOW_OVERVIEW.map((item) => (
          <div key={item.step} className="card flex flex-col gap-1 border-t-4 border-t-primary p-4">
            <span className="text-xs font-bold uppercase tracking-wide text-primary">Tahap {item.step}</span>
            <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
            <p className="text-xs text-muted">{item.desc}</p>
          </div>
        ))}
      </section>

      <section className="card flex flex-col gap-4" aria-label="Pencarian panduan">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Cari panduan menu atau fitur">
            {(props) => (
              <input
                {...props}
                type="search"
                className="input"
                placeholder="Misalnya: Auto-Fix, Testing, API key, Restore…"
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

        {visibleSections.length > 0 && (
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
                Instalasi Antigravity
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
                  <p className="mt-1 text-sm text-muted">{s.summary}</p>
                </div>
                {s.actionHref && s.actionLabel && (
                  <Link className="btn btn-secondary min-h-9 shrink-0 px-3 py-1 text-xs" href={s.actionHref}>
                    {s.actionLabel} →
                  </Link>
                )}
              </div>

              {s.highlights && (
                <div className="flex flex-wrap gap-1.5">
                  {s.highlights.map((h) => (
                    <Badge key={h} tone="neutral">{h}</Badge>
                  ))}
                </div>
              )}

              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink">
                {s.steps.map((step, i) => (
                  <li key={i} className="break-words">{step}</li>
                ))}
              </ol>

              {s.tip && (
                <Alert tone={s.tip.tone === "warn" ? "warning" : s.tip.tone === "success" ? "success" : "neutral"}>
                  <p className="font-semibold">{s.tip.title}</p>
                  <p className="mt-0.5">{s.tip.text}</p>
                </Alert>
              )}
            </article>
          ))}
        </div>
      )}

      {showInstall && (
        <section id="instalasi" className="card flex min-w-0 scroll-mt-4 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">Instalasi</Badge>
            <code className="rounded bg-subtle px-2 py-0.5 font-mono text-xs text-primary break-all">
              .agents/skills/&lt;slug&gt;/
            </code>
          </div>
          <h2 className="text-lg font-semibold text-ink">Cara Memasang Skill ZIP di Google Antigravity</h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink">
            {INSTALL_STEPS.map((step, i) => (
              <li key={i} className="break-words">{step}</li>
            ))}
          </ol>
          <pre className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-xs leading-5 text-white">
            <code>{INSTALL_TREE}</code>
          </pre>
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
              <div key={idx} className="rounded-xl border border-line bg-subtle/60 p-3.5 text-sm">
                <h3 className="font-semibold text-ink">{idx + 1}. {item.q}</h3>
                <p className="mt-1 text-muted">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
