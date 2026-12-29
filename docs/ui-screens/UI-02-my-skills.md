# UI-02 — My Skills Specification

**PRD:** v1.3 | **Status:** Draft for review | **Milestone:** M1 (core), M2 (archive/duplicate/version) | **Route proposal:** `/skills`

## 1. Goal
My Skills adalah pusat inventaris proyek SKILL milik pengguna: temukan, filter, buka, dan lanjutkan draft. M1 tidak menjanjikan fitur import, archive, duplicate, atau version history yang dijadwalkan kemudian.

## 2. Page structure
- Header: H1 `My Skills`, description `Manage and continue your skill projects`, CTA `+ Create New Skill`.
- Search/filter toolbar: search by name/description, status dropdown (All/Draft/Validated/Exported), target agent dropdown, sort (Last Updated newest default, Name A–Z).
- Results count and clear filters action.
- Desktop: responsive table with columns Skill Name, Category, Target Agent, Status, Last Updated, Actions. Tablet/mobile: stacked project cards.
- Pagination: 20 per page default; show Next/Previous and count; reset to page 1 on filter change.
- Empty states: no projects vs no search matches, with distinct messages.

## 3. Functional components
| ID | Component | Behavior | Priority |
|---|---|---|---|
| MS-01 | Page header | Title, helper copy, Create Skill CTA | P0 |
| MS-02 | Search | Debounced 300ms, case-insensitive; clear control | P0 |
| MS-03 | Status filter | All/Draft/Validated/Exported | P0 |
| MS-04 | Target agent filter | Options from accessible projects, no fabricated agent support | P1 |
| MS-05 | Sort | Updated descending default, name ascending | P0 |
| MS-06 | Project list | Name, description excerpt, category, agent, status, timestamp | P0 |
| MS-07 | Open action | Navigate to project detail/editor after access check | P0 |
| MS-08 | Overflow actions | Duplicate, Archive, Version History | P1/M2; hidden until ready |
| MS-09 | Pagination | 20/page, bounded server query | P0 |
| MS-10 | Empty/error states | Create CTA, Clear Filters, Retry | P0 |

## 4. State model and status rules
- Current project status is one of `draft`, `validated`, `exported`, `archived` (proposal; database v1.4 to confirm).
- `validated` refers to a valid latest snapshot; editing a validated project creates a draft without overwriting prior snapshot.
- Archived excluded by default. Archive filter/action introduced M2; avoid displaying an unavailable filter in M1.
- Status badges use both text and color; no icon-only indication.

## 5. Navigation and interactions
| Trigger | Destination/response |
|---|---|
| Create New Skill | `/skills/new` (UI-03) |
| Click project name or Open | `/skills/{id}` proposed, server authorization required |
| Click status chip | Filter list by that status (optional enhancement) |
| Search/filter/sort | Update URL query parameters to preserve shareable state; reset page |
| Clear filters | Restore All + default sort |
| Duplicate (M2) | Confirmation, create copy with unique name |
| Archive (M2) | Confirm; remove from active list; undo where feasible |

Proposed URL: `/skills?q=login&status=draft&agent=antigravity&sort=updated_desc&page=1`. Query inputs must be validated and bounded on server.

## 6. Data contract (proposal)
```ts
type SkillListItem = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  targetAgent: string;
  status: 'draft' | 'validated' | 'exported' | 'archived';
  updatedAt: string;
};
type SkillsListResponse = {
  items: SkillListItem[];
  total: number;
  page: number;
  pageSize: number;
};
```
Proposed endpoint: `GET /api/skills?q=&status=&agent=&sort=&page=&pageSize=20`. Must be authenticated and scoped to authorized projects; allowlist sort values; cap page size at 100; use stable secondary sort by ID.

## 7. Responsive layout
- Desktop ≥1280px: full table, controls inline where space allows.
- Tablet 768–1279px: filters wrap, hide secondary table columns if needed with details available in row expansion.
- Mobile <768px: project cards, search full width, filters as accessible controls, action button clearly visible.
- 320px: no page-level horizontal overflow; pagination usable and 44px tap targets where feasible.

## 8. States and errors
| State | UI |
|---|---|
| No projects | `No skills yet` + explanation + Create First Skill |
| No matches | `No matching skills` + Clear Filters |
| Loading | List/card skeleton; preserve current filters |
| API failure | Inline retry, no stale counts presented as current |
| Offline | Cached list only if labeled `Last synced`; creation/open actions may be limited |
| Unauthorized project | Access denied without leaking project data |
| Invalid URL query | Normalize to safe defaults, never crash |
| Long content | Ellipsis with accessible full label; actions remain reachable |

## 9. Accessibility
- Single H1; search has visible label; status and sort controls labeled.
- Desktop uses semantic table with headers; mobile cards use semantic list.
- Keyboard focus remains predictable after filtering and pagination; results count announced politely.
- Dropdown/overflow menus accessible via keyboard and Escape; destructive actions require confirmation.
- Dates use `<time datetime>` and locale formatting; never rely on color alone.

## 10. Traceability
| Requirement | UI element | Test |
|---|---|---|
| FR-001 | Create CTA | MS-TC-01 |
| FR-005 | Project persistence/list | MS-TC-02 |
| FR-009 | Search/filter/sort | MS-TC-03,04 |
| FR-006–008 | Duplicate/archive/history (M2) | MS-TC-08 |
| NFR-004/005 | Responsive/accessibility | MS-TC-06 |
| UX-007 | Resume project | MS-TC-05 |

## 11. Acceptance tests
1. **MS-TC-01:** Create CTA opens UI-03.
2. **MS-TC-02:** Projects returned are user-authorized; newest first, stable ordering.
3. **MS-TC-03:** Search by name/description and status filter return correct results.
4. **MS-TC-04:** URL query and pagination reflect filters; invalid values normalize safely.
5. **MS-TC-05:** Open existing draft resumes saved configuration.
6. **MS-TC-06:** Test keyboard, 320/375/768/1024/1440px; no page overflow.
7. **MS-TC-07:** Empty, no-results, API failure, and offline states are distinguishable.
8. **MS-TC-08:** M2 actions are unavailable in M1; when implemented, archive/duplicate require proper confirmation and permissions.

## 12. Open decisions
- **Diputuskan:** M1 satu pengguna tanpa login.
- Final project detail route and state transitions after database schema.
- Whether target agent filter belongs in M1 (recommended P1).
- Whether archived projects get a dedicated tab in M2 (recommended yes).
