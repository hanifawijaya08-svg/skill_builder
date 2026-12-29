# UI-08: Guided Builder Wizard

**Milestone:** M1 | **Priority:** P0 | **Status:** Draft for review | **Route proposal:** `/skills/{id}/rules`

## Goal
Menentukan aturan instruksi (Step 4 of 5).

## Entry points and navigation
Dari UI-06/07. Empat tab: Core Principles & Stack, Components & Layout, Workflow Order, Accessibility. Tab bukan "step". `Generate Skill Instructions` aktif setelah tiap bagian wajib terisi.

## Layout and components
| Tab | Isi | Minimum |
|---|---|---|
| Core Principles & Stack | stack target, guardrail kode | 1 stack |
| Components & Layout | aturan komponen, state empty/loading/error, pola layout | boleh kosong |
| Workflow Order | urutan kerja agent | 1 langkah |
| Accessibility | WCAG 2.2 AA, keyboard, focus, reduced motion | 1 aturan |

Panel ringkasan menampilkan jumlah aturan yang benar-benar dipilih.

## User interactions and states
Back mempertahankan data; autosave; `Save Draft`.

## Validation, errors and accessibility
Tombol Generate nonaktif disertai teks alasan; tab memakai pola `tablist` dengan dukungan keyboard.

## Related FR / UX / test cases
FR-103, FR-123, UJ-001, UX-001; TC-003, TC-100.

## Google Stitch prompt
Create the four-tab `Guided Builder Wizard` with a configuration summary.
