"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Alert, Badge, Field, formatDate, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { api, useLoad } from "@/lib/client";
import { categoryLabel } from "@/lib/constants";
import type { ProjectDetail, ProjectRow } from "@/lib/types";

const PAGE_SIZE = 20;
const STATUSES = ["all", "draft", "validated", "exported", "archived"];

function MySkills() {
  const params = useSearchParams();
  const { data, error, reload } = useLoad<{ skills: ProjectRow[] }>("/api/skills");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [query, setQuery] = useState(q);
  const [status, setStatus] = useState(STATUSES.includes(params.get("status") ?? "") ? params.get("status")! : "all");
  const [sort, setSort] = useState(params.get("sort") === "name_asc" ? "name_asc" : "updated_desc");
  const [page, setPage] = useState(Math.max(1, Number(params.get("page")) || 1));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>();

  useEffect(() => {
    const t = setTimeout(() => setQuery(q), 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (status !== "all") next.set("status", status);
    if (sort !== "updated_desc") next.set("sort", sort);
    if (page > 1) next.set("page", String(page));
    window.history.replaceState(null, "", next.size ? `/skills?${next}` : "/skills");
  }, [query, status, sort, page]);

  const needle = query.trim().toLowerCase();
  const matches = (data?.skills ?? [])
    .filter((s) => (status === "all" ? s.status !== "archived" : s.status === status) && `${s.display_name} ${s.description} ${s.tags.join(" ")}`.toLowerCase().includes(needle))
    .sort((a, b) => (sort === "name_asc" ? a.display_name.localeCompare(b.display_name) || a.id.localeCompare(b.id) : 0));
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const category = (value: string) => categoryLabel(value);
  const clear = () => { setQ(""); setQuery(""); setStatus("all"); setSort("updated_desc"); setPage(1); };

  async function duplicate(s: ProjectRow) {
    setBusyId(s.id);
    setActionError(undefined);
    try {
      await api<ProjectDetail>(`/api/skills/${s.id}/duplicate`, "POST", {});
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleArchive(s: ProjectRow) {
    const archiving = s.status !== "archived";
    if (archiving && !confirm(`Archive "${s.display_name}"? It will be hidden from active views until restored.`)) return;
    setBusyId(s.id);
    setActionError(undefined);
    try {
      await api<ProjectDetail>(`/api/skills/${s.id}/archive`, "POST", { archived: archiving, expectedRevision: s.revision });
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader title="My Skills" description="Manage and continue your skill projects.">
        <Link className="btn btn-secondary" href="/skills/import">Import Skill</Link>
        <Link className="btn btn-primary" href="/skills/new">Create New Skill</Link>
      </PageHeader>
      {actionError && <Alert>{actionError}</Alert>}
      {!data ? <Loading error={error} retry={reload} /> : !data.skills.length ? (
        <div className="card"><p className="mb-3 font-semibold">No skills yet</p><Link className="btn btn-primary" href="/skills/new">Create First Skill</Link></div>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <Field label="Search by name, description or tag">{(p) => <input {...p} type="search" className="input" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />}</Field>
            <Field label="Status">{(p) => <select {...p} className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>{STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>}</Field>
            <Field label="Sort">{(p) => <select {...p} className="input" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}><option value="updated_desc">Last updated</option><option value="name_asc">Name A–Z</option></select>}</Field>
          </div>
          <div className="mb-3 flex items-center justify-between gap-3 text-sm">
            <p role="status">{matches.length} {matches.length === 1 ? "skill" : "skills"}</p>
            {(q || status !== "all") && <button type="button" className="btn btn-secondary" onClick={clear}>Clear filters</button>}
          </div>
          {!shown.length ? <div className="card font-semibold">No matching skills</div> : (
            <>
              <div className="card hidden overflow-x-auto p-0 md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-subtle text-muted"><tr>{["Skill name", "Category", "Revision & Export", "Status", "Last updated", "Actions"].map((h) => <th key={h} scope="col" className="px-4 py-3">{h}</th>)}</tr></thead>
                  <tbody>
                    {shown.map((s) => (
                      <tr key={s.id} className="border-t border-line align-top">
                        <td className="max-w-xs px-4 py-3"><Link href={`/skills/${s.id}`} className="font-semibold text-primary hover:underline">{s.display_name}</Link><p className="truncate text-muted" title={s.description}>{s.description}</p></td>
                        <td className="px-4 py-3">{category(s.category)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <span className="font-mono text-xs text-muted">rev {s.revision}</span>
                            {s.export_outdated ? (
                              <Badge tone="warning">Export outdated</Badge>
                            ) : s.last_exported_revision ? (
                              <Badge tone="success">Exported rev {s.last_exported_revision}</Badge>
                            ) : (
                              <span className="text-xs text-muted">Not exported</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                        <td className="px-4 py-3">{formatDate(s.updated_at)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Link className="btn btn-secondary" href={`/skills/${s.id}`} aria-label={`Open ${s.display_name}`}>Open</Link>
                            <button type="button" className="btn btn-secondary" disabled={busyId === s.id} onClick={() => duplicate(s)} aria-label={`Duplicate ${s.display_name}`}>Duplicate</button>
                            <button type="button" className="btn btn-secondary" disabled={busyId === s.id} onClick={() => toggleArchive(s)} aria-label={`${s.status === "archived" ? "Restore" : "Archive"} ${s.display_name}`}>
                              {s.status === "archived" ? "Restore" : "Archive"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="flex flex-col gap-3 md:hidden">
                {shown.map((s) => (
                  <li key={s.id} className="card flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2"><p className="font-semibold">{s.display_name}</p><StatusBadge status={s.status} /></div>
                    <p className="line-clamp-2 text-sm text-muted">{s.description}</p>
                    <p className="text-xs text-muted">{category(s.category)} · rev {s.revision} · {formatDate(s.updated_at)}</p>
                    {s.export_outdated ? (
                      <div><Badge tone="warning">Export outdated</Badge></div>
                    ) : s.last_exported_revision ? (
                      <div><Badge tone="success">Exported rev {s.last_exported_revision}</Badge></div>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Link className="btn btn-secondary" href={`/skills/${s.id}`} aria-label={`Open ${s.display_name}`}>Open</Link>
                      <button type="button" className="btn btn-secondary" disabled={busyId === s.id} onClick={() => duplicate(s)} aria-label={`Duplicate ${s.display_name}`}>Duplicate</button>
                      <button type="button" className="btn btn-secondary" disabled={busyId === s.id} onClick={() => toggleArchive(s)} aria-label={`${s.status === "archived" ? "Restore" : "Archive"} ${s.display_name}`}>
                        {s.status === "archived" ? "Restore" : "Archive"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {pages > 1 && (
            <nav aria-label="Pagination" className="mt-4 flex items-center justify-center gap-3 text-sm">
              <button type="button" className="btn btn-secondary" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
              <span>Page {current} of {pages}</span>
              <button type="button" className="btn btn-secondary" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

export default function Page() {
  return <Suspense><MySkills /></Suspense>;
}
