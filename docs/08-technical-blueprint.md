# 08 — Technical Blueprint v1.6 (M1)

**Status:** M1 diimplementasikan. Teknologi disetujui pengguna pada 28 Desember 2026.

## Scope dan keputusan
Next.js App Router + TypeScript strict, Tailwind CSS, Supabase (server-only). Validasi input memakai JSON Schema atau Zod yang setara dengan `schema/skill-config.schema.json`. Kode mockup Stitch (Tailwind CDN) hanya referensi visual, bukan kode produksi.

## Struktur proyek
```text
app/(workspace)/{dashboard,skills,skills/new,design-dna,validation,settings}/
app/(workspace)/skills/[id]/{details,design,rules,instructions,validate,export}/
app/api/...
components/{shell,forms,editor,validation}/
lib/{schema,generator,validator,exporter,db}/
supabase/migrations/
tests/{unit,integration,e2e}/
```

## API contracts
| Method & path | Fungsi |
|---|---|
| `GET /api/skills` | Daftar proyek; ringkasan, cari, filter, halaman dihitung di browser |
| `POST /api/skills` | Buat proyek (dari UI-04) |
| `GET /api/skills/{id}` · `PATCH` | Baca / autosave dengan `expectedRevision` |
| `GET /api/design-dna` · `POST` · `PATCH /{id}` | Preset dan DNA sendiri |
| `POST /api/skills/{id}/generate` | Buat/ulang file instruksi |
| `PUT /api/skills/{id}/files/{path}` | Simpan edit manual |
| `POST /api/skills/{id}/validate` | Jalankan seluruh aturan |
| `POST /api/skills/{id}/export` | Buat snapshot ZIP |
| `GET /api/exports/{id}/download` | Unduh ZIP |

Error: `{ "error": { "code": "VALIDATION_FAILED", "message": "...", "fields": [{"path":"project.description","message":"..."}] } }`. Status: 400 input, 404 tidak ada, 409 konflik revisi atau export tidak memenuhi syarat.

## Pipeline
1. **Generate:** konfigurasi valid → template deterministik (tanpa AI) → file dengan blok generated; bagian manual dipertahankan.
2. **Validate:** fungsi murni atas file + konfigurasi; aturan pada [UI-10](ui-screens/UI-10-validation-center.md).
3. **Export:** validasi ulang di server → urutkan path → ZIP dengan timestamp tetap (hasil dapat direproduksi) → hitung SHA-256 → simpan snapshot.

## State management
Form lokal + autosave debounce 1–2 detik; status `Unsaved / Saving / Saved / Failed` mengikuti jawaban server.

## Security
- Service role key hanya di environment server.
- Preview Markdown disanitasi; HTML mentah tidak dirender.
- Path file diambil dari allowlist paket; tolak `..`, path absolut, dan backslash.
- YAML di-serialize dengan library, bukan disusun dari string.

## Observability and CI
Log error server tanpa isi instruksi; CI menjalankan lint, type check, unit, integrasi, dan e2e.

## Acceptance criteria
Semua skenario [Acceptance & Testing](09-acceptance-testing.md) lulus.

## Open questions
- **Terjawab (30 Des 2026):** Platform deploy **Vercel (via GitHub)** dengan proteksi akses **Supabase Auth single-user email allowlist** (`proxy.ts` + guard ganda di `lib/http.ts`, cookie `HttpOnly`/`SameSite=Lax`/`Secure`, fail-closed di Vercel & production tanpa `ALLOWED_ADMIN_EMAIL`). Lihat ADR-013.
