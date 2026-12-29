# UI-04: Skill Metadata

**Milestone:** M1 | **Priority:** P0 | **Status:** Draft for review | **Route proposal:** `/skills/new/details`, lalu `/skills/{id}/details`

## Goal
Mengonfirmasi identitas skill dan menyimpan proyek untuk pertama kali.

## Entry points and navigation
Dari UI-03 (Step 2 of 5). `Back to Create Skill` mempertahankan pilihan. `Continue to Design DNA` membuat/menyimpan proyek lalu membuka UI-06.

## Layout and components
| Field | Aturan | Wajib |
|---|---|---|
| Skill Display Name | 1–80 karakter, di-trim | Ya |
| Skill Slug | Otomatis dari nama, bisa diedit; ≤64; kebab-case; unik | Ya |
| Description | 1–1.024 karakter; apa yang dilakukan dan kapan dipakai; penghitung karakter | Ya |
| Category | Enum pada Configuration Schema | Ya |
| Version | Semantik, default `1.0.0` | Ya |
| Target AI Agent | Hanya baca, dari UI-03 | Ya |
| Tags | Maks. 8, kebab-case; untuk filter di My Skills | Tidak |

Panel `Metadata Preview` menampilkan frontmatter (`name`, `description`, `metadata.version`).

## User interactions and states
Sebelum disimpan: `Not saved yet`. Sesudahnya: `Saving / Saved / Failed`. `Save Draft` menyimpan tanpa pindah; slug bentrok menampilkan saran slug.

## Validation, errors and accessibility
Pesan di bawah field, terhubung `aria-describedby`; saat submit gagal fokus ke field pertama yang salah. Label terlihat untuk semua field.

## Related FR / UX / test cases
FR-001–005, FR-126, FR-127, UX-001, UX-005; TC-001, TC-002, TC-126.

## Google Stitch prompt
Create the `Skill Metadata` screen (Step 2 of 5) with the fields above, a frontmatter preview, Back, Save Draft and Continue to Design DNA.
