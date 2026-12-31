"use client";
import Link from "next/link";
import { useLoad } from "@/lib/client";
import { formatDate, Loading, PageHeader, StatusBadge } from "@/components/ui";
import type { ProjectRow } from "@/lib/types";

export default function Dashboard() {
  const { data, error, reload } = useLoad<{ skills: ProjectRow[] }>("/api/skills");
  const skills = data?.skills ?? [];
  const active = skills.filter((s) => s.status !== "archived");
  const count = (status: string) => active.filter((s) => s.status === status).length;
  const cards = [["Total Skills", active.length, "/skills"], ["Drafts", count("draft"), "/skills?status=draft"], ["Validated", count("validated"), "/skills?status=validated"], ["Exported", count("exported"), "/skills?status=exported"]] as const;
  return (
    <>
      <PageHeader title="Dashboard" description="Create, validate and export frontend skills for your coding agent.">
        <Link className="btn btn-primary" href="/skills/new">Create New Skill</Link>
      </PageHeader>
      {!data ? <Loading error={error} retry={reload} /> : (
        <div className="flex flex-col gap-6">
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(([label, value, href]) => (
              <li key={label}><Link href={href} className="card block hover:border-primary"><span className="text-sm text-muted">{label}</span><span className="block text-3xl font-bold">{value}</span></Link></li>
            ))}
          </ul>
          {!skills.length ? (
            <section className="card" aria-labelledby="start">
              <h2 id="start" className="text-lg font-semibold">No skills yet</h2>
              <ol className="my-3 list-decimal pl-5 text-sm text-muted">
                <li>Create a skill and describe when the agent should use it.</li>
                <li>Choose a Design DNA and your rules.</li>
                <li>Generate, validate and export the package.</li>
              </ol>
              <Link className="btn btn-primary" href="/skills/new">Create First Skill</Link>
            </section>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-3">
              <section className="card lg:col-span-2" aria-labelledby="recent">
                <h2 id="recent" className="mb-2 text-lg font-semibold">Recent Skills</h2>
                <ul>
                  {active.slice(0, 5).map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
                      <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
                        <p className="font-semibold">{s.display_name}</p>
                        <p className="truncate text-sm text-muted" title={s.description}>{s.description}</p>
                        <p className="text-xs text-muted">Agent Skills standard · rev {s.revision} · {formatDate(s.updated_at)}</p>
                      </div>
                      <StatusBadge status={s.status} />
                      <Link className="btn btn-secondary" href={`/skills/${s.id}`} aria-label={`Open ${s.display_name}`}>Open</Link>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="card flex flex-col gap-2" aria-labelledby="quick">
                <h2 id="quick" className="text-lg font-semibold">Quick Actions</h2>
                <Link className="btn btn-secondary" href="/skills">Open My Skills</Link>
                <Link className="btn btn-secondary" href="/templates">Browse Templates</Link>
                <Link className="btn btn-secondary" href="/skills/import">Import Skill</Link>
                <Link className="btn btn-secondary" href="/design-dna">Manage Design DNA</Link>
                <Link className="btn btn-secondary" href="/validation">Validation Center</Link>
              </section>
            </div>
          )}
          <section className="card" aria-labelledby="builders">
            <h2 id="builders" className="mb-2 text-lg font-semibold">Builder Availability</h2>
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              <li><strong>Guided Setup</strong>: available — step-by-step setup for tokens, rules, validation, and export</li>
              <li><strong>Visual Appearance Studio</strong>: available — colors (Light/Dark + Auto-Fix Contrast), layout, components, motion, and embeds with Live Preview</li>
              <li><strong>AI Proposal Studio</strong>: available — draft and refine designs from prompts or reference images with diff review before applying</li>
              <li><strong>Testing &amp; QA Studio</strong>: available — test strategies, pyramid targets, anti-flaky rules, and security release gates</li>
              <li className="text-muted"><strong>Documentation Skill Builder</strong>: planned on roadmap</li>
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
