# UI-25: AI Provider Settings

**Milestone:** M4 (M4a)  
**Status:** Disetujui & diimplementasikan (31 Des 2026)  
**Route:** `/settings/ai`

## Goal
Mengatur penyedia AI aktif (`builtin`, `gemini`, `openai`, `openrouter`, `groq`), model preset atau **Custom model ID**, jumlah varian default (tersinkron ke `/skills/[id]/ai`), batas request per jam (`1–500`), **`Test Connection`**, dan pengelolaan API key opsional yang dienkripsi **AES-256-GCM** di server sebelum disimpan ke `ai_provider_keys` (`ADR-024`).

## Entry points and navigation
- Tautan **AI Settings** di navigasi utama (`components/shell.tsx`).

## Layout and components
- 5 kartu provider yang **dapat diklik** (`Active`, `Saved key`, `Server env`, `Ready`, `Not configured`, plus `keyHint` masked).
- Form pengaturan aktif (`active_provider`, `model` + `Custom model ID`, `default_variants`, `max_requests_per_hour` dengan draft state agar mudah dihapus/diketik ulang) beserta tombol `Save AI Settings`, `Test Connection`, dan `Reset Defaults`.
- Kartu **API Key Vault** (saat provider non-builtin dipilih) untuk menyimpan atau menghapus key terenkripsi (`POST/DELETE /api/ai/keys`), lengkap dengan tautan resmi **`Get API Key ↗`** dan catatan singkat tier (free/billing) ke portal developer masing-masing provider (`aistudio.google.com/apikey`, `platform.openai.com/api-keys`, `openrouter.ai/keys`, `console.groq.com/keys`).

## User interactions and states
- Peringatan tampil jelas bila provider aktif belum memiliki API key, lengkap dengan pintasan **`Get <Provider> API Key ↗`** (tab baru, `noopener noreferrer`) dan tombol beralih ke `Built-in Heuristic`.
- `Test Connection` memanggil endpoint auth/metadata zero-token dan menampilkan status + latensi (`ms`).

## Validation, errors and accessibility
- Key plaintext atau ciphertext tidak pernah dikembalikan ke browser; seluruh input berlabel dan responsif di `320px`.

## Related FR / UX / test cases
- FR-131, NFR-009, ADR-021, ADR-022, ADR-024.
- Test: `tests/ai-settings.test.ts`, `tests/m4a.test.ts`, `tests/e2e/flow.mjs`.
