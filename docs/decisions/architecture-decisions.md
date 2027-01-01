# Architecture Decision Log

| ID | Keputusan | Status |
|---|---|---|
| ADR-001 | Opsi C: Advanced Visual Skill Builder | Dipilih |
| ADR-002 | Frontend dulu, Testing kedua, Documentation ketiga | Dipilih |
| ADR-003 | Modular PRD dengan Master Index | Dipilih |
| ADR-004 | Hybrid Guided/Visual/AI pada satu konfigurasi | Dipilih |
| ADR-005 | Design DNA reusable dan independen dari SKILL | Direkomendasikan dalam draft |
| ADR-006 | Adapter output per target agent | Direkomendasikan dalam draft |
| ADR-007 | Export berdasarkan snapshot tervalidasi | Direkomendasikan dalam draft |
| ADR-008 | Next.js + TypeScript + Supabase | Stack usulan; implementasi belum diputuskan final |
| ADR-009 | Paket M1: `SKILL.md` + `references/{design-system,components,accessibility}.md`; frontmatter `name`, `description`, `metadata.version`; `ui_metadata.yaml` opsional | Disetujui 28 Des 2026 |
| ADR-010 | M1 satu pengguna tanpa login; akses database hanya dari server | Disetujui 28 Des 2026 |
| ADR-011 | UI-05 digabung ke UI-03; alur pembuatan lima langkah | Disetujui 28 Des 2026 |
| ADR-012 | Error validasi hanya selesai dengan memperbaiki isi lalu validasi ulang; tidak ada penandaan manual "resolved" | Disetujui 28 Des 2026 |
| ADR-013 | Deploy M1 ke Vercel (via GitHub) dengan proteksi akses single-user Supabase Auth (server-side only, cookie HttpOnly, allowlist `ALLOWED_ADMIN_EMAIL`, fail-closed di Vercel/production; nonaktif hanya pada mode demo `DATA_BACKEND=local` non-Vercel) | Disetujui 30 Des 2026 |
| ADR-014 | M2 mempertahankan 4 file inti paket M1 (`SKILL.md`, `references/{design-system,components,accessibility}.md`) dan memperkaya `references/components.md` hanya bila field visual M2 diisi; paket M1 tetap identik byte-for-byte | Disetujui 31 Des 2026 |
| ADR-015 | Live Preview Engine (FSB-10) memakai komponen React deterministik + CSS custom properties dari canonical `SkillConfig` (tanpa `eval` / `dangerouslySetInnerHTML`), mendukung viewport Mobile/Tablet/Desktop, Light/Dark, dan state komponen | Disetujui 31 Des 2026 |
| ADR-016 | Version History & Restore (UI-17, FR-008, FR-130) menambah migrasi `supabase/migrations/0002_m2_snapshots.sql` (tabel `skill_snapshots`, RLS aktif tanpa policy, grant `service_role`); setiap restore otomatis membuat checkpoint `pre-restore` | Disetujui 31 Des 2026 |
| ADR-017 | Perluasan backward-compatible `schema/skill-config.schema.json` (dan salinan runtime `lib/skill-config.schema.json`): `schemaVersion` tetap `"1"`, `project.builderMode` menjadi `["guided", "visual"]`, dan menambah objek opsional `layout`, `components`, `responsive`, `authUi` | Disetujui 31 Des 2026 |
| ADR-018 | M3 memperluas canonical schema secara backward-compatible dengan objek opsional `motion` (`FSB-06`) dan `embeds` (`FSB-08`), memperkaya `references/components.md` sambil tetap menjaga 4 file inti paket (tanpa migrasi DB baru) | Disetujui 31 Des 2026 |
| ADR-019 | Security-first Embeds & Import: preview embed memakai simulasi deterministik (tanpa `<iframe>` eksternal), `embeds.allowedOrigins` wajib `https://` strict host tanpa wildcard, `embeds.sandbox` melarang kombinasi `allow-scripts` + `allow-same-origin`; Import `UI-21` (M3b) mendukung `SKILL.md` dan `.zip` (≤2 MB) dengan allowlist path dan mempertahankan `## Custom instructions` | Disetujui 31 Des 2026 |
| ADR-020 | Template Library (`UI-20`, M3b) menyediakan curated built-in skill templates langsung di aplikasi tanpa tabel database baru | Disetujui 31 Des 2026 |
| ADR-021 | Adapter AI multi-penyedia server-only (`lib/ai/providers.ts`): `builtin` (heuristic deterministik tanpa API key), `gemini` (`GEMINI_API_KEY`), `openai` (`OPENAI_API_KEY`), dan `openrouter` (`OPENROUTER_API_KEY`); API key hanya di environment server, tidak pernah masuk DB/git/browser | Disetujui 31 Des 2026 |
| ADR-022 | Migrasi `supabase/migrations/0003_m4_ai.sql` menambah tabel `ai_provider_settings` (non-secret) dan `ai_proposals` (riwayat generasi + status persetujuan), RLS aktif tanpa policy, grant `service_role`; menerapkan proposal wajib validasi schema + backup `pre-restore` otomatis tanpa menimpa `## Custom instructions` | Disetujui 31 Des 2026 |
| ADR-023 | Referensi gambar AI (`FR-022`, `FR-086`) bersifat sementara (ephemeral): PNG/JPEG/WebP ≤ 2 MB dikirim via base64 JSON, divalidasi magic bytes & ukuran di server, tidak disimpan permanen ke disk/DB | Disetujui 31 Des 2026 |
| ADR-024 | Upgrade AI Settings (`UI-25`): menambah provider `groq`, Custom Model ID, tombol `Test Connection`, header `x-goog-api-key` untuk Gemini, serta migrasi `0004_m4_ai_keys.sql` (`ai_provider_keys`, RLS tanpa policy) yang menyimpan API key opsional dari UI dalam bentuk terenkripsi AES-256-GCM (derived via HKDF dari `AI_ENCRYPTION_SECRET` atau `SUPABASE_SERVICE_ROLE_KEY`), hanya menampilkan `key_hint` masked | Disetujui 31 Des 2026 |
| ADR-025 | Auto-Fix Contrast (HSL binary search ke WCAG 2.2 AA `≥4.5:1`) dan Dual Light/Dark Token (`designDna.darkColors` opsional, `$defs/colorSet` di canonical schema tanpa migrasi DB baru). Saat `darkColors` kosong, generator/export tetap identik byte-for-byte; saat aktif, `DNA-002`, Live Preview, `references/design-system.md`, dan token CSS/JSON mendukung Light & Dark | Disetujui 31 Des 2026 |
| ADR-026 | Testing Skill Builder (Tahap 2 / `ADR-002`): memperluas canonical schema secara backward-compatible dengan `project.builderType` opsional (`"frontend" \| "testing"`) dan blok `testing` (profile, framework, pyramid wajib total `100%`, mocking/isolation, anti-flaky, security checks, CI gate) tanpa migrasi DB baru; paket ZIP 4 file (`SKILL.md`, `references/{test-strategy,test-patterns,security-and-ci}.md`), validator `TST-001..004`, 3 template Testing, serta Live Test Pyramid & Code Blueprint (`/skills/[id]/testing`) | Disetujui 31 Des 2026 |
| ADR-027 | Gelombang 1 hasil review pengguna online: pemisahan penyedia AI vs platform tujuan ekspor (`lib/platform-export.ts`: Antigravity, ChatGPT, Claude, Codex, Copilot + Combined Markdown `.md` tanpa marker & tetap menjaga `## Custom instructions`), label netral *"Agent Skills standard"*, pelacakan `last_exported_revision` / `export_outdated` di My Skills & Export, banner `stale` + tombol regenerasi di Visual Studio & Test Strategy Studio, pemisahan status validasi paket vs uji runtime platform, status tes koneksi & info kuota/gambar di AI Settings/Studio, serta pratinjau sebelum aksi pada Versions, Import ZIP, dan Templates | Disetujui 31 Des 2026 |
| ADR-028 | Curated Typography Picker & Live Font Rendering: memuat 8 font antarmuka (`Inter`, `Plus Jakarta Sans`, `IBM Plex Sans`, `DM Sans`, `Newsreader`, `Space Grotesk`, `Nunito Sans`, `Manrope`) dan 6 font mono (`JetBrains Mono`, `Red Hat Mono`, `IBM Plex Mono`, `Fira Code`, `Source Code Pro`, `Space Mono`) secara self-hosted via `next/font/google` (`app/fonts.ts`), katalog & 8 Font Pairing 1-klik (`lib/fonts.ts`), komponen `TypographyPicker` dengan dropdown + opsi `Custom font…` & Live Specimen, tanpa mengubah output generator sehingga backward-compatible 100% | Disetujui 1 Jan 2027 |
| ADR-029 | Layout & Navbar Presets + Perbaikan Full-Height Left Sidebar (`layout.navStyle` opsional di canonical schema tanpa migrasi DB baru): 6 preset visual 1-klik (`Full-Height Left Sidebar`, `Collapsible Icon Rail`, `Hybrid Top + Sidebar`, `Clean Top Navbar`, `Floating Pill Navbar`, `Split Workspace`), memperbaiki bug sidebar kiri tersembunyi akibat `responsive.desktopLayout`, tombol interaktif Collapse/Expand rail di Live Preview, dan menyinkronkan `desktopLayout` saat berpindah gaya navigasi | Disetujui 1 Jan 2027 |

## Decision template
- ID:
- Context:
- Decision:
- Alternatives:
- Consequences:
- Date/status:
