# UI-22: AI Skill Generator

**Milestone:** M4 (M4a)  
**Status:** Disetujui & diimplementasikan (31 Des 2026)  
**Route:** `/skills/[id]/ai`

## Goal
Menghasilkan 1–3 proposal konfigurasi skill terstruktur dari prompt teks dan opsional referensi gambar (PNG/JPEG/WebP ≤ 2 MB) tanpa langsung mengubah konfigurasi proyek.

## Entry points and navigation
- Tautan **AI Studio** pada stepper sekunder di seluruh halaman `/skills/[id]/*`.
- Pintasan dari **AI Settings** (`/settings/ai`).

## Layout and components
- Textarea prompt (`1–2000` karakter) + starter prompt chips.
- Pilihan jumlah varian (`1–3`) dan unggah referensi gambar opsional (ekstraksi warna dominan via `<canvas>` di browser + validasi magic bytes di server).
- Daftar riwayat proposal (`pending`, `approved`, `rejected`) dengan swatch palet, rationale, ringkasan modul yang diubah, dan aksi **Reject** (diff & apply penuh + refinement chat di M4b).

## User interactions and states
- Klik **Generate Proposals** memanggil `POST /api/skills/[id]/ai/proposals` dan menampilkan status loading/error/rate-limit (`429`).

## Validation, errors and accessibility
- Semua input memiliki `<label>` visible; gambar >2 MB atau format tidak didukung ditolak sebelum/di server (`400 BAD_IMAGE`).

## Related FR / UX / test cases
- FR-021, FR-022, FR-082–087, FR-090, ADR-021–023.
- Test: `tests/m4a.test.ts`, `tests/e2e/flow.mjs`.
