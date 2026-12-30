# UI-14: Layout Designer

**Milestone:** M2 (M2b)  
**Status:** Diimplementasikan (31 Des 2026) — `components/visual-panels.tsx` (`LayoutPanel`), tersinkron ke `LivePreview` & `references/components.md`

## Goal
Menentukan struktur kerangka aplikasi (template layout, ukuran navigasi, container, grid, dan perilaku mobile nav) yang dipakai bersama oleh Live Preview dan generator instruksi.

## Entry points and navigation
- Tab **Layout** di dalam `UI-12 Visual Builder Workspace` (`/skills/[id]/visual`).

## Layout and components
- Canonical schema `layout`: `template` (`dashboard | sidebar | top-nav | split | full-width | centered | landing`), `sidebarWidth` (`180–360px`), `headerHeight` (`48–96px`), `containerMaxWidth` (`960–1600px`), `gridColumns` (`4 | 8 | 12`), `stickyHeader`, `collapsibleSidebar`, `mobileNav` (`drawer | bottom-bar | top-menu`).
- Terhubung ke tab `Layout` di `<LivePreview />` dan bagian `## Layout` pada `references/components.md`.

## User interactions and states
- Perubahan nilai langsung mengubah proporsi kerangka di preview dan menandai file instruksi `stale` hingga di-regenerate.

## Validation, errors and accessibility
- Validasi rentang numerik via JSON Schema sebelum simpan; navigasi mobile wajib mendukung keyboard & focus trap.

## Related FR / UX / test cases
- FR-035–043, FR-096, NFR-002, NFR-004, ADR-014, ADR-017.
