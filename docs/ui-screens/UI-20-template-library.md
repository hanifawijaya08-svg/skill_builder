# UI-20: Template Library

**Milestone:** M3 (M3b)  
**Status:** Diimplementasikan (31 Des 2026) — `/templates`, `/api/templates`, `lib/templates.ts`

## Goal
Menyediakan katalog template skill siap pakai (built-in curated tanpa tabel DB baru) yang mencakup kombinasi Design DNA, rules, layout, components, responsive, auth UI, motion, dan embeds.

## Entry points and navigation
- Rute `/templates` dari navigasi utama dan tombol pintas di Dashboard / Create New Skill.

## Layout and components
- Pencarian & filter kategori; kartu template berisi ringkasan modul, preview palet, dan tombol **Use Template** yang langsung membuat proyek baru atau mengisi konfigurasi awal.

## User interactions and states
- Memilih template membuat salinan independen di `skill_projects` & `skill_configs` (mengikuti prinsip snapshot ADR-005).

## Validation, errors and accessibility
- Semua template built-in wajib lolos validasi schema penuh dan validator 18+ aturan sebelum dirilis.

## Related FR / UX / test cases
- FR-129, ADR-020.
