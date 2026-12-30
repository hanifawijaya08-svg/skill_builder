# UI-18: Animation Designer

**Milestone:** M3 (M3a)  
**Status:** Disetujui & diimplementasikan (31 Des 2026)

## Goal
Mengonfigurasi aturan animasi dan transisi (preset, durasi, easing, properti transisi, hover, page transition, loading, dan `prefers-reduced-motion`) langsung dari canonical schema agar konsisten antara Live Preview dan `references/components.md`.

## Entry points and navigation
- Tab **Motion** di dalam `UI-12 Visual Builder Workspace` (`/skills/[id]/visual`).

## Layout and components
- Canonical schema `motion`: `preset` (`none | subtle | snappy | expressive`), `durationMs` (`0–1000`), `easing`, `transitionProperties`, `hoverAnimation`, `pageTransition`, `loadingAnimation`, `reducedMotion` (`disable | fade-only | instant`).
- Panel `MotionPanel` di `components/visual-panels.tsx` tersinkron ke tampilan `Motion` di `components/live-preview.tsx`.

## User interactions and states
- Memilih preset langsung mengisi nilai default preset terkait; tombol **Replay Motion** dan **Simulate reduced-motion** memutar simulasi deterministik tanpa request server.

## Validation, errors and accessibility
- Durasi dibatasi `0–1000ms` via `BoundedNumber`.
- Validator menambahkan warning `MOT-001` bila `config.motion` aktif tetapi `references/components.md` belum mencantumkan panduan `reduced-motion`.

## Related FR / UX / test cases
- FR-056–064, FR-097, NFR-005, ADR-018.
- Test: `tests/m3a.test.ts`, `tests/e2e/flow.mjs`.
