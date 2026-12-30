# Agent Development Instructions

- Baca `docs/MASTER-PRD.md` terlebih dahulu dan spesifikasi terkait tugas.
- Gunakan Next.js, TypeScript, Tailwind CSS, dan Supabase sebagai stack usulan; konfirmasi keputusan teknis sebelum implementasi yang mengikat.
- Fokus pada milestone aktif; jangan mengimplementasikan M2–M4 sebagai bagian M1.
- Gunakan ID FR/UX/NFR untuk traceability. Jangan mengganti ID.
- Gunakan canonical configuration schema untuk generator dan preview.
- Lindungi instruksi manual dari overwrite saat regenerasi.
- Jangan menganggap format target Antigravity sudah diverifikasi; lakukan compatibility check.
- Jalankan test dan catat hasil serta keterbatasannya; jangan mengklaim sudah diuji tanpa eksekusi.
- Jangan menyimpan API key dalam repository.

- Aturan format skill, tipe konfigurasi, dan batas validasi: `docs/10-configuration-schema.md` dan `schema/skill-config.schema.json`.
- Error validasi hanya boleh hilang lewat perbaikan isi dan validasi ulang.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
