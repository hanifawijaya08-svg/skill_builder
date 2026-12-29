create extension if not exists pgcrypto;

create table if not exists skill_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid null,                       -- disiapkan untuk login nanti
  display_name text not null check (char_length(display_name) between 1 and 80),
  slug text not null check (char_length(slug) <= 64 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null check (char_length(description) between 1 and 1024),
  category text not null,
  tags text[] not null default '{}' check (cardinality(tags) <= 8),
  version text not null default '1.0.0',
  target_agent text not null default 'antigravity',
  status text not null default 'draft' check (status in ('draft','validated','exported','archived')),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists skill_projects_slug_uq on skill_projects (slug);
create index if not exists skill_projects_updated_idx on skill_projects (updated_at desc, id);

create table if not exists skill_configs (
  project_id uuid primary key references skill_projects(id) on delete cascade,
  schema_version text not null default '1',
  config jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists design_dna (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid null,
  name text not null check (char_length(name) between 1 and 80),
  is_builtin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists design_dna_versions (
  dna_id uuid not null references design_dna(id) on delete cascade,
  version integer not null check (version >= 1),
  tokens jsonb not null,
  created_at timestamptz not null default now(),
  primary key (dna_id, version)
);

create table if not exists instruction_files (
  project_id uuid not null references skill_projects(id) on delete cascade,
  path text not null check (path !~ '(^/|\.\.|\\)'),
  generated_content text not null default '',
  content text not null default '',
  updated_at timestamptz not null default now(),
  primary key (project_id, path)
);

create table if not exists validation_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references skill_projects(id) on delete cascade,
  revision integer not null,
  errors integer not null,
  warnings integer not null,
  findings jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists export_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references skill_projects(id) on delete cascade,
  report_id uuid not null references validation_reports(id),
  revision integer not null,
  version text not null,
  files jsonb not null,                     -- [{path, content, sha256, bytes}]
  zip_sha256 text not null,
  zip_bytes integer not null check (zip_bytes <= 26214400),
  created_at timestamptz not null default now()
);

alter table skill_projects      enable row level security;
alter table skill_configs       enable row level security;
alter table design_dna          enable row level security;
alter table design_dna_versions enable row level security;
alter table instruction_files   enable row level security;
alter table validation_reports  enable row level security;
alter table export_snapshots    enable row level security;

-- updated_at otomatis
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists skill_projects_updated on skill_projects;
create trigger skill_projects_updated before update on skill_projects for each row execute function set_updated_at();
drop trigger if exists skill_configs_updated on skill_configs;
create trigger skill_configs_updated before update on skill_configs for each row execute function set_updated_at();
drop trigger if exists instruction_files_updated on instruction_files;
create trigger instruction_files_updated before update on instruction_files for each row execute function set_updated_at();

-- hanya server (service_role) yang boleh mengakses lewat Data API
grant select, insert, update, delete on
  skill_projects, skill_configs, design_dna, design_dna_versions,
  instruction_files, validation_reports, export_snapshots
to service_role;
