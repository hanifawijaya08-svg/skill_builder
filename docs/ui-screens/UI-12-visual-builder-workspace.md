# UI-12: Visual Builder Workspace

**Milestone:** M2 (M2a)  
**Status:** Disetujui & diimplementasikan (31 Des 2026)  
**Route:** `/skills/[id]/visual`

## Goal
Menyediakan ruang kerja visual dua panel berbasis canonical `SkillConfig` agar pengguna dapat mengubah Design DNA (dan meninjau parameter Layout, Components, Responsive, serta Auth UI pada M2b–M2c) sambil melihat **Live Preview Engine (FSB-10)** berubah instan tanpa reload.

## Entry points and navigation
- Pilihan **Visual** di `UI-03 Create New Skill` → setelah `UI-04`, langsung diarahkan ke `/skills/[id]/visual`.
- Tautan **Visual Studio** pada stepper sekunder di seluruh halaman `/skills/[id]/*`.
- Tombol pintas ke `Rules`, `Instructions`, `Versions`, dan `Export`.

## Layout and components
- Grid responsif `xl:grid-cols-[380px_1fr]`; menumpuk satu kolom di bawah `1280px` tanpa horizontal overflow di `320px`.
- **Panel kiri (Controls):** tab `Design DNA` (color picker + rasio kontras WCAG AA, typography, spacing base unit & density, radius, shadow) serta tab status `Layout (M2b)`, `Components (M2b)`, `Responsive (M2b)`, `Auth UI (M2c)`.
- **Panel kanan (Sticky Live Preview):** `components/live-preview.tsx` berbasis React + CSS custom properties (ADR-015) dengan pengatur viewport, mode Light/Dark, tab fokus (`Overview`, `Components`, `Layout`, `Auth UI`), dan pengatur state komponen.

## User interactions and states
- Perubahan token langsung memperbarui preview (`<50 ms`) dan tersimpan otomatis via `useProject(id)` (debounce 1,2 detik) dengan `SavePill` (`Saved` / `Unsaved` / `Saving` / `Failed`) dan `SaveError`.
- Warning kontras rendah (<4.5:1) tampil seketika tanpa mengunci penyimpanan.

## Validation, errors and accessibility
- Semua field terhubung ke `<label>` visible; tab memakai `role="tablist"` / `aria-selected`; warna tidak menjadi satu-satunya penanda status; aman di `320px`–`1440px`.

## Related FR / UX / test cases
- FR-013–017, FR-091–096, FR-123, NFR-002, NFR-004, NFR-005, NFR-009, ADR-015, ADR-017.
- Test: `tests/m2a.test.ts`, `tests/e2e/flow.mjs`.
