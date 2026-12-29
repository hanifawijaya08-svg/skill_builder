# UI-11: Export Skill

**Milestone:** M1 | **Priority:** P0 | **Status:** Draft for review | **Route proposal:** `/skills/{id}/export`

## Goal
Membuat snapshot dan mengunduh ZIP dari revisi yang lolos validasi.

## Entry points and navigation
Dari UI-10. `Back to Validation`.

## Layout and components
Kesiapan (18/18), versi snapshot, target, daftar file, konfirmasi (checkbox), `Generate Package`, `Download Skill ZIP`, panduan instalasi.

## User interactions and states
Ukuran paket dan SHA-256 **baru tampil setelah paket dibuat**. Perubahan isi setelah snapshot membuat proyek kembali draft; snapshot lama tetap.

## Validation, errors and accessibility
Gagal membuat paket: tampilkan sebab dan Retry. Kompatibilitas hanya menyatakan pemeriksaan format; uji runtime "belum dilakukan".

## Installation guidance
1. Ekstrak ke `<workspace-root>/.agents/skills/<name>/`.
2. Pastikan `SKILL.md` ada di root folder itu.
3. Panggil `/<name>` atau beri tugas yang cocok dengan deskripsi.

## Related FR / UX / test cases
FR-119, FR-120, FR-130, NFR-006, NFR-008, UX-006; TC-119, TC-120.

## Google Stitch prompt
Create the `Export Skill` screen with a confirmation checkbox and no size or hash before generation.
