-- M2a: Version History & Restore (UI-17, FR-008, FR-130, ADR-016)
create table if not exists skill_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references skill_projects(id) on delete cascade,
  revision integer not null check (revision >= 1),
  version text not null,
  label text not null check (char_length(label) between 1 and 120),
  source text not null check (source in ('manual', 'export', 'pre-restore')),
  config jsonb not null,
  files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists skill_snapshots_project_idx on skill_snapshots (project_id, created_at desc);

alter table skill_snapshots enable row level security;

grant select, insert, update, delete on skill_snapshots to service_role;
