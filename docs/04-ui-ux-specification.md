# UI/UX Specification v1.3 — Application Shell

**Status:** Draft for review | **Scope:** Shared application chrome, navigation, workspace scaffolding | **Milestone:** M1 shell, M2 editor enhancements

## 1. Purpose and boundaries
Application Shell provides persistent navigation, project context, global actions, and responsive layout for Frontend Skill Builder. It does not define individual screen content or user-created Design DNA. The shell must support future Testing and Documentation builders without displaying unavailable features as usable.

## 2. Shell regions
| Region | Desktop | Purpose |
|---|---|---|
| Left sidebar | 248px expanded; 72px collapsed (M2) | Brand, primary navigation, contextual project access |
| Top bar | 64px height | Breadcrumbs, project switcher/context, save status, user/settings |
| Main content | Flexible, min-width 0 | Route content, max-width as appropriate |
| Contextual action bar | Inside page header, not global top bar | Create/Generate/Validate/Export according to permissions and status |
| Feedback layer | Toast + inline status + dialog | Action outcomes, unsaved changes, confirmation |

Desktop breakpoint: ≥1280px. Tablet: 768–1279px; sidebar collapsed or drawer. Mobile: <768px; top bar + accessible navigation drawer. Support 320px minimum without page-level horizontal scrolling. Values are design proposals pending UI prototype.

## 3. Primary navigation
| Order | Label | Suggested route | Availability | Notes |
|---|---|---|---|---|
| 1 | Dashboard | `/dashboard` | M1 | Overview and recent projects |
| 2 | My Skills | `/skills` | M1 | All, draft, archived (archive action M2) |
| 3 | Create Skill | `/skills/new` | M1 | Guided mode active; Visual/AI shown as future only if clearly disabled |
| 4 | Design DNA | `/design-dna` | M1 | Presets and own systems |
| 5 | Templates | `/templates` | M3 | Hidden until available, or visibly labeled Coming Soon |
| 6 | Validation Center | `/validation` | M1 | Validation reports, current project context |
| 7 | Settings | `/settings` | M1 basic | Profile and preferences; AI provider M4 |

Use route names as proposed contracts, not already implemented endpoints. Preserve stable route IDs as new builder modules are introduced. On mobile, close drawer after successful navigation and restore focus to the page heading.

## 4. Sidebar behavior
- Header: product name/logo, optional compact mark on collapse.
- Active route: left accent bar + tinted background + visible text; never color alone.
- Group: Workspace (Dashboard, My Skills, Create), Resources (Design DNA, Templates), Utilities (Validation, Settings).
- Expanded/collapsed preference persists per user (M2); collapse control has accessible label.
- Long labels truncate with accessible full name; do not rely solely on tooltip.
- Mobile drawer uses backdrop, focus trap, Escape close, close button, and focus return.

## 5. Top bar and project context
- Left: drawer/sidebar toggle, breadcrumb, current screen heading.
- Center/near heading: current project selector when inside a project; display project name and status.
- Right: save indicator (`Unsaved`, `Saving`, `Saved`, `Failed`), help, user menu; theme toggle M2.
- Breadcrumb examples: `My Skills / Modern Frontend Designer / Design DNA` and `My Skills / Modern Frontend Designer / Validation`.
- Do not place Export globally on routes without a project. Place project actions in the page-level action bar.

## 6. Page layout templates
| Template | Screens | Content |
|---|---|---|
| Overview | UI-01 Dashboard | Header + KPI summary + recent projects + quick actions |
| Collection | UI-02, UI-06 | Search/filter + cards/table + empty state |
| Wizard | UI-03, UI-04, UI-08 | Stepper 5 langkah + form + kontrol Back/Next |
| Editor | UI-07, UI-09 | Main editor + contextual preview/inspector |
| Results | UI-10–11 | Validation report / export summary |
| Visual workspace (M2) | UI-12–16 | Library + canvas + inspector; mobile tabs |

For M1, form fields should not exceed 720px (selection-card pages such as UI-03 may use 860px), readable document content 860px, and clear page heading. On small screens, sticky action bars must not cover form content.

## 7. Navigation and state rules
- On route change with unsaved changes, show confirmation: Stay / Leave without saving; if possible offer Save & Leave.
- Autosave debounce 1–2s; preserve local draft on network error and expose Retry.
- Browser Back/Forward should restore route and safe form state.
- Switching project while dirty triggers the same unsaved-change guard.
- Save status reflects persisted server acknowledgement, not just local state.
- If user lacks access to project, show explicit 403-style state without exposing content.
- Unavailable features must not appear functional; use feature gates by milestone.

## 8. Global actions and permission matrix
| Action | No project | Draft project | Validated snapshot | Notes |
|---|---|---|---|---|
| Create | Available | Available | Available | Opens wizard |
| Save | Not shown | Available | Creates/updates draft | Never overwrite exported snapshot |
| Generate | Not shown | Available if metadata/DNA valid | Regeneration creates draft | Preserve user instructions |
| Validate | Not shown | Available | Available | Revalidate changed draft |
| Export | Not shown | Disabled until valid | Available | Export exact validated snapshot |
| Delete/archive | Project list context | Confirmation required | Confirmation required | M2, respect permissions |

Authentication/roles are pending database and authorization design; UI must not substitute for server-side permission checks.

## 9. Feedback and failure states
- Toast: noncritical confirmation (e.g., Saved). Inline alert: validation, conflict, failed save.
- Empty state: explanatory title + one clear action, e.g., `Belum ada SKILL` / `Create New Skill`.
- Loading: skeleton for page content, button-level spinner for actions; no indefinite spinner without explanation.
- Offline: persistent banner + local draft preserved; no false `Saved` indicator.
- Session expired: preserve safe local draft and guide user to reauthenticate.
- Conflict: compare local/server timestamp and allow reload or save as copy; never silently overwrite.

## 10. Accessibility and keyboard interactions
- Provide skip-to-content link; semantic `nav`, `header`, `main`, one H1 per screen.
- Visible focus ring; logical tab order; no keyboard trap outside modal/drawer.
- Navigation active state uses `aria-current="page"`.
- Save status and validation updates announced via restrained `aria-live` region.
- Menu buttons use `aria-expanded` and `aria-controls`; dialogs return focus on close.
- Target WCAG 2.2 AA; test at 200% zoom and 320px viewport.

## 11. Design tokens and implementation guidance
Use `05-design-system.md` as source for colors, typography, spacing, radius and motion. Suggested Next.js App Router composition:

```text
app/(workspace)/layout.tsx
components/shell/app-shell.tsx
components/shell/sidebar.tsx
components/shell/topbar.tsx
components/shell/breadcrumbs.tsx
components/shell/project-switcher.tsx
components/shell/save-status.tsx
components/shell/mobile-drawer.tsx
```

Names are proposed implementation structure. Keep shell layout independent from builder-specific panels. Prefer semantic routes and a centralized navigation configuration with `featureFlag`, `label`, `href`, `icon`, and `requiredPermission`.

## 12. Traceability and acceptance
| ID | Scenario | Related requirements | Acceptance |
|---|---|---|---|
| AS-001 | Navigate Dashboard → My Skills → Create | UI-01–03, FR-001 | Active item and breadcrumb correct |
| AS-002 | Save project and navigate away | FR-005, FR-123 | Status accurately reflects persistence |
| AS-003 | Leave dirty editor | FR-123 | Confirmation; no silent loss |
| AS-004 | View at 320px | NFR-004 | No page-level overflow, drawer usable |
| AS-005 | Keyboard-only navigation | NFR-005 | All shell controls reachable and labeled |
| AS-006 | Export from validated snapshot | FR-119, UJ-005 | Export available only for valid snapshot |
| AS-007 | Failed save/offline | UJ recovery | Draft retained, retry visible |
| AS-008 | Future feature gated | Milestones M2–M4 | No misleading active navigation |

## 13. Open questions
1. **Decided:** M1 is single-user without login.
2. Should sidebar collapse and dark mode ship in M1 or M2? Recommendation: M2.
3. Is the project selector global or shown only within project routes? Recommendation: contextual.
4. **Decided:** future builders are shown disabled with a `Future` label (UI-01, UI-03).

## Next specification
UI-01 Dashboard (content, states, responsive layout, interaction details) followed by UI-02 through UI-11.

## 14. Create-flow stepper
| Step | Label | Screens |
|---|---|---|
| 1 | Create | UI-03 |
| 2 | Details | UI-04 |
| 3 | Design DNA | UI-06, UI-07 |
| 4 | Rules | UI-08 |
| 5 | Review & Export | UI-09, UI-10, UI-11 |

Screens inside the flow show `Step N of 5`, a Back action and breadcrumb `Dashboard / Create Skill / …`. Sub-sections inside UI-08 are tabs and are not numbered as "steps". UI-06/07 opened from the sidebar show breadcrumb `Resources / Design DNA` and no stepper.
