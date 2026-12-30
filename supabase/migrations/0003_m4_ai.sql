-- M4: AI Provider Settings (non-secret) & AI Proposals (UI-22..UI-25, FR-082..090, FR-131, ADR-022)
create table if not exists ai_provider_settings (
  id text primary key default 'default' check (id = 'default'),
  active_provider text not null default 'builtin' check (active_provider in ('builtin', 'gemini', 'openai', 'openrouter')),
  model text not null default 'heuristic-v1',
  default_variants integer not null default 2 check (default_variants between 1 and 3),
  max_requests_per_hour integer not null default 30 check (max_requests_per_hour between 1 and 500),
  updated_at timestamptz not null default now()
);

create table if not exists ai_proposals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references skill_projects(id) on delete cascade,
  mode text not null check (mode in ('generate', 'refine', 'image')),
  provider text not null check (provider in ('builtin', 'gemini', 'openai', 'openrouter')),
  model text not null,
  prompt text not null check (char_length(prompt) between 1 and 2000),
  image_meta jsonb null,
  variants jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  applied_variant_index integer null,
  created_at timestamptz not null default now()
);

create index if not exists ai_proposals_project_idx on ai_proposals (project_id, created_at desc);

alter table ai_provider_settings enable row level security;
alter table ai_proposals enable row level security;

drop trigger if exists ai_provider_settings_updated on ai_provider_settings;
create trigger ai_provider_settings_updated before update on ai_provider_settings for each row execute function set_updated_at();

grant select, insert, update, delete on ai_provider_settings, ai_proposals to service_role;
