"use client";
import Link from "next/link";
import { useLoad } from "@/lib/client";
import { Loading, PageHeader, StatusBadge } from "@/components/ui";
import type { ProjectRow } from "@/lib/types";

export default function ValidationIndex() {
  const { data, error, reload } = useLoad<{ skills: ProjectRow[] }>("/api/skills");
  return (
    <>
      <PageHeader title="Validation Center" description="Choose a skill to check." />
      {!data ? <Loading error={error} retry={reload} /> : !data.skills.length ? <div className="card"><p className="mb-3">No skills yet.</p><Link className="btn btn-primary" href="/skills/new">Create First Skill</Link></div> : (
        <ul className="flex flex-col gap-3">
          {data.skills.map((s) => (
            <li key={s.id} className="card flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold">{s.display_name}</span><StatusBadge status={s.status} />
              <Link className="btn btn-secondary" href={`/skills/${s.id}/validate`} aria-label={`Validate ${s.display_name}`}>Validate</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
