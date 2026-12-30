# 10 — Configuration Schema & Package Format (M1)

**Status:** Draft for review. Skema mesin: [`schema/skill-config.schema.json`](../schema/skill-config.schema.json).

## 1. Satu sumber kebenaran
Editor, generator, validator, dan preview membaca objek konfigurasi yang sama: `project`, `designDna` (salinan/snapshot, bukan tautan hidup ke preset), dan `rules`. Instruksi manual disimpan terpisah per file (lihat §4) dan tidak pernah ditimpa generator.

Draft boleh tidak lengkap; skema penuh diterapkan saat generate, validate, dan export. Saat simpan draft, field yang sudah diisi tetap harus valid.

## 2. Struktur paket M1
```text
<name>/
  SKILL.md
  references/design-system.md
  references/components.md
  references/accessibility.md
  agents/ui_metadata.yaml        # opsional, mati secara default
```
Instalasi di Antigravity: `<workspace-root>/.agents/skills/<name>/` (`.agent/skills/` masih dibaca sebagai format lama). Sumber: <https://antigravity.google/docs/skills>.

## 3. Frontmatter `SKILL.md`
```yaml
---
name: modern-frontend-designer
description: Standardizes layouts, WCAG 2.2 AA contrast rules, and Tailwind token conventions. Use when building or reviewing Next.js interfaces.
metadata:
  version: "1.0.0"
---
```
| Field | Aturan di produk ini |
|---|---|
| `name` | Wajib; `project.slug`; ≤64 karakter; huruf kecil, angka, tanda hubung; tidak diawali/diakhiri `-`, tanpa `--`; sama dengan nama folder |
| `description` | Wajib; 1–1.024 karakter; menjelaskan apa yang dilakukan dan kapan dipakai |
| `metadata.version` | Versi semantik, mulai `1.0.0` |

Antigravity menganggap `name` opsional; produk ini mewajibkannya agar paket sesuai standar <https://agentskills.io/specification>. Field `triggers`, `target_agent`, dan `version` di tingkat atas **tidak** dihasilkan.

## 4. Bagian generated dan manual
```markdown
<!-- generated:start -->
...isi dari konfigurasi; diganti saat regenerate...
<!-- generated:end -->

## Custom instructions
...milik pengguna; tidak pernah diubah generator...
```
Jika pengguna mengedit di dalam blok generated, regenerate wajib menampilkan perbedaan dan meminta konfirmasi sebelum mengganti.

## 5. Nilai awal Design DNA "Modern Enterprise Studio"
| Token | Nilai |
|---|---|
| colors | canvas `#F7F9FC`, surface `#FFFFFF`, primary `#1D4ED8`, onPrimary `#FFFFFF`, secondary `#53657D`, text `#14243A` |
| typography | Inter; mono Red Hat Mono; base 16; heading 700 |
| spacing | baseUnit 4; scale 4, 8, 12, 16, 24, 32, 48, 64 |
| radius | sm 6, default 10, lg 16 |
| shadow | low |
| density | balanced |
| motion | 200ms ease-out (tidak diedit di M1; Motion Builder M3) |

## 6. Perluasan opsional M2 (ADR-014, ADR-017)
`schemaVersion` tetap `"1"` agar seluruh skill M1 tetap valid. `project.builderMode` menerima `"guided"` atau `"visual"`. Empat blok opsional tingkat atas ditambahkan: `layout`, `components`, `responsive`, dan `authUi`.
- Bila keempat blok ini tidak diisi, hasil generate **identik byte-for-byte** dengan M1.
- Bila salah satu diisi, generator menambahkan bagian Markdown terstruktur di `references/components.md` tanpa nilai `#HEX` mentah (agar aturan `DNA-003` tetap lulus).

## 7. Perluasan opsional M3 (ADR-018, ADR-019)
Dua blok opsional tingkat atas ditambahkan tanpa migrasi DB baru:
- `motion`: aturan preset, durasi (`0–1000ms`), easing, properti transisi, hover, page transition, loading, dan `reducedMotion`.
- `embeds`: tipe konten, aspect ratio, lebar maksimum (`320–1600px`), loading, sandbox (melarang kombinasi `allow-scripts` + `allow-same-origin`), `allowedOrigins` (strict `https://`), dan `fallbackText`.
Bila tidak diisi, output paket M1/M2 tetap identik byte-for-byte dan validator tetap menjalankan tepat 18 aturan inti.
