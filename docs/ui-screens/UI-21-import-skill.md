# UI-21: Import Skill

**Milestone:** M3 (M3b)  
**Status:** Diimplementasikan (31 Des 2026) — `/skills/import`, `/api/skills/import`, `lib/importer.ts`

## Goal
Mengimpor skill yang sudah ada (file/teks `SKILL.md` tunggal maupun paket `.zip` ≤2 MB) menjadi proyek baru di Frontend Skill Builder dengan tetap mempertahankan bagian `## Custom instructions`.

## Entry points and navigation
- Rute `/skills/import` dari `My Skills` dan `Create New Skill`.

## Layout and components
- Area unggah `.md` / `.zip` (atau paste Markdown), pratinjau hasil parsing YAML frontmatter + file yang terdeteksi, pesan peringatan bila ada path tidak diizinkan, serta tombol **Import as New Skill**.

## User interactions and states
- Validasi ketat di server: menolak path traversal (`..`, absolut, backslash), menolak file di luar allowlist paket, membatasi ukuran arsip ≤2 MB, dan mempertahankan isi `## Custom instructions` tanpa menimpa.

## Validation, errors and accessibility
- YAML diparse menggunakan library `yaml`; tidak ada eksekusi HTML/script mentah saat pratinjau.

## Related FR / UX / test cases
- FR-010, NFR-009, ADR-019.
