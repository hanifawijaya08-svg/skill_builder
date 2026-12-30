# UI-24: AI Refinement Chat

**Milestone:** M4 (M4b)  
**Status:** Diimplementasikan (31 Des 2026) — terintegrasi di `/skills/[id]/ai`

## Goal
Memungkinkan pengguna menyempurnakan konfigurasi secara iteratif melalui instruksi tindak lanjut (mis. *"buat lebih gelap dan kontras tinggi"*) yang menghasilkan proposal baru berstatus `pending`.

## Entry points and navigation
- Panel **Refinement Chat** di `/skills/[id]/ai`.

## Layout and components
- Riwayat percakapan singkat yang diturunkan dari `ai_proposals`, input pesan tindak lanjut, dan tombol **Refine**.

## User interactions and states
- Setiap pesan memanggil `POST /api/skills/[id]/ai/proposals` dengan `mode: "refine"` dan tidak mengubah proyek sebelum disetujui.

## Validation, errors and accessibility
- Menghormati `max_requests_per_hour` (`429 RATE_LIMITED`); fokus keyboard dan label aksesibel.

## Related FR / UX / test cases
- FR-088, FR-089, FR-090, ADR-021, ADR-022.
