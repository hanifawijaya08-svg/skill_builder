# UI-09: Skill Instruction Editor

**Milestone:** M1 | **Priority:** P0 | **Status:** Draft for review | **Route proposal:** `/skills/{id}/instructions`

## Goal
Meninjau dan mengedit file hasil generate (Step 5 of 5).

## Entry points and navigation
Dari UI-08 atau `Open in Editor` pada UI-10. `Continue to Validation`.

## Layout and components
Daftar file (`SKILL.md`, `references/design-system.md`, `references/components.md`, `references/accessibility.md`), editor Markdown, preview tersanitasi; di mobile berupa pemilih file dan tab Edit/Preview. Isi desktop dan mobile sama.

## User interactions and states
Autosave; `Revert Edits` kembali ke hasil generate terakhir setelah konfirmasi. Blok generated dan `Custom instructions` ditandai (Configuration Schema §4). Membuka dari temuan validasi memosisikan kursor pada baris terkait.

## Validation, errors and accessibility
Editor berlabel; status simpan diumumkan lewat `aria-live`; peringatan saat meninggalkan halaman dengan perubahan belum tersimpan.

## Related FR / UX / test cases
FR-100–103, FR-107, FR-110; TC-100, TC-107.

## Google Stitch prompt
Create the `Skill Instruction Editor` showing valid frontmatter and a separate custom instructions section.
