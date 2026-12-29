# UI-06: Design DNA Library

**Milestone:** M1 | **Priority:** P0 | **Status:** Draft for review | **Route proposal:** `/design-dna`, `/skills/{id}/design`

## Goal
Memilih preset atau DNA sendiri, atau membuat yang baru.

## Entry points and navigation
Dua konteks. **Dalam alur** (Step 3 of 5): stepper, `Back to Skill Details`, `Apply & Continue to Rules`. **Dari sidebar**: tanpa stepper, aksi utama `Duplicate & Customize` atau `Edit`.

## Layout and components
Tab All / Built-in / Custom dengan jumlah, pencarian, filter mode; kartu berisi nama, deskripsi, swatch, font, radius; panel pilihan. Jumlah pada tab harus sama dengan kartu yang tampil di semua ukuran layar.

## User interactions and states
Satu pilihan aktif. Menerapkan DNA menyalin token ke proyek (snapshot). Preset bawaan tidak dapat diubah. State: loading, kosong, tidak ada hasil, gagal + Retry.

## Validation, errors and accessibility
Kartu sebagai radiogroup; status `Selected` berupa teks dan ikon. Jangan menulis klaim kontras (mis. AAA) tanpa hasil ukur.

## Related FR / UX / test cases
FR-011, FR-012, FR-019; TC-011, TC-012.

## Google Stitch prompt
Create the `Design DNA Library` in both contexts described above.
