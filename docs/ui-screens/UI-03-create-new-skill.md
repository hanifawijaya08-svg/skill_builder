# UI-03 — Create New Skill Specification

**PRD:** v1.3 | **Status:** Draft for review | **Milestone:** M1 | **Priority:** P0 | **Route proposal:** `/skills/new`

## 1. Objective
UI-03 adalah entry point untuk membuat proyek SKILL frontend baru dengan memilih jenis builder, titik awal, builder mode, dan target agent. UI-03 **bukan** editor metadata penuh (UI-04) dan bukan editor Design DNA (UI-07). Tujuannya mengurangi keputusan awal dan memandu pengguna ke langkah berikutnya tanpa membuat proyek kosong secara tidak sengaja.

## 2. User stories
- Sebagai pengguna baru, saya dapat mulai dari blank atau preset tanpa memahami SKILL.md.
- Sebagai pengguna Antigravity, saya dapat menentukan target agent dan melihat bahwa kompatibilitas perlu diuji.
- Sebagai pengguna yang kembali, saya dapat membatalkan proses tanpa menghasilkan proyek duplikat.
- Sebagai pengguna yang membutuhkan Testing/Documentation Builder, saya dapat mengetahui bahwa modul tersebut belum tersedia.

## 3. Screen hierarchy
1. Breadcrumb `Dashboard / Create Skill`, H1 `Create New Skill`, subheading `Start with a guided setup or a reusable preset`.
2. **Builder type**: Frontend Skill Builder selected/available; Testing Skill Builder and Documentation Skill Builder marked `Future` and noninteractive.
3. **Starting point** (radio cards): `Start from Scratch` (default), `Use Design DNA Preset` (available M1). `Import Existing Skill` deferred M3.
4. **Builder mode** (radio cards): `Guided` (default, satu-satunya yang aktif di M1), `Visual` (Planned M2) dan `AI-Assisted` (Planned M4) nonaktif.
5. **Target agent**: Google Antigravity (initial profile), with helper text `Compatibility must be validated before use`. Additional agents not presented as supported until adapters exist.
6. **Optional starter name**: editable `Skill Display Name` (optional here; required/confirmed in UI-04). Suggested placeholder `Modern Frontend Designer`, never silently committed as a real name.
7. Footer actions: `Cancel` and primary `Continue to Skill Details`.
8. Compact progress indicator `Step 1 of 5` (Create → Details → Design DNA → Rules → Review & Export).

## 4. Component requirements
| ID | Component | Behavior | Priority |
|---|---|---|---|
| CNS-01 | Page header | Title, description, breadcrumb | P0 |
| CNS-02 | Builder type selector | Frontend available; future types disabled with reason | P0 |
| CNS-03 | Starting point selector | Blank vs preset; single selection | P0 |
| CNS-04 | Target agent selector | Antigravity initial; no unsupported options | P0 |
| CNS-09 | Builder mode selector | Guided aktif; Visual (M2) dan AI-Assisted (M4) nonaktif dengan label milestone | P0 |
| CNS-05 | Optional display name | 1–80 chars if provided; trim whitespace; no HTML interpretation | P0 |
| CNS-06 | Progress summary | Step 1 of 5; next step clear | P0 |
| CNS-07 | Continue / Cancel | Continue to UI-04; Cancel to previous safe route | P0 |
| CNS-08 | Help text | Explains SKILL output and compatibility | P0 |

## 5. Selection rules
- Default `builderType=frontend`, `startMode=blank`, `targetAgent=antigravity` only when profile exists and is enabled.
- Selecting preset records `presetId`; actual preset selection/confirmation occurs in UI-06, not a hidden mutation here.
- No backend project record is created merely by opening UI-03 or clicking a card. Draft creation occurs when required metadata is confirmed in UI-04; retain step data locally until then.
- If target profile is disabled/unavailable, Continue is blocked with actionable explanation; never claim the exported skill is runtime-compatible merely from selection.
- Browser Back restores prior selections. Cancel clears uncommitted wizard state after confirmation only if meaningful data was entered.

## 6. Flow
`Dashboard/UI-02 → UI-03 → UI-04 Skill Metadata → UI-06 Design DNA Library → UI-07 Editor → UI-08 Guided Wizard → UI-09 Instructions → UI-10 Validate → UI-11 Export`.

**Boundary:** UI-03 chooses entry context including builder mode (UI-05 merged here). In M1, Guided is the only enabled mode. Visual and AI-Assisted are explicitly gated to M2 and M4.

## 7. Responsive layout
- Desktop ≥1280px: centered content max-width 860px; builder and starting-point cards in two columns where appropriate; footer buttons right aligned.
- Tablet 768–1279px: 2-column cards only if space allows, otherwise stack.
- Mobile <768px: all cards single column, sticky bottom actions only if they do not cover content, primary action full width.
- At 320px: no page-level overflow, 44px touch targets where feasible, clear focus order.

## 8. States and recovery
| State | Expected UI |
|---|---|
| Initial | Frontend, Blank, Antigravity selected; Continue enabled if profile available |
| Presets loading | Skeleton in preset summary; preserve selection |
| No presets | Explain and offer Start from Scratch |
| Profile unavailable | Disable Continue; show reason and retry/contact action |
| Invalid name | Inline message; keep entered text |
| Navigation away | Warn only when meaningful unsaved selections/name exist |
| Network unavailable | Allow local step configuration; block server-dependent continuation with clear message |
| Duplicate display name | Allow display name reuse; unique slug resolved in UI-04 with validation |

## 9. Accessibility
- Radio cards implemented as native radio inputs or proper radiogroup with keyboard behavior; never clickable div alone.
- Disabled builder cards have visible `Coming Later` labels and explanatory text; no misleading keyboard activation.
- Form labels and helper text are programmatically associated; errors announced via `aria-describedby`.
- H1 is unique; progress has accessible text; buttons have explicit names.
- Focus returns to the invalid control on submission failure; contrast follows Global Design System.

## 10. Data contract (proposal)
```ts
type CreateSkillStep = {
  builderType: 'frontend';
  builderMode: 'guided';
  startMode: 'blank' | 'preset';
  targetAgent: 'antigravity';
  displayName?: string;
  presetId?: string;
};
```
- Store step state in wizard context/session-safe draft; avoid persistent secrets.
- UI-04 will validate and persist canonical project metadata; generated slug must be lowercase kebab-case and unique per relevant scope.
- `GET /api/target-profiles` and `GET /api/design-dna/presets` are **proposed**, not implemented. Validate actual availability server-side.

## 11. Requirement traceability
| Requirement | UI element | Test |
|---|---|---|
| FR-001 | Create entry and Continue | CNS-TC-01,02 |
| FR-003 | Builder category | CNS-TC-03 |
| FR-004 | Target agent | CNS-TC-04 |
| FR-011–012 | Preset starting point | CNS-TC-05 |
| FR-126 | Input/schema validation | CNS-TC-06 |
| NFR-004/005 | Responsive/accessibility | CNS-TC-07 |
| UJ-001 | Guided creation flow | CNS-TC-08 |

## 12. Acceptance criteria
1. **CNS-TC-01:** Opening UI-03 does not create a project record.
2. **CNS-TC-02:** Continue with valid selection opens UI-04 and preserves selected values.
3. **CNS-TC-03:** Testing and Documentation builder cards cannot be activated in M1.
4. **CNS-TC-04:** Only enabled target profiles selectable; disabled profile blocks Continue.
5. **CNS-TC-05:** Selecting preset records intended mode; actual preset chosen in UI-06.
6. **CNS-TC-06:** Optional display name validates length and whitespace; no script injection rendered.
7. **CNS-TC-07:** Keyboard and 320/375/768/1024/1440px layouts work without overflow.
8. **CNS-TC-08:** Cancel/back behavior preserves or discards state explicitly; no accidental duplicates.

## 13. Google Stitch prompt (draft, UI-03)
Design a high-fidelity responsive **Create New Skill** page for **Frontend Skill Builder** in Modern Enterprise Studio style. Use Inter, canvas `#F7F9FC`, white surface, primary blue `#1D4ED8`, subtle borders, 10–16px radius, 248px sidebar and 64px topbar. Show breadcrumb `Dashboard / Create Skill`, page title, `Step 1 of 5`, builder-type selection with **Frontend Skill Builder** enabled and **Testing / Documentation** clearly disabled as future, starting-point radio cards `Start from Scratch` and `Use Design DNA Preset`, a target agent selector set to Google Antigravity with compatibility helper text, optional display name field, a builder mode selector (Guided enabled; Visual M2 and AI-Assisted M4 disabled), Cancel and prominent `Continue to Skill Details`. Avoid active AI/Visual/Import actions in M1. Include desktop, tablet, mobile and focus/error states. This is a creation entry screen, not a full metadata editor or code editor.

## 14. Open decisions
- Whether an account/login is mandatory for M1 (affects draft persistence).
- Final target agent profile identifiers and compatibility validation.
- **Diputuskan:** lima langkah (lihat UI/UX Specification §14).
