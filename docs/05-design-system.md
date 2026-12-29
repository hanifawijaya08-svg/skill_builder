# Global Design System — Frontend Skill Builder

**PRD:** v1.3 (bagian 1) | **Status:** Proposed, menunggu review | **Scope:** UI aplikasi builder, **bukan** Design DNA yang dibuat pengguna | **Theme:** Modern Enterprise Studio

## 1. Design principles
1. **Clarity first:** konfigurasi, preview, dan hasil SKILL dapat dibedakan dengan jelas.
2. **Progressive disclosure:** opsi dasar tampil dahulu; advanced settings dapat dibuka.
3. **Predictable editing:** save state, undo/redo (M2), validation, dan AI change review eksplisit.
4. **Accessible by default:** keyboard, focus, contrast, reduced motion, error text.
5. **Builder-neutral shell:** navigasi siap untuk Testing dan Documentation Builder tanpa membangunnya sekarang.

## 2. Semantic color tokens
Nilai berikut adalah **proposal awal**; evaluasi kontras seluruh pasangan teks/latar sebelum release. Gunakan semantic token, jangan hardcode warna di komponen.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--bg-canvas` | `#F7F9FC` | `#0B1220` | app background |
| `--bg-surface` | `#FFFFFF` | `#111C2E` | cards/panels |
| `--bg-subtle` | `#EFF4FA` | `#1B2A40` | hover/selected |
| `--text-primary` | `#14243A` | `#F4F7FC` | body/headings |
| `--text-secondary` | `#53657D` | `#B8C6D9` | supporting text |
| `--border-default` | `#CBD5E1` | `#41536C` | dividers (dekoratif) |
| `--border-input` | `#7C8A9E` | `#6B7F9C` | tepi input, select, textarea (kontras ≥3:1) |
| `--brand-primary` | `#1D4ED8` | `#93C5FD` | primary actions |
| `--brand-on-primary` | `#FFFFFF` | `#10203B` | text on primary |
| `--focus-ring` | `#1D4ED8` | `#93C5FD` | keyboard focus |
| `--success` | `#166534` | `#86EFAC` | saved/validated |
| `--warning` | `#92400E` | `#FCD34D` | warnings |
| `--danger` | `#B91C1C` | `#FCA5A5` | errors |

- Contrast target: WCAG 2.2 AA, normal text ≥4.5:1, large text ≥3:1, essential UI indicators ≥3:1 where applicable.
- Error/success state **must** include text/icon, not color alone.
- Dark mode respects OS by default; manual override in Settings (M2).

## 3. Typography
- UI font: **Inter** with `system-ui, sans-serif` fallback; code/Markdown: `"Red Hat Mono", ui-monospace, SFMono-Regular, Consolas, monospace`.
- Base font: 16px; line height 1.5; minimum supporting text 12px for noncritical metadata (prefer 14px).

| Style | Size / Line height | Weight | Usage |
|---|---|---|---|
| Display | 32 / 40px | 700 | main page title |
| H1 | 28 / 36px | 700 | workspace heading |
| H2 | 22 / 30px | 650 | section heading |
| H3 | 18 / 26px | 600 | card title |
| Body | 16 / 24px | 400 | standard copy |
| Body-sm | 14 / 20px | 400 | controls/helper text |
| Label | 14 / 20px | 600 | form labels |
| Code | 13 / 20px | 400 | YAML/Markdown editor |

## 4. Spacing, sizing, radius, elevation
- Base spacing unit: **4px**. Scale: `4, 8, 12, 16, 24, 32, 48, 64` px.
- Controls: minimum **40px** visual height; touch targets aim **44×44px** where feasible.
- Radius: small `6px`, medium `10px`, large `16px`, pill `999px`.
- Borders: `1px` default; selected state uses border + tint + label.
- Shadows: low (`0 1px 3px rgba(15,23,42,.08)`), medium (`0 8px 24px rgba(15,23,42,.12)`); avoid heavy shadows.
- Max content width for forms: `720px`; document reading width: `860px`.

## 5. Application shell (proposed)
- Desktop ≥1280px: left sidebar `248px`, top bar `64px`, main content flexible; workspace may use three panels.
- Tablet 768–1279px: sidebar collapses to icons or drawer; editor panels switch to tabs when space constrained.
- Mobile <768px: top app bar + drawer; single-column editor; preview/configuration via tabs.
- No horizontal page overflow at 320px; tables can scroll within their own containers.
- Primary navigation: Dashboard, My Skills, Create Skill, Design DNA, Templates, Validation, Settings. Hide/disable unreleased features with clear milestone labels.

## 6. Component rules
| Component | States / behavior |
|---|---|
| Button | primary/secondary/tertiary/destructive; hover, focus, disabled, loading |
| Text field | label, hint, required, invalid, disabled; error message tied via `aria-describedby` |
| Select | keyboard accessible; search only when options warrant |
| Card | title, description, status, actions; no click-only unlabeled surfaces |
| Tabs | semantic tablist, visible selection, keyboard support |
| Dialog | focus trap, Escape close when safe, return focus to trigger |
| Toast | `aria-live`, nonblocking; persistent error details remain available |
| Status badge | Draft, Saving, Saved, Failed, Validated, Exported |
| Code editor | line numbers optional; visible save/dirty state; accessible text alternative |
| Stepper | current/completed/blocked; supports back navigation without data loss |

## 7. Workspace preview and editors
- Visual Builder M2: **left component library / center preview / right properties** on wide screens; tabs or drawers on smaller screens.
- Distinguish **Design Preview** from **Skill Preview**; both use same canonical configuration but show different artifacts.
- Changes to design properties update local preview promptly; persisted state shows Saved/Failed.
- Show explicit override indicator when a component diverges from Design DNA.
- AI suggestions (M4) must show before/after diff and Apply Selected / Reject actions.
- Untrusted HTML/iframe previews require isolation and allowlist, never same-origin unrestricted script execution.

## 8. Motion and feedback
- Default interaction transitions: `150–200ms`; panel transitions: `200–250ms` with ease-out.
- Use transform/opacity where possible; no autoplay decorative motion that interferes with editing.
- Honor `prefers-reduced-motion: reduce` by disabling nonessential motion.
- Loading: skeleton for page content; spinner for short action; progress/status for export and generation.
- Autosave debounce target: 1–2s (NFR-003), with visible status and retry on failure.

## 9. Accessibility and responsive acceptance
- WCAG 2.2 AA target; keyboard navigation through wizard, editor controls, dialogs and export.
- Visible focus indicators, semantic headings, form labels, descriptive errors, screen reader announcements for save/validation.
- At 320px no page-level overflow; dialogs remain usable; primary actions visible without hover.
- Validate light/dark contrast in implementation, not just by token declaration.

## 10. Design tokens implementation (illustrative)
```css
:root {
  --bg-canvas: #F7F9FC;
  --bg-surface: #FFFFFF;
  --text-primary: #14243A;
  --text-secondary: #53657D;
  --brand-primary: #1D4ED8;
  --brand-on-primary: #FFFFFF;
  --radius-md: 10px;
  --space-unit: 4px;
}
[data-theme="dark"] {
  --bg-canvas: #0B1220;
  --bg-surface: #111C2E;
  --text-primary: #F4F7FC;
  --text-secondary: #B8C6D9;
  --brand-primary: #93C5FD;
  --brand-on-primary: #10203B;
}
```

## 11. Design QA checklist
- [ ] Color contrast tested for all semantic token pairings and component states.
- [ ] Keyboard-only completion of UI-03–UI-11 (M1).
- [ ] Error, empty, loading, offline, and save-failed states specified.
- [ ] Responsive 320/375/768/1024/1440px reviewed.
- [ ] Light/dark and reduced-motion behavior checked.
- [ ] Distinction between app theme and user Design DNA clear.
- [ ] Every new UI component maps to relevant FR/UX acceptance.

## 12. Open decisions
- Final brand name/logo and whether to use a proprietary typeface.
- Whether dark mode ships in M1 or M2 (recommended M2).
- Exact sidebar breakpoint and desktop panel proportions after UI prototyping.
- Visual language approval before producing Google Stitch screen prompts.
