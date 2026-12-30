# UI-23: AI Change Review

**Milestone:** M4 (M4b)  
**Status:** Diimplementasikan (31 Des 2026) — `components/ai-review-panel.tsx`, `lib/ai/diff.ts`, terintegrasi di `/skills/[id]/ai`

## Goal
Menampilkan diff sebelum/sesudah dan Live Preview dari varian proposal AI sehingga pengguna dapat meninjau lalu menyetujui (**Approve & Apply**) atau menolak (**Reject**) perubahan dengan aman.

## Entry points and navigation
- Terintegrasi di `/skills/[id]/ai` pada kartu setiap proposal `pending`.

## Layout and components
- Perbandingan field-by-field (`before → after`) untuk `designDna`, `layout`, `components`, `responsive`, `authUi`, `motion`.
- `<LivePreview />` menampilkan hasil gabungan varian sebelum diterapkan (`FR-099`).

## User interactions and states
- **Approve & Apply** memanggil `POST /api/skills/[id]/ai/proposals/[proposalId]/apply` dengan `expectedRevision`, membuat snapshot `pre-restore`, dan menyegarkan proyek.

## Validation, errors and accessibility
- Konflik revisi (`409 REVISION_CONFLICT`) meminta reload; proposal yang sudah `approved`/`rejected` tidak dapat diterapkan ulang.

## Related FR / UX / test cases
- FR-089, FR-099, ADR-022.
