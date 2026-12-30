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

## Decision template
- ID:
- Context:
- Decision:
- Alternatives:
- Consequences:
- Date/status:
