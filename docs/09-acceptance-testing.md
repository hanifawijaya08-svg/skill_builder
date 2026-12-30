# 09 — Acceptance & Testing v1.7 (M1)

**Status:** Done (M1 2026-12-30; M2, M3 & **M4 release gate tercapai 2026-12-31**).

## Hasil eksekusi terbaru (2026-12-29 – 2026-12-31)
- **Typecheck (`npm run typecheck`):** Lulus (`tsc --noEmit`, 0 error).
- **Lint (`npm run lint`):** Lulus (`0` error, 13 warning bawaan, tanpa warning baru).
- **Unit & Integrasi (`npm test`):** Lulus (`56` passed, `1` skipped — Vitest: generator, validator 18–20 aturan termasuk `MOT-001` & `EMB-001`, lifecycle service, YAML escaping, mock adapter Supabase, proteksi akses single-user Supabase Auth / ADR-013 di `tests/auth.test.ts`, migrasi `0001_init.sql` + `0002_m2_snapshots.sql` + `0003_m4_ai.sql` + `0004_m4_ai_keys.sql` pada PostgreSQL via PGlite termasuk uji RLS role `anon`, `tests/m2a.test.ts`–`m2c.test.ts`, `tests/m3a.test.ts`–`m3b.test.ts`, `tests/m4a.test.ts`–`m4b.test.ts`, serta `tests/ai-settings.test.ts` untuk enkripsi AES-256-GCM key vault, masking, zero-leak, Groq/custom model, dan uji koneksi / `ADR-024`).
- **Build (`npm run build`):** Lulus (Next.js 16.5.3 Turbopack, tanpa warning root `package-lock.json`).
- **Reproducibility sample ZIP:** `tests/sample.test.ts` menghasilkan SHA-256 identik dengan arsip `Contoh_Skill_modern-frontend-designer.zip`.
- **E2E Browser (`npm run test:e2e`):** Lulus **32/32 checks** lewat runner lintas platform `tests/e2e/run.mjs` (mencakup seluruh alur M1–M4: wizard 5 langkah, dialog diff regenerasi, Visual Workspace & Live Preview M2–M3, Version History + `Pre-restore`, ekspor Tokens JSON & file individual, Duplicate/Archive/Restore, Template Library `/templates`, Safe Import `/skills/import`, AI Settings `/settings/ai` termasuk encrypted API key vault save/mask/delete, input rate-limit yang dapat dikosongkan, kartu provider interaktif, `Test Connection`, sinkronisasi `default_variants` ke `/skills/[id]/ai`, AI Generator `/skills/[id]/ai`, AI Change Review / Diff + Live Preview + `Approve & Apply` dengan `Pre-restore backup`, AI Refinement Chat + `Reject Proposal`, keamanan XSS/CSRF/traversal, responsif 320–1440px tanpa overflow, aksesibilitas keyboard/focus trap).
- **Runtime Smoke Test Antigravity (`agy 1.6.1`):** Lulus (auto-discovery `.agents/skills/modern-frontend-designer/`, trigger otomatis berdasarkan deskripsi, pembacaan 3 file referensi, dan output baris *Custom instructions* persis `Using modern-frontend-designer.`).
- **Supabase Live (`npm run test:supabase-live`, 2026-12-31):** Lulus **89/89 checks** — seluruh **11 tabel** (`skill_projects`, `skill_configs`, `design_dna`, `design_dna_versions`, `instruction_files`, `validation_reports`, `export_snapshots`, `skill_snapshots`, `ai_provider_settings`, `ai_proposals`, `ai_provider_keys`) terjangkau via `service_role`, Auth fail-closed/allowlist/logout, siklus penuh API M1–M4 (termasuk `GET`/`PATCH /api/ai/settings` dengan 5 provider termasuk `groq`, `POST /api/ai/test`, `POST`/`DELETE /api/ai/keys` dengan verifikasi ciphertext `v1:` di DB dan zero plaintext leak, `POST`/`GET /api/skills/:id/ai/proposals`, `apply` dengan backup `pre-restore`, `refine` + `reject`), isolasi RLS `anon` (`0` baris terlihat di kesebelas tabel termasuk saat `ai_provider_keys` terisi + 6 `INSERT` ditolak kode `42501`), serta cleanup penuh (`0` baris uji, `ai_provider_keys` kosong, dan user Auth ephemeral terhapus).

**Tindak lanjut opsional (bukan release blocker M1):**
1. *(Opsional)* Uji pintasan slash `/modern-frontend-designer` yang diketik pengguna langsung di UI chat Antigravity.

## M1 acceptance scenarios
| TC | Requirement | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| TC-001 | FR-001 | Buka UI-03 lalu batal; kemudian konfirmasi UI-04 | Tidak ada proyek saat batal; tepat satu proyek setelah konfirmasi |
| TC-002 | FR-002, FR-003, FR-004 | Isi nama, deskripsi, kategori, target | Tersimpan; deskripsi kosong atau >1.024 ditolak |
| TC-003 | FR-005, FR-123, UX-007 | Edit, tutup tab, buka lagi | Konfigurasi sama |
| TC-004 | FR-006, FR-007 | Cari aksi duplikat/arsip di M1 | Tidak tampil |
| TC-005 | FR-009 | Cari dan filter di My Skills | Hasil dan URL sesuai |
| TC-011 | FR-011, FR-018 | Buat DNA bernama, simpan | Muncul di library |
| TC-012 | FR-012, FR-019 | Terapkan preset | Token disalin ke proyek; preset tidak berubah |
| TC-013 | FR-013–017 | Ubah warna, font, spacing, radius, shadow | Preview dan `design-system.md` memuat nilai baru |
| TC-100 | FR-100, FR-101, FR-102 | Generate | Empat file M1; frontmatter sesuai skema |
| TC-107 | FR-107, FR-110 | Tambah custom instruction lalu regenerate | Teks pengguna utuh |
| TC-111 | FR-111–113 | Kosongkan `description`, validasi | Error VAL-003; export terblokir |
| TC-115 | FR-115 | Rusakkan tautan referensi | Error REF-001 menunjuk file dan baris |
| TC-116 | FR-116 | Kontras teks 2:1 | Warning DNA-002; export tetap boleh |
| TC-117 | FR-117, FR-118, FR-122 | Jalankan validasi dua kali | Laporan per revisi tersimpan |
| TC-119 | FR-119, FR-130 | Export proyek valid | ZIP berisi file yang sama dengan snapshot; hash cocok |
| TC-120 | ADR-012 | Coba export tanpa memperbaiki error (UI dan API) | Ditolak (409) |
| TC-121 | FR-121 | Lihat hasil kompatibilitas | Hanya klaim pemeriksaan format; runtime "belum diuji" |
| TC-126 | FR-126 | Kirim konfigurasi di luar skema ke API | 400 dengan path field |
| TC-127 | FR-127 | Buka proyek | Pengaturan proyek termuat |

## Unit/integration/E2E tests
Unit: schema, generator (snapshot test), tiap aturan validator, ZIP. Integrasi: API + database. E2E: UI-03 sampai UI-11.

## Accessibility and responsive tests
Lebar 320, 375, 768, 1024, 1280, 1440px; keyboard saja; skip link; focus trap drawer dan dialog; zoom 200%.

## Security checks
Anon key ditolak; path traversal ditolak; Markdown berisi `<script>` tidak dieksekusi; tidak ada key di bundle client. Proteksi akses single-user Supabase Auth (`ADR-013`) terverifikasi: fail-closed di Vercel/production, cookie `HttpOnly` / `SameSite=Lax` / `Secure`, allowlist email tunggal `ALLOWED_ADMIN_EMAIL`, dan pengecekan `Origin` same-origin pada mutasi API.

## Performance conditions
NFR-001 (dashboard ≤3 detik) dan NFR-002 (preview ≤300 ms) diukur pada data 200 proyek.

## Agent compatibility smoke tests
Ekstrak ZIP ke `.agents/skills/<name>/`, pastikan skill terdaftar, panggil `/<name>`, dan beri tugas yang cocok dengan deskripsi. Catat versi Antigravity dan hasilnya.

### Hasil smoke test (2026-12-29)
- **Target:** Google Antigravity (`agy` CLI v1.6.1)
- **Skill:** `modern-frontend-designer` v1.0.0 (`.agents/skills/modern-frontend-designer/`)
- **Auto-discovery & registrasi:** **PASS** — Terdaftar otomatis di daftar `<skills>` Antigravity dengan `name` dan `description` YAML sesuai.
- **Trigger otomatis, referensi & Custom instructions:** **PASS** — Subagent baru (`c89aea2d-d0bd-4e30-8a14-e395736355d6`) yang diberi tugas review komponen `components/regenerate-dialog.tsx` tanpa menyebut nama skill berhasil:
  1. Memuat `modern-frontend-designer` secara mandiri.
  2. Membaca dan menerapkan `references/design-system.md`, `references/components.md`, dan `references/accessibility.md`.
  3. Memulai jawaban persis dengan baris *Custom instructions*: `Using modern-frontend-designer.`
  4. Menghasilkan temuan teknis spesifik sesuai token (*Modern Enterprise Studio*: `15.63:1`, `5.96:1`, `6.70:1`, `--radius-lg`, `Red Hat Mono`, skala 4px) serta rekomendasi perbaikan modal & WCAG 2.2 AA.
- **Belum diuji (opsional):** Pemanggilan eksplisit lewat slash command `/modern-frontend-designer` yang diketik pengguna di UI chat.

## Release gate
Semua TC P0 lulus dengan bukti; smoke test dicatat; tidak ada temuan keamanan terbuka.
