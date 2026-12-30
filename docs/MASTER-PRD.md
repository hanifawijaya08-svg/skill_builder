# Master PRD: Frontend Skill Builder

**Status:** Draft terkonsolidasi | **Baseline:** v1.0–v1.2 | **Master revision:** v1.3-draft-6 | **Tahap perencanaan:** M1 Core Skill Builder

## Visi dan keputusan
Membangun Advanced Visual Frontend Skill Builder (Opsi C), menggunakan pendekatan hybrid guided + visual + AI. Target pertama Google Antigravity; kompatibilitas format target harus diuji. Ekspansi: Testing Skill Builder (tahap 2), Documentation Skill Builder (tahap 3). **Tidak** membangun seluruh Universal AI Skill Builder sekaligus.

## Keputusan M1 (disetujui 28 Desember 2026)
- **Format paket:** `SKILL.md` + `references/design-system.md`, `references/components.md`, `references/accessibility.md`. `agents/ui_metadata.yaml` opsional (tidak ada di struktur skill pada dokumentasi Antigravity).
- **Akses:** satu pengguna tanpa login. Aplikasi tidak boleh dibuka ke publik tanpa perlindungan akses.
- **Builder mode:** dipilih di UI-03 Create New Skill; UI-05 tidak lagi menjadi layar terpisah.
- **Alur:** lima langkah: Create → Details → Design DNA → Rules → Review & Export.
- **Versi skill** (mulai `1.0.0`) terpisah dari versi dokumen PRD.

## Scope
Membuat, mengelola, mengonfigurasi Design DNA, menghasilkan instruksi skill, mengedit, memvalidasi, dan mengekspor paket. Produk tidak wajib menghasilkan keseluruhan source code frontend. Preview desain bukan jaminan implementasi identik oleh agent.

## Milestone
| Milestone | Fokus | Modul |
|---|---|---|
| M1 | Core: project, metadata, Design DNA, generator, editor, validator, ZIP | FSB-01, 02, 11, 12 |
| M2 | Visual: login, layout, components, responsive, live preview, versioning | FSB-03, 04, 05, 07, 10 |
| M3 | Advanced: animation, embed, multi-page, templates, import | FSB-06, 08 |
| M4 | AI: prompt-to-configuration, image reference, refinement | FSB-09 |

## Prinsip arsitektur
- Universal Skill Core modular: registry, metadata, generator, validator, export; versioning dan provider settings ditambahkan bertahap.
- Satu canonical configuration schema untuk editor, preview, dan generator.
- Design DNA reusable, independen dari skill; ekspor memakai snapshot versi.
- Adapter per target agent; tidak mengasumsikan semua agent memiliki format identik.
- AI proposal perlu review dan persetujuan sebelum diterapkan.
- Generated sections dipisahkan dari user-defined instructions.

## Indeks dokumen
1. [Product Foundation](01-product-foundation.md)
2. [Functional Requirements](02-functional-requirements.md)
3. [User Journey](03-user-journey.md)
4. [UI/UX Specification — Application Shell draft](04-ui-ux-specification.md)
5. [Global Design System — draft v1.3](05-design-system.md)
   Skema konfigurasi: [Configuration Schema](10-configuration-schema.md)
6. [Database Schema — draft M1](06-database-schema.md)
7. [AI Generation Architecture — template](07-ai-generation-architecture.md)
8. [Technical Blueprint — draft M1](08-technical-blueprint.md)
9. [Acceptance & Testing — draft M1](09-acceptance-testing.md)
10. [Architecture Decisions](decisions/architecture-decisions.md)
11. [Generator Templates](11-generator-templates.md)

## Baseline requirement
FR-001–FR-132; NFR-001–NFR-010; UX-001–UX-008. ID stabil, detail di dokumen terkait.

## Risiko / terbuka
- Format frontmatter dan lokasi instalasi sudah dicocokkan dengan dokumentasi (lihat [Configuration Schema](10-configuration-schema.md)); **uji jalan otomatis di Antigravity (`agy 1.6.1`) lulus pada 2026-12-29** dan **uji migrasi, RLS, siklus API, serta proteksi akses single-user Supabase Auth (`ADR-013`) pada Supabase live lulus pada 2026-12-30 (49/49 checks)** (lihat [Acceptance & Testing](09-acceptance-testing.md)). Hanya uji slash command `/modern-frontend-designer` manual di UI chat yang tersisa sebagai opsi.
- Multi-user, tenancy, AI provider, keamanan preview M2+, dan kebijakan retensi belum dirinci.
- Spesifikasi layar UI-12–UI-25 dan AI Architecture v1.5 masih template (M2–M4).


## UI screen specification progress

- **UI-01 Dashboard:** draft selesai, menunggu review; detail di [UI-01 Dashboard](ui-screens/UI-01-dashboard.md).
- **UI-02 My Skills:** draft selesai, menunggu review; detail di [UI-02 My Skills](ui-screens/UI-02-my-skills.md).
- **UI-03 Create New Skill:** draft selesai, menunggu review; detail di [UI-03 Create New Skill](ui-screens/UI-03-create-new-skill.md).
- **UI-04 Skill Metadata, UI-06 sampai UI-11:** draft selesai, menunggu review.
- **UI-05 Builder Mode Selection:** digabung ke UI-03.
- **UI-12–UI-17 (M2):** seluruh layar M2 selesai diimplementasikan (**UI-12 Visual Builder Workspace**, **UI-13 Auth UI Designer**, **UI-14 Layout Designer**, **UI-15 Component Designer**, **UI-16 Responsive Preview**, dan **UI-17 Version History**).
- **UI-18–UI-21 (M3):** seluruh layar M3 selesai diimplementasikan (**UI-18 Animation Designer**, **UI-19 Embedded Content Designer**, **UI-20 Template Library**, dan **UI-21 Import Skill**).
- **UI-22–UI-25 (M4):** seluruh layar M4 selesai diimplementasikan (**UI-22 AI Skill Generator**, **UI-23 AI Change Review**, **UI-24 AI Refinement Chat**, dan **UI-25 AI Provider Settings**).
- **Google Stitch UI-01:** [Prompt Dashboard](ui-screens/UI-01-google-stitch-prompt.md).

## Project Development Status

**Tanggal baseline:** 28 Desember 2026 (diperbarui 30 Desember 2026). Release gate M1 telah tercapai: implementasi diekstrak ke repositori Git, diverifikasi otomatis, lulus runtime smoke test Antigravity (`agy 1.6.1`), lulus uji migrasi, RLS, siklus penuh API, serta proteksi akses single-user Supabase Auth (`ADR-013`) di **Supabase live** (`49/49 checks`), dan siap deploy ke Vercel.

| Area | Status dokumentasi | Status implementasi | Next action |
|---|---|---|---|
| Product Foundation v1.0 | Draft terkonsolidasi | In Review | Review keputusan |
| Functional Requirements v1.1 | Draft terkonsolidasi | In Review | Petakan FR ke test case |
| User Journey v1.2 | Draft terkonsolidasi | In Review | Review alur M1 |
| UI/UX v1.3 — Application Shell | Draft awal | In Review | Review UI-01–UI-11 (M1) |
| Global Design System v1.3 | Draft awal | In Review | Review tokens, kontras, dan shell |
| Database v1.4 | Draft M1 | Done | Siap deploy Vercel (ADR-013 lulus uji live); lanjut M2 |
| AI Architecture v1.5 | Disetujui (M4) | Done | Opsional: tambahkan env key Gemini/OpenAI/OpenRouter di Vercel |
| Technical Blueprint v1.6 | Draft M1 | Done | Push ke GitHub & deploy Vercel (ADR-013 terverifikasi) |
| Acceptance & Testing v1.7 | Draft M1 | Done | Opsional: uji `/modern-frontend-designer` di UI chat; lanjut M2 |

**Status yang digunakan:** Not Started, In Progress, Blocked, In Review, Done, Not Verified. Ubah ke **Done** hanya dengan bukti implementasi dan pengujian; catat tanggal, pemilik, dan tautan commit/hasil tes saat tersedia.

## Milestone Progress Tracker

| Milestone | Scope | Status | Progress terverifikasi | Exit criteria |
|---|---|---|---|---|
| M1 | Project, Design DNA, instruction generator/editor, validator, ZIP | Done | Typecheck, lint, Vitest + PGlite, build, sample ZIP SHA-256, Playwright E2E (21/21, termasuk dialog diff regenerasi), runtime smoke test Antigravity (`agy 1.6.1`), dan uji Supabase live termasuk proteksi akses single-user Supabase Auth / ADR-013 (`npm run test:supabase-live`, 49/49 checks) lulus | Terpenuhi (uji otomatis, Antigravity runtime, Supabase live, dan proteksi akses ADR-013 lulus; `/modern-frontend-designer` UI chat bersifat opsional) |
| M2 | Visual editor, layout, components, responsive, auth UI, preview, versions, duplicate/archive | Done | M2a + M2b + M2c selesai: ADR-014–017, canonical schema M2, migrasi `0002_m2_snapshots.sql` (live), Live Preview Engine, panel interaktif `Layout`/`Components`/`Responsive`/`Auth UI`, Version History & Restore (`Pre-restore`), Duplicate/Archive/Restore, Export Tokens & File; `vitest` 33 passed, `test:e2e` 26/26, `test:supabase-live` 62/62 lulus | Terpenuhi (uji otomatis, E2E 320–1440px, dan Supabase live termasuk `skill_snapshots` RLS lulus) |
| M3 | Motion, embeds, templates, import | Done | M3a + M3b selesai: ADR-018–020, canonical schema M3 (`motion`/`embeds`), simulasi Live Preview, validasi keamanan (`MOT-001`, `EMB-001`, strict HTTPS, sandbox no escape), Template Library `/templates` (4 built-in), Safe Import `/skills/import` (`SKILL.md`/`.zip` ≤2 MB); `vitest` 43 passed, `test:e2e` 28/28, `test:supabase-live` 69/69 lulus | Terpenuhi (sandbox/allowlist, template, import aman, E2E 320–1440px, dan Supabase live lulus) |
| M4 | AI generation, image reference, diff review, refinement | Done | M4a + M4b selesai: ADR-021–023, migrasi `0003_m4_ai.sql` (live), multi-provider adapter + heuristic WCAG AA engine, validasi magic bytes gambar, rate limit, `/settings/ai`, `/skills/[id]/ai` (`UI-22`–`UI-25`), mode `AI-Assisted` di `UI-03`; `vitest` 52 passed, `test:e2e` 31/31, `test:supabase-live` 81/81 (10 tabel) lulus | Terpenuhi (proposal tervalidasi, diff + preview + persetujuan pengguna, RLS 10 tabel Supabase live lulus) |

**Aturan progres:** persentase dihitung dari requirement yang sudah *implemented + tested + accepted* dibagi total requirement yang masuk scope milestone. Jangan menampilkan 0% sebagai bukti belum ada kode ketika repository belum diperiksa. Scope requirement lintas milestone perlu dipetakan secara eksplisit sebelum perhitungan.

### Log pembaruan milestone (template)

| Date | Milestone | Requirement IDs | Change | Evidence | Owner | Status |
|---|---|---|---|---|---|---|
| 2026-12-29 | M1 | FR-001–005, FR-009, FR-011–019, FR-100–122, FR-123, FR-126–127, FR-130 | Repo Git diinisialisasi; quick fixes M1 (dialog diff regenerasi, runner E2E lintas platform + exit code, config root Next.js, ESLint) | `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, SHA-256 sample ZIP identik | Tim / User | In Review |
| 2026-12-29 | M1 | FR-100–102, FR-107, FR-121 | Runtime smoke test paket `modern-frontend-designer` v1.0.0 di Google Antigravity (`agy 1.6.1`) | Auto-discovery, trigger deskripsi, 3 file referensi, dan *Custom instructions* (`Using modern-frontend-designer.`) lulus via subagent `c89aea2d-d0bd-4e30-8a14-e395736355d6` | Tim / User | In Review |
| 2026-12-30 | M1 | FR-001–005, FR-011–019, FR-100–122, FR-126, FR-130, NFR | Verifikasi migrasi `0001_init.sql`, isolasi RLS `anon`, dan siklus API penuh pada Supabase live (`tests/supabase-live.mjs`) | `npm run test:supabase-live` lulus 35/35 checks; `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` lulus | Tim / User | Done |
| 2026-12-30 | M1 | ADR-013, NFR | Proteksi akses single-user Supabase Auth untuk deploy Vercel (`proxy.ts`, guard ganda `lib/http.ts`, `/login`, `/api/auth/*`, `components/shell.tsx`, `tests/auth.test.ts`, pembaruan `tests/supabase-live.mjs`) | `npm run typecheck`, `npm run lint`, `npm test` (22 passed, 1 skipped), `npm run build`, `npm run test:e2e` (21/21), `npm run test:supabase-live` (49/49 checks) lulus | Tim / User | Done |
| 2026-12-31 | M2 | FR-006–008, FR-020, FR-023–032, FR-035–043, FR-045–054, FR-065–073, FR-091–096, FR-120, FR-130, ADR-014–017 | Milestone M2 lengkap (M2a–M2c): spesifikasi UI-12–17, canonical schema M2, migrasi `0002_m2_snapshots.sql`, Visual Workspace & Live Preview, panel interaktif Layout/Components/Responsive/Auth UI, autosave `PATCH`, Version History & Restore (`pre-restore`), Duplicate/Archive/Restore, Export Tokens & File | `npm run typecheck`, `npm run lint`, `npm test` (33 passed, 1 skipped), `npm run build`, `npm run test:e2e` (26/26), `npm run test:supabase-live` (62/62 checks) lulus | Tim / User | Done |
| 2026-12-31 | M3 | FR-010, FR-056–064, FR-074–081, FR-097, FR-129, ADR-018–020 | Milestone M3 lengkap (M3a–M3b): spesifikasi UI-18–21, canonical schema M3 (`motion`/`embeds`), validasi keamanan `MOT-001` & `EMB-001`, Motion & Embeds panels + simulasi Live Preview, Template Library (`/templates`, 4 built-in), Safe Import (`/skills/import`, `SKILL.md`/`.zip` ≤2 MB) | `npm run typecheck`, `npm run lint`, `npm test` (43 passed, 1 skipped), `npm run build`, `npm run test:e2e` (28/28), `npm run test:supabase-live` (69/69 checks) lulus | Tim / User | Done |
| 2026-12-31 | M4 | FR-021–022, FR-082–090, FR-099, FR-131, ADR-021–023 | Milestone M4 lengkap (M4a–M4b): arsitektur AI v1.5, spesifikasi UI-22–25, migrasi `0003_m4_ai.sql`, adapter multi-provider server-only + heuristic WCAG AA, image validator, rate limit, `/settings/ai`, `/skills/[id]/ai` (Generator, Diff Review + Live Preview, Refinement Chat), mode `AI-Assisted` di `UI-03` | `npm run typecheck`, `npm run lint`, `npm test` (52 passed, 1 skipped), `npm run build`, `npm run test:e2e` (31/31), `npm run test:supabase-live` (81/81 checks across 10 tables) lulus | Tim / User | Done |

## Requirement Traceability Index

**Sumber requirement:** [Functional Requirements](02-functional-requirements.md). **Sumber journey dan UI:** [User Journey](03-user-journey.md). Ini adalah indeks tingkat modul, bukan pemetaan final seluruh 132 requirement.

| Requirement range | Module | Milestone utama | UI utama | Test mapping | Status |
|---|---|---|---|---|---|
| FR-001–010 | FSB-01 Project Manager | M1 | UI-02–04 | TC-001–010 (planned) | Unmapped detail |
| FR-011–022 | FSB-02 Design DNA | M1 | UI-06–07 | TC-011–022 (planned) | Unmapped detail |
| FR-023–034 | FSB-03 Authentication UI | M2 | UI-13 | TC-023–034 (planned) | Unmapped detail |
| FR-035–044 | FSB-04 Layout | M2 | UI-14 | TC-035–044 (planned) | Unmapped detail |
| FR-045–055 | FSB-05 Components | M2 | UI-15 | TC-045–055 (planned) | Unmapped detail |
| FR-056–064 | FSB-06 Motion | M3 | UI-18 | TC-056–064 (planned) | Unmapped detail |
| FR-065–073 | FSB-07 Responsive | M2 | UI-16 | TC-065–073 (planned) | Unmapped detail |
| FR-074–081 | FSB-08 Embedded Content | M3 | UI-19 | TC-074–081 (planned) | Unmapped detail |
| FR-082–090 | FSB-09 AI Generator | M4 | UI-22–24 | TC-082–090 (planned) | Unmapped detail |
| FR-091–099 | FSB-10 Preview | M2 | UI-12,16 | TC-091–099 (planned) | Unmapped detail |
| FR-100–110 | FSB-11 Instructions | M1 | UI-09 | TC-100–110 (planned) | Unmapped detail |
| FR-111–122 | FSB-12 Validation/Export | M1 | UI-10–11 | TC-111–122 (planned) | Unmapped detail |
| FR-123–132 | Cross-module | M1–M4 | Multiple | TC-123–132 (planned) | Scope mapping pending |
| NFR-001–010 | Quality constraints | Cross-milestone | Multiple | NFR test IDs TBD | Not Verified |
| UX-001–008 | UX acceptance | Cross-milestone | Multiple | UX test IDs TBD | Not Verified |

**Traceability record template:** `Requirement ID | Milestone | UI ID | API/Component | Test Case | Implementation Status | Test Result | Evidence Link | Owner | Updated At`.

**Gate sebelum menandai selesai:** (1) requirement diimplementasikan, (2) test case dieksekusi dan lulus, (3) acceptance diverifikasi, (4) bukti dicatat. ID `TC-*` di tabel adalah placeholder perencanaan, belum test case yang dibuat.
