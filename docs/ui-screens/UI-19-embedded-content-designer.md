# UI-19: Embedded Content Designer

**Milestone:** M3 (M3a)  
**Status:** Disetujui & diimplementasikan (31 Des 2026)

## Goal
Mengonfigurasi pedoman penyematan konten eksternal (`iframe`, `video`, `dashboard`, `map`, `widget`, `document`) dengan penekanan pada kebijakan keamanan sandbox, allowlist origin HTTPS ketat, dan fallback aksesibel.

## Entry points and navigation
- Tab **Embeds** di dalam `UI-12 Visual Builder Workspace` (`/skills/[id]/visual`).

## Layout and components
- Canonical schema `embeds`: `contentType`, `aspectRatio`, `maxWidthPx` (`320–1600`), `responsive`, `loading` (`lazy | eager`), `sandbox`, `allowedOrigins` (strict `https://`), dan `fallbackText`.
- Preview di `components/live-preview.tsx` berupa **simulasi deterministik** (tidak pernah merender `<iframe>` eksternal nyata).

## User interactions and states
- Tambah/hapus origin HTTPS dengan validasi inline; checkbox sandbox mencegah kombinasi berbahaya `allow-scripts` + `allow-same-origin`; toggle **Simulate fallback** memperlihatkan teks fallback di preview.

## Validation, errors and accessibility
- `lib/schema.ts` dan validator `EMB-001` menolak kombinasi `allow-scripts` + `allow-same-origin` serta menolak origin non-HTTPS, wildcard `*`, `javascript:`, atau `data:`.

## Related FR / UX / test cases
- FR-074–081, NFR-009, ADR-018, ADR-019.
- Test: `tests/m3a.test.ts`, `tests/e2e/flow.mjs`.
