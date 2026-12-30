# AI Generation Architecture v1.5 (M4)

**Status:** Disetujui (31 Des 2026) — ADR-021, ADR-022, ADR-023.

## Scope dan keputusan
AI hanya menghasilkan **proposal konfigurasi terstruktur** (`AiVariantPatch`) yang divalidasi dengan canonical schema sebelum bisa ditinjau dan diterapkan pengguna. AI tidak pernah menulis langsung ke `skill_configs` atau menimpa bagian `## Custom instructions`.

## Provider adapters (`lib/ai/providers.ts`)
- **`builtin` (Heuristic Assistant):** selalu tersedia tanpa API key; menghasilkan 1–3 varian deterministik yang lolos kontras WCAG 2.2 AA (`>= 4.5:1`).
- **`gemini`:** membaca `GEMINI_API_KEY` dari environment server (`generativelanguage.googleapis.com`).
- **`openai`:** membaca `OPENAI_API_KEY` dari environment server (`api.openai.com`).
- **`openrouter`:** membaca `OPENROUTER_API_KEY` dari environment server (`openrouter.ai`).
- Status ke UI hanya mengembalikan boolean `configured`; nilai key tidak pernah keluar dari server.

## Prompt templates and structured output
Prompt sistem meminta provider eksternal mengembalikan JSON murni `{ "variants": [{ "name", "rationale", "patch": { designDna?, layout?, components?, responsive?, authUi?, motion? } }] }`.

## Schema validation
Setiap varian hasil AI digabung dengan konfigurasi proyek saat ini lalu diperiksa lewat `configErrors(..., { draft: true })` (termasuk aturan keamanan `embeds.sandbox`). Jika output eksternal tidak valid JSON atau gagal validasi, server mengembalikan `502 AI_INVALID_OUTPUT` tanpa mengubah proyek.

## Diff/review/approval
- Setiap generasi disimpan di `ai_proposals` dengan status `pending`.
- Pengguna meninjau diff field-per-field dan preview visual (**UI-23**, M4b) lalu menekan **Approve & Apply** atau **Reject**.
- Saat diterapkan (`POST /api/skills/{id}/ai/proposals/{proposalId}/apply`), server mengecek `expectedRevision`, menyimpan backup `pre-restore` di `skill_snapshots`, menaikkan revisi, mengembalikan status proyek ke `draft`, dan menandai proposal `approved`.

## Rate limiting and cost controls
- `ai_provider_settings.max_requests_per_hour` (`1–500`, default `30`) dihitung dari jumlah `ai_proposals` proyek dalam 60 menit terakhir (`429 RATE_LIMITED`).
- Jumlah varian per generasi dibatasi `1–3`.

## Image reference handling
- Format yang diterima: `image/png`, `image/jpeg`, `image/webp` maksimal `2 MB` (`ADR-023`).
- Diverifikasi dengan magic bytes (`PNG`, `JPEG`, `RIFF..WEBP`) dan dikirim sebagai base64 JSON agar proteksi CSRF `lib/http.ts` tetap aktif.
- Tidak pernah disimpan ke disk atau database (hanya `image_meta` ukuran & MIME).

## Failure and retry policy
- Timeout panggilan provider eksternal: `25` detik (`502 AI_PROVIDER_ERROR`).
- Kegagalan provider tidak mengubah data proyek atau `ai_proposals` yang sudah ada.
- Pengguna selalu dapat berpindah ke `builtin` di `/settings/ai`.

## Evaluation
- Seluruh varian heuristic diuji menghasilkan kontras WCAG AA (`>= 4.5:1`) dan lolos JSON Schema (`tests/m4a.test.ts`).

## Acceptance criteria
- Tidak ada API key di repo/DB/bundle client.
- Proposal `pending` tidak mengubah `skill_configs`.
- Apply selalu membuat snapshot `pre-restore` dan mempertahankan `## Custom instructions`.
