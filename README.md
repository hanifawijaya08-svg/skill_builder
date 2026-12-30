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
4. Di Authentication → Users, buat 1 akun admin dengan email Anda (matikan pendaftaran publik di Authentication → Providers → Email / Sign ups jika tidak dipakai).
5. Isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, dan `ALLOWED_ADMIN_EMAIL` di `.env.local`; hapus `DATA_BACKEND`.
6. `npm run dev`, buka http://127.0.0.1:3000 (akan diarahkan ke `/login`).

## Proteksi Akses & Deploy ke Vercel (GitHub)
- Saat berjalan dengan Supabase atau di Vercel (`VERCEL=1`), proteksi akses **selalu aktif dan fail-closed** lewat:
  - `proxy.ts` (Next.js 16): memeriksa cookie `HttpOnly` dan mengarahkan halaman ke `/login` atau menolak `/api/*` dengan `401`/`403`/`503`.
  - `lib/http.ts`: verifikasi ulang sesi di setiap handler API (`route()`) ditambah cek `Origin` same-origin dan `Content-Type: application/json`.
  - Hanya email yang persis cocok dengan `ALLOWED_ADMIN_EMAIL` yang boleh masuk; user Supabase lain otomatis ditolak (`403`).
- Tidak ada key Supabase yang dikirim ke browser (tidak memakai `NEXT_PUBLIC_`).
- Langkah deploy:
  1. Push repo ke GitHub (pastikan `.env.local` tidak ikut ter-commit).
  2. Import repo di Vercel (Framework Preset: Next.js).
  3. Di Vercel → Project Settings → Environment Variables (Production & Preview), isi:
     - `SUPABASE_URL`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `SUPABASE_ANON_KEY`
     - `ALLOWED_ADMIN_EMAIL`
  4. Pastikan `DATA_BACKEND` **tidak** diisi di Vercel (kalaupun terisi, `VERCEL=1` tetap memaksa auth aktif).
  5. Deploy, lalu verifikasi: akses `/` tanpa login diarahkan ke `/login`, `GET /api/skills` mengembalikan `401`, login dengan email allowlist berhasil, dan sign out menghapus sesi.

## Keamanan: baca sebelum deploy
- Jangan pernah memberi awalan `NEXT_PUBLIC_` pada `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, atau `ALLOWED_ADMIN_EMAIL`, dan jangan commit `.env.local`.
- Di mode lokal (`DATA_BACKEND=local`), auth dimatikan agar uji cepat & E2E lokal berjalan; server `dev`/`start` tetap bind ke `127.0.0.1`.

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
