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
