# UI-10: Validation Center

**Milestone:** M1 | **Priority:** P0 | **Status:** Draft for review | **Route proposal:** `/skills/{id}/validate`, `/validation`

## Goal
Menunjukkan apa yang salah, di mana, dan cara memperbaikinya sebelum ekspor.

## Entry points and navigation
Dari UI-09 atau sidebar (pilih proyek dulu). `Continue to Export` hanya aktif bila laporan revisi terbaru tanpa error.

## Rules (18 checks)
| ID | Pemeriksaan | Severity |
|---|---|---|
| PKG-001 | `SKILL.md` ada di root paket | Error |
| PKG-002 | Nama folder sama dengan `name` | Error |
| PKG-003 | Tiga file referensi M1 ada | Error |
| PKG-004 | Path file aman | Error |
| VAL-001 | Frontmatter YAML dapat diparse | Error |
| VAL-002 | `name` ada dan formatnya benar | Error |
| VAL-003 | `description` ada dan tidak kosong | Error |
| VAL-004 | `description` ≤1.024 karakter | Error |
| VAL-005 | `metadata.version` semantik | Warning |
| REF-001 | Semua tautan internal valid | Error |
| DNA-001 | Nilai token valid | Error |
| DNA-002 | Kontras teks ≥4.5:1 | Warning |
| DNA-003 | Tidak ada hex mentah di luar `design-system.md` | Warning |
| CMP-001 | State empty/loading/error diatur | Warning |
| A11Y-001 | Aturan keyboard dan focus ada | Warning |
| DOC-001 | `SKILL.md` ≤500 baris dan ≤24.000 byte | Warning |
| DOC-002 | File referensi ≤800 baris dan ≤46.080 byte | Warning |
| DOC-003 | Penanda blok generated utuh | Error |

Catatan info (bukan check): kompatibilitas runtime belum diuji.

## User interactions and states
Filter All / Errors / Warnings / Passed dengan jumlah yang sesuai isi. Detail temuan: penjelasan, contoh perbaikan, `Open in Editor`. **Tidak ada** aksi menandai selesai secara manual; status hanya berubah lewat `Revalidate`.

## Validation, errors and accessibility
Severity berupa teks dan ikon; ringkasan diumumkan lewat `aria-live`; server memeriksa ulang saat ekspor.

## Related FR / UX / test cases
FR-111–118, FR-121, FR-122, UX-005; TC-111, TC-115–117, TC-120, TC-121.

## Google Stitch prompt
Create the `Validation Center` in a blocked state with 2 errors, 3 warnings and 13 passed checks.
