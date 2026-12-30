# UI-17: Version History

**Milestone:** M2 (M2a)  
**Status:** Disetujui & diimplementasikan (31 Des 2026)  
**Route:** `/skills/[id]/versions`

## Goal
Menyediakan riwayat checkpoint konfigurasi & file instruksi (`skill_snapshots`) sehingga pengguna dapat menyimpan versi secara manual, melacak snapshot otomatis saat export, dan melakukan **Restore** aman kapan saja.

## Entry points and navigation
- Tautan **Versions** pada stepper sekunder di seluruh halaman `/skills/[id]/*`.
- Endpoint server: `GET/POST /api/skills/[id]/snapshots` dan `POST /api/skills/[id]/snapshots/[snapshotId]/restore`.

## Layout and components
- Form **Create Checkpoint** dengan label opsional (default `v<version> · rev <revision>`).
- Daftar snapshot (tabel di desktop, kartu di mobile) memuat: label, badge sumber (`Manual`, `Export`, `Pre-restore`), versi, revisi, jumlah file, waktu, dan tombol **Restore**.

## User interactions and states
- Klik **Restore** meminta konfirmasi yang menjelaskan bahwa kondisi saat ini akan dicadangkan otomatis sebagai snapshot `Pre-restore` sebelum konfigurasi dan file dipulihkan.
- Setelah restore berhasil, revisi naik +1 dan status proyek kembali ke `draft` agar divalidasi ulang sebelum export.
- Jika terjadi konflik revisi (`409 REVISION_CONFLICT`), error tampil dengan tombol retry/reload.

## Validation, errors and accessibility
- Snapshot bersifat immutable; label `1–120` karakter; jika slug pada snapshot sudah dipakai proyek lain, restore mempertahankan slug proyek saat ini.
- Tabel responsif (kartu pada layar kecil) agar tidak overflow di `320px`.

## Related FR / UX / test cases
- FR-008, FR-130, NFR-007, ADR-016.
- Test: `tests/migration.test.ts`, `tests/m2a.test.ts`, `tests/e2e/flow.mjs`.
