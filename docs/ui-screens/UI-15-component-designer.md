# UI-15: Component Designer

**Milestone:** M2 (M2b)  
**Status:** Diimplementasikan (31 Des 2026) — `components/visual-panels.tsx` (`ComponentsPanel`), tersinkron ke `LivePreview` & `references/components.md`

## Goal
Mengonfigurasi gaya dasar komponen (button, input, card) dan aturan state interaktif (`hover`, `focus`, `disabled`, `loading`) agar konsisten antara Live Preview dan `references/components.md`.

## Entry points and navigation
- Tab **Components** di dalam `UI-12 Visual Builder Workspace` (`/skills/[id]/visual`).

## Layout and components
- Canonical schema `components`: `buttonVariant` (`solid | outline | soft | ghost`), `buttonSize` (`sm | md | lg`), `inputStyle` (`outlined | filled | underlined`), `cardStyle` (`bordered | elevated | flat`), dan `states` (`hover`, `focusRingPx` `1–4`, `disabledOpacity` `0.3–0.7`, `loadingIndicator` `spinner | skeleton | pulse`).
- Generator menulis bagian `## Component Styling & States` di `references/components.md` tanpa nilai `#HEX` mentah agar lolos `DNA-003`.

## User interactions and states
- Preview memungkinkan pengguna beralih antara state `Default`, `Hover`, `Focus`, `Disabled`, dan `Loading` pada komponen yang sama.

## Validation, errors and accessibility
- Fokus visual minimum `1–4px` dan jelas; kontras tombol/input mengikuti token Design DNA.

## Related FR / UX / test cases
- FR-045–054, FR-091, FR-095, NFR-005, ADR-014, ADR-017.
