# UI-25: AI Provider Settings

**Milestone:** M4 (M4a)  
**Status:** Disetujui & diimplementasikan (31 Des 2026)  
**Route:** `/settings/ai`

## Goal
Mengatur penyedia AI aktif (`builtin`, `gemini`, `openai`, `openrouter`), model default, jumlah varian (`1–3`), dan batas request per jam (`1–500`) tanpa pernah menyimpan API key di database atau browser.

## Entry points and navigation
- Tautan **AI Settings** di navigasi utama (`components/shell.tsx`).

## Layout and components
- Kartu status 4 penyedia AI (`Configured` / `Not configured`) beserta nama environment variable server (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`).
- Form pengaturan non-secret (`active_provider`, `model`, `default_variants`, `max_requests_per_hour`) tersimpan ke `ai_provider_settings`.

## User interactions and states
- Memilih penyedia otomatis menyinkronkan opsi model yang sesuai; perubahan tersimpan via `PATCH /api/ai/settings` dengan feedback `Saved`.

## Validation, errors and accessibility
- API key tidak pernah ditampilkan atau dikirim ke client; seluruh input berlabel dan responsif di `320px`.

## Related FR / UX / test cases
- FR-131, NFR-009, ADR-021, ADR-022.
- Test: `tests/m4a.test.ts`, `tests/e2e/flow.mjs`.
