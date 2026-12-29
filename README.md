# Frontend Skill Builder (M1)

Membuat, memvalidasi, dan mengekspor skill frontend (`SKILL.md` + referensi) untuk Google Antigravity.
Next.js, TypeScript, Tailwind CSS, Supabase. Butuh Node.js 22 atau lebih baru.

## Coba cepat tanpa Supabase
1. `npm install`
2. Salin `.env.example` menjadi `.env.local`, lalu aktifkan baris `DATA_BACKEND=local`.
3. `npm run dev`, buka http://127.0.0.1:3000

Data tersimpan di `.data/db.json`.

## Pakai Supabase
1. Buat proyek Supabase (mulai dari proyek uji).
2. Di SQL Editor, tempel isi `supabase/migrations/0001_init.sql`, lalu Run.
3. Di Table Editor, pastikan ketujuh tabel berstatus RLS aktif.
4. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`; hapus `DATA_BACKEND`.
5. `npm run dev`

## Keamanan: baca sebelum deploy
M1 **tidak punya login**. Siapa pun yang bisa membuka aplikasi bisa membaca dan mengubah semua data.
`dev` dan `start` hanya menerima koneksi dari komputer ini (127.0.0.1). Pasang perlindungan akses sebelum dipublikasikan.
Service role key hanya untuk server; jangan diberi awalan `NEXT_PUBLIC_` dan jangan di-commit.

## Dokumentasi & contoh skill
- PRD dan spesifikasi lengkap ada di `docs/MASTER-PRD.md` serta `schema/skill-config.schema.json`.
- Paket skill contoh untuk smoke test runtime tersedia di `.agents/skills/modern-frontend-designer/`.
  Untuk menguji di Google Antigravity, panggil `/modern-frontend-designer` atau beri tugas yang cocok dengan deskripsinya, lalu catat hasilnya di `docs/09-acceptance-testing.md`.

## Uji
- `npm test`: generator, validator, alur layanan, migrasi SQL (PostgreSQL via PGlite), permintaan ke Supabase.
- `npm run typecheck`, `npm run lint`, dan `npm run build`
- `npm run test:e2e`: lintas platform via Node (`tests/e2e/run.mjs`). Jalankan `npm run build` lebih dulu.
  Skrip ini otomatis memakai Chrome/Edge lokal jika Chromium Playwright belum diunduh, dan menghapus `.data/` saat selesai.

## Struktur
| Folder | Isi |
|---|---|
| `app/` | Layar dan API |
| `lib/generator.ts` | Template isi file skill |
| `lib/rules.ts`, `lib/presets.ts` | Aturan bawaan dan preset Design DNA |
| `lib/validator.ts` | 18 pemeriksaan |
| `lib/service.ts`, `lib/db/` | Logika dan penyimpanan |
| `supabase/migrations/` | Skema database |

## Batasan M1
- Satu penyimpanan memakai beberapa tabel tanpa transaksi; koneksi yang putus di tengah proses bisa meninggalkan data sebagian.
- `agents/ui_metadata.yaml` (opsional di PRD) belum dihasilkan.
- Belum ada hapus, arsip, atau duplikat skill (M2).
