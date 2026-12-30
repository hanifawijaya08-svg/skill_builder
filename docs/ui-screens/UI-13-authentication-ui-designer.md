# UI-13: Authentication UI Designer

**Milestone:** M2 (M2c)  
**Status:** Diimplementasikan (31 Des 2026) — `components/visual-panels.tsx` (`AuthUiPanel`), tersinkron ke `LivePreview` & `references/components.md`

## Goal
Mengonfigurasi tampilan antarmuka halaman autentikasi (`login`, `register`, `forgot-password`, `otp`) sebagai instruksi skill dan preview visual — **bukan** konfigurasi backend autentikasi.

## Entry points and navigation
- Tab **Auth UI** di dalam `UI-12 Visual Builder Workspace` (`/skills/[id]/visual`).

## Layout and components
- Canonical schema `authUi`: `template` (`centered | split-screen | minimal | enterprise | mobile | register | forgot-password | otp`), `formPosition` (`center | left | right`), `cardWidth` (`320–520`), `background` (`solid | subtle-grid | split-brand`), `inputStyle` (`outlined | filled`), `buttonStyle` (`full-width | auto`), `showPasswordToggle`, `validationStyle` (`inline | summary`), `loadingStyle` (`button-spinner | disabled-label`).
- Terhubung langsung ke tab `Auth UI` di `<LivePreview />` dan bagian `## Authentication UI` pada `references/components.md`.

## User interactions and states
- Preview menampilkan contoh form login sesuai token Design DNA, opsi toggle password, state error validasi, dan state loading tanpa pernah memanggil endpoint auth nyata.

## Validation, errors and accessibility
- Lebar card dibatasi `320–520px`; input wajib memiliki label visible dan pesan error inline terasosiasi (`aria-describedby`).

## Related FR / UX / test cases
- FR-023–032, NFR-005, ADR-014, ADR-017.
