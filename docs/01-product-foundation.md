# 01 — Product Foundation (PRD v1.0)

**Status:** Draft terkonsolidasi

## Produk
- Nama: Frontend Skill Builder
- Visi: Universal AI Skill Builder, dikembangkan modular
- Tipe: AI-powered visual skill development platform
- Target awal: Google Antigravity; target lain kemudian
- Stack usulan: Next.js + TypeScript; Supabase PostgreSQL

## Outcome
Pengguna dapat membuat skill tanpa harus menulis seluruh `SKILL.md`, mengatur visual, melihat preview, mengedit instruksi, memvalidasi, dan mengekspor paket.

## Universal Skill Core
Registry, metadata, generator, validator, versioning, export, AI provider configuration. Tidak semuanya harus dibangun pada M1.

## Dua belas modul
FSB-01 Project Manager; FSB-02 Design DNA; FSB-03 Authentication UI; FSB-04 Layout; FSB-05 Components; FSB-06 Animation; FSB-07 Responsive; FSB-08 Embedded Content; FSB-09 AI Generator; FSB-10 Live Preview; FSB-11 Instruction Generator; FSB-12 Validation & Export.

## Output contoh
```text
frontend-design/
  SKILL.md
  references/design-system.md    # M1, wajib: warna, tipografi, spacing, radius, shadow
  references/components.md       # M1
  references/accessibility.md    # M1
  references/layouts.md          # M2
  references/responsive.md       # M2
  references/animations.md       # M3
  agents/ui_metadata.yaml        # opsional
  assets/                        # opsional
  scripts/                       # opsional
```
Hanya file relevan yang disertakan. Nama folder sama dengan `name`. `SKILL.md` berisi YAML frontmatter (`name`, `description`, `metadata.version`) dan instruksi. Aturan lengkap: [Configuration Schema](10-configuration-schema.md).

## Aturan
Single source of truth, modularity, adapter target, validation before export, version control. Design DNA adalah preset identitas visual yang reusable (warna, font, radius, spacing, motion, layout, accessibility).
