# UI-16: Responsive Preview

**Milestone:** M2 (M2a + M2b)  
**Status:** Diimplementasikan (31 Des 2026) — viewport switcher di `LivePreview` (M2a) + kontrol breakpoint & layout di `ResponsivePanel` (M2b)

## Goal
Memungkinkan pengguna menguji hasil Design DNA, layout, komponen, dan halaman auth pada ukuran viewport mobile, tablet, dan desktop serta mode Light/Dark tanpa meninggalkan workspace.

## Entry points and navigation
- Terintegrasi langsung di panel kanan `UI-12 Visual Builder Workspace` (`/skills/[id]/visual`).

## Layout and components
- Viewport preset (M2a): `Mobile (375px)`, `Tablet (768px)`, `Desktop (100%)` di dalam kontainer `overflow-x-auto` agar layar induk `320px` tidak mengalami horizontal overflow.
- Canonical schema `responsive` (kontrol M2b): `breakpoints` (`mobileMax` `480–767`, `tabletMax` `768–1279`, `desktopMin` `1024–1440`), `mobileLayout`, `tabletLayout`, `desktopLayout`, `typeScale`, `spacingScale`, `hideSecondaryOnMobile`.

## User interactions and states
- Pergantian viewport, tema Light/Dark, tab fokus, dan state komponen terjadi seketika di browser tanpa request server.

## Validation, errors and accessibility
- Tombol pengatur memakai `aria-pressed`; kontainer preview memiliki label aksesibel `aria-label="Live preview"`.

## Related FR / UX / test cases
- FR-065–073, FR-092–094, NFR-002, NFR-004, ADR-015.
