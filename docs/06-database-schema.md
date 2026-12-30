# 06 — Database & Data Schema v1.4 (M1)

**Status:** Terverifikasi pada PostgreSQL (PGlite) dan **Supabase live (2026-12-30)** — migrasi `supabase/migrations/0001_init.sql` berjalan idempoten, 7 tabel dengan RLS aktif, `anon` ditolak membaca/menulis (`rows=0` dan error `42501`), serta siklus penuh via `service_role` lulus (`npm run test:supabase-live`, 35/35 checks).

## Scope dan keputusan
Supabase PostgreSQL. M1 satu pengguna tanpa login (ADR-010). Browser tidak mengakses database langsung: hanya server Next.js, memakai service role key yang tidak pernah dikirim ke client. RLS diaktifkan di semua tabel **tanpa policy**, sehingga anon dan authenticated tidak mendapat akses apa pun.

**Syarat deploy:** tanpa login, siapa pun yang dapat membuka aplikasi dapat membaca dan mengubah data. Jalankan lokal atau pasang perlindungan akses di depan deployment.

## Entities
`skill_projects` 1—1 `skill_configs`, 1—n `instruction_files`, 1—n `validation_reports`, 1—n `export_snapshots`; `design_dna` 1—n `design_dna_versions`.

## Migration 0001
```sql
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
```

## Aturan data
- Proyek dibuat saat UI-04 dikonfirmasi, bukan di UI-03.
- Setiap perubahan isi menaikkan `revision` dan mengembalikan `status` ke `draft`. Simpan memakai `where revision = :expected` untuk mendeteksi konflik antar-tab.
- Export hanya bila laporan terbaru untuk `revision` saat ini memiliki `errors = 0`.
- Snapshot tidak pernah diubah. Menghapus proyek ikut menghapus snapshot; retensi dan arsip diputuskan di M2.
- Preset bawaan (`is_builtin`) tidak dapat diubah; "Duplicate & Customize" membuat DNA baru.

## Acceptance criteria
Migrasi berjalan dua kali tanpa error; akses dengan anon key ditolak; export revisi lama atau yang memiliki error ditolak server.

## Open questions
- Retensi snapshot dan penghapusan proyek (M2).

## Migration 0002 (M2a — `supabase/migrations/0002_m2_snapshots.sql`)
Menambahkan tabel `skill_snapshots` untuk Version History & Restore (UI-17, FR-008, FR-130, ADR-016):
- Kolom: `id`, `project_id` (`on delete cascade`), `revision`, `version`, `label` (`1–120` char), `source` (`'manual' | 'export' | 'pre-restore'`), `config` (`jsonb`), `files` (`jsonb`), `created_at`.
- Index: `skill_snapshots_project_idx (project_id, created_at desc)`.
- RLS diaktifkan **tanpa policy**, akses hanya untuk `service_role`.
- Dijalankan dan terverifikasi idempoten + isolasi RLS `anon` pada PostgreSQL via PGlite (`tests/migration.test.ts`). Perlu dijalankan di SQL Editor Supabase live sebelum deploy M2a ke Vercel.

## Migration 0003 (M4a — `supabase/migrations/0003_m4_ai.sql`)
Menambahkan tabel `ai_provider_settings` (preferensi non-secret) dan `ai_proposals` (riwayat generasi & status approval `pending | approved | rejected`, FK `project_id on delete cascade`) (UI-22–25, FR-089–090, FR-131, ADR-022):
- RLS diaktifkan **tanpa policy**, akses hanya untuk `service_role`.
- API key **tidak** pernah disimpan di tabel ini (hanya di environment server).
- Terverifikasi idempoten + isolasi RLS `anon` di PGlite (`tests/migration.test.ts`). Jalankan di SQL Editor Supabase live sebelum deploy M4 ke Vercel.

## Migration 0004 (M4 AI Settings Upgrade — `supabase/migrations/0004_m4_ai_keys.sql`)
Memperluas `check constraint` provider untuk menyertakan `'groq'` dan menambah tabel `ai_provider_keys` (`provider`, `encrypted_key`, `key_hint`, `updated_at`) untuk penyimpanan API key terenkripsi AES-256-GCM dari UI **AI Settings** (ADR-024):
- RLS diaktifkan **tanpa policy**, akses hanya untuk `service_role`.
- Jalankan di SQL Editor Supabase live sebelum mengaktifkan penyimpanan key UI di Vercel.
