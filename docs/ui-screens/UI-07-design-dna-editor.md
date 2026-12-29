# UI-07: Design DNA Editor

**Milestone:** M1 | **Priority:** P0 | **Status:** Draft for review | **Route proposal:** `/design-dna/{id}`

## Goal
Membuat dan mengubah token Design DNA.

## Entry points and navigation
`New Custom DNA`, `Duplicate & Customize`, atau `Edit` dari UI-06. Setelah simpan, kembali ke UI-06 dengan DNA tersebut terpilih (dalam alur tetap Step 3 of 5).

## Layout and components
1. **DNA Name** (1–80, wajib).
2. **Color Roles:** canvas, surface, primary, on primary, secondary text, primary text.
3. **Typography:** font UI, font mono, base size, heading weight.
4. **Spacing:** base unit 4/8 dan skala.
5. **Shape & Elevation:** radius sm/default/lg, shadow (none/low/medium), density.
6. **Preview:** Components / Typography / Contrast.

Semua field tersedia di mobile; hanya tata letaknya yang berbeda.

## User interactions and states
Preview diperbarui ≤300 ms. `Save Design DNA` membuat versi baru. `Reset Defaults` meminta konfirmasi bila ada perubahan.

## Validation, errors and accessibility
Hex 6 digit; kontras dihitung dari nilai aktual, bukan badge tetap; kontras <4.5:1 berupa peringatan.

## Related FR / UX / test cases
FR-013–018, FR-116, NFR-002; TC-013, TC-116.

## Google Stitch prompt
Create the `Design DNA Editor` with all six groups above on desktop and mobile.
