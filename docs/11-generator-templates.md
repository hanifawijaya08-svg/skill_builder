# 11 — Generator Templates & Default Rules (M1)

**Status:** Sudah diimplementasikan pada aplikasi (`lib/generator.ts`, `lib/rules.ts`, `lib/presets.ts`). Format belum diuji di Antigravity.

## Isi tiap file
| File | Bagian | Sumber data |
|---|---|---|
| `SKILL.md` | frontmatter `name`, `description`, `metadata.version` | `project.slug`, `.description`, `.version` |
| | judul, "When to use this skill" | `project.displayName`, `.description` |
| | "Target stack", "Workflow", "Guardrails" | `rules.stack`, `.workflow`, `.guardrails` |
| | "References", "Done when" | teks tetap |
| | "Custom instructions" | milik pengguna, dipertahankan |
| `references/design-system.md` | warna, kontras terukur, tipografi, spacing, radius, shadow, motion, CSS variables | `designDna` |
| `references/components.md` | aturan komponen dan layout | `rules.components` |
| `references/accessibility.md` | level dan aturan | `rules.accessibility` |

## Aturan bawaan (aktif saat proyek dibuat)
- **Stack:** Next.js App Router with TypeScript; Tailwind CSS; shadcn/ui components.
- **Guardrails:** semantic landmarks dan hierarki heading; token Design DNA, bukan nilai hex/pixel bebas; tipe TypeScript untuk props; tanpa dekorasi berlebihan.
- **Components:** CSS Grid untuk layout kartu; state empty/loading/error; pesan validasi di dekat field; mobile first, cek 320px.
- **Workflow:** baca referensi; bangun layout; tambah state dan validasi; verifikasi kontras, keyboard, focus.
- **Accessibility:** kontras 4.5:1 dan 3:1; keyboard; focus ring 2px; reduced motion; label terlihat.

Pengguna dapat mematikan, mengaktifkan opsi lain, atau menambah aturan sendiri.

## Preset Design DNA bawaan
Modern Enterprise Studio (default), Precision Developer Dark, Editorial Minimalist.
