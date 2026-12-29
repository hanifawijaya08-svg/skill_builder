# UI-01 — Dashboard Specification

**PRD:** v1.3, UI screen 01 | **Status:** Draft for review | **Milestone:** M1 | **Route proposal:** `/dashboard` | **Persona utama:** AI Coding Agent User

## 1. Goal & scope
Dashboard adalah landing page setelah akses workspace, memberikan ringkasan SKILL dan jalur cepat untuk membuat atau melanjutkan proyek. Pada M1 hanya tampilkan data nyata dari proyek yang dapat diakses pengguna. Tidak ada AI generation, visual preview, atau version history interaktif sebelum milestone terkait.

### Jobs to be done
- Membuat SKILL baru tanpa mencari menu.
- Melanjutkan draft terakhir.
- Melihat proyek yang membutuhkan validasi atau perbaikan.
- Membuka Design DNA dan proyek terbaru.
- Memahami fitur yang tersedia saat ini.

## 2. Information hierarchy
1. Header: `Dashboard` + ringkasan singkat + CTA `Create New Skill`.
2. Summary cards: Total Skills, Drafts, Validated, Exported (jumlah unik proyek berdasarkan status terkini; definisi di bawah).
3. Recent Skills: maksimal 5 proyek, urut `updated_at DESC`.
4. Quick Actions: Create Skill, Open My Skills, Manage Design DNA, Validation Center.
5. Recent Activity: maksimal 5 event nyata jika audit/activity tersedia; **tidak tampil pada M1** jika backend belum menyimpan event.
6. Builder Availability: Frontend available (M1 Guided), Visual M2, Advanced M3, AI M4; Testing/Documentation ditandai roadmap, bukan tombol aktif.

## 3. Desktop layout
Gunakan Application Shell di `docs/04-ui-ux-specification.md` dan tokens `docs/05-design-system.md`.
- Sidebar 248px, topbar 64px; main container padding 24–32px.
- Header satu baris dengan CTA di kanan (wrap pada lebar terbatas).
- KPI cards grid 4 kolom pada ≥1280px; 2 kolom pada tablet; 1 kolom pada mobile.
- Content grid desktop: Recent Skills sekitar 2/3, Quick Actions sekitar 1/3.
- Builder Availability sebagai section penuh di bawahnya; Recent Activity opsional M2.
- Kartu menggunakan surface putih/light atau dark surface, radius 10–16px, border halus.

## 4. Component specification
| ID | Component | Data / behavior | M1 |
|---|---|---|---|
| DSH-01 | Page header | `Dashboard`, description, `Create New Skill` | Required |
| DSH-02 | Summary cards | Counts by latest project state; each card links to filtered My Skills | Required |
| DSH-03 | Recent Skills | Name, description excerpt, status, updated date, target agent, `Open` | Required |
| DSH-04 | Quick Actions | Create, My Skills, Design DNA, Validation | Required |
| DSH-05 | Builder Availability | Milestone label and availability; future entries noninteractive | Required |
| DSH-06 | Recent Activity | Actual events with timestamp and target; no synthetic events | Deferred M2 |
| DSH-07 | Help / Getting Started | Three-step starter: create → DNA → generate/validate/export | Required for empty state |

### Metric definitions
- **Total Skills:** count of non-deleted projects visible to user.
- **Drafts:** projects with current state `draft`.
- **Validated:** projects with current state `validated` and a valid latest snapshot.
- **Exported:** projects whose current state is `exported`; do not double-count across status cards.
- Archived projects excluded from headline counts by default; show filter in My Skills when supported.
- If state model is not implemented, do not fabricate counts; display unavailable state and log requirement gap.

### Recent Skills row/card
- Target agent hanya menampilkan profil yang didukung (M1: Google Antigravity), termasuk pada data contoh mockup.
- Name (click opens project), short description (truncate visually; full accessible text), status badge with label, target agent, last modified timestamp in user's locale.
- Actions: `Open` primary, overflow menu only for implemented actions. `Validate` shortcut may appear for draft when valid prerequisites exist.
- Ordering: most recently updated; tie-break by stable project ID. No hardcoded demo records in production.

## 5. Navigation & interactions
| Action | Destination | Conditions |
|---|---|---|
| Create New Skill | `/skills/new` | Always available to authorized user |
| View All Skills | `/skills` | Always available |
| Click metric card | `/skills?status={status}` | Status filter supported; Total uses `/skills` |
| Open recent project | `/skills/{id}` (proposed) | Access check server-side |
| Manage Design DNA | `/design-dna` | Available M1 |
| Validation Center | `/validation` | Available M1; project context selectable |
| Future builder tile | None | Disabled with milestone label, no misleading CTA |

All routes are proposed. Use navigation config in shell rather than duplicating route strings in components.

## 6. States and recovery
| State | Expected UI |
|---|---|
| First use, no projects | Friendly empty state with `Create Your First Skill` and 3-step guide; metric cards show 0 |
| Loading | Skeleton for cards and list; CTA remains available |
| Data error | Inline error with `Retry`; never show invented counts |
| Offline | Persistent offline banner; cached data may show with `Last synced` indicator |
| No recent projects but existing archived | Explain filtered scope and link to My Skills |
| Permission denied | Access message without project details |
| Long project names | Truncate visually without clipping actions; full name available to assistive tech |
| Many projects | Only five recent, link to My Skills; no unbounded list |

## 7. Responsive behavior
- ≥1280px: four KPI columns; recent/quick actions 2:1.
- 768–1279px: two KPI columns; content sections stack when narrow.
- <768px: one KPI column; CTA full width where appropriate; project list becomes stacked cards; drawer navigation.
- At 320px: no page-level overflow, 44px touch targets when feasible, text wraps, section actions accessible.

## 8. Accessibility & UX
- Single H1; sections use H2; semantic list for recent projects.
- Cards that navigate are keyboard reachable and have descriptive accessible names.
- Status conveyed by text + color/icon; ensure contrast per Global Design System.
- Loading and errors announced politely; avoid announcing every count repeatedly.
- Dates use semantic `<time datetime>`; localized visible format.
- No autoplay animations; respect reduced motion.

## 9. Data contract (proposal, not implemented)
```ts
type SkillStatus = 'draft' | 'validated' | 'exported' | 'archived';
type DashboardSummary = {
  total: number;
  draft: number;
  validated: number;
  exported: number;
  lastSyncedAt: string | null;
};
type RecentSkill = {
  id: string;
  name: string;
  description: string | null;
  status: SkillStatus;
  targetAgent: string;
  updatedAt: string;
};
type DashboardPayload = {
  summary: DashboardSummary;
  recentSkills: RecentSkill[]; // max 5
};
```
- Proposed endpoint: `GET /api/dashboard` (authenticated, user-scoped, server-authorized).
- Compute counts on server using consistent filters; never trust client-supplied user ID.
- For M1, activity feed is omitted unless event storage is implemented.

## 10. Traceability
| Screen element | Requirements / journey | Acceptance ID |
|---|---|---|
| Create CTA | FR-001, UJ-001 | DSH-TC-01 |
| Summary cards | FR-005, FR-009 | DSH-TC-02 |
| Recent projects | FR-005, FR-009 | DSH-TC-03 |
| Design DNA shortcut | FR-011–020 | DSH-TC-04 |
| Validation shortcut | FR-111–119, UJ-005 | DSH-TC-05 |
| Responsive shell | NFR-004, UX-001 | DSH-TC-06 |
| Error/offline states | NFR-007, UJ recovery | DSH-TC-07 |
| Future feature gates | Milestone M2–M4 | DSH-TC-08 |

## 11. Acceptance criteria / test scenarios
1. **DSH-TC-01:** Click Create → opens Create Skill, no unintended draft created until submission.
2. **DSH-TC-02:** Seed 4 projects with distinct current statuses → each count matches server scope and total equals sum; archived excluded.
3. **DSH-TC-03:** Seed 7 projects → display 5 most recently updated in stable order; Open checks access.
4. **DSH-TC-04:** Design DNA shortcut navigates to UI-06.
5. **DSH-TC-05:** Validation shortcut navigates to UI-10; no fake report shown.
6. **DSH-TC-06:** Test 320, 375, 768, 1024, 1440px and keyboard-only navigation; no page overflow.
7. **DSH-TC-07:** Simulate API failure/offline → clear retry/last-sync state, no fabricated data.
8. **DSH-TC-08:** M2–M4 controls do not invoke unavailable routes.

## 12. Google Stitch screen prompt (draft)
Design a high-fidelity responsive **Dashboard screen** for a professional SaaS tool named **Frontend Skill Builder**. Use the **Modern Enterprise Studio** design language: Inter typography, blue primary `#1D4ED8`, soft canvas `#F7F9FC`, white cards, subtle borders, 10–16px radii, generous spacing, restrained motion. Create a persistent left sidebar (248px) with Dashboard, My Skills, Create Skill, Design DNA, Validation Center, Settings; a 64px top bar with breadcrumb and user menu. Main content: page title Dashboard, prominent Create New Skill button, four status summary cards (Total Skills, Drafts, Validated, Exported), a Recent Skills section with project names/status/updated date and Open action, a Quick Actions panel, and a compact Builder Availability section clearly marking Visual/Advanced/AI as future milestones. Provide an empty-state variant for first-time users. Use realistic **placeholder** content only for design mockup, not as production data. Ensure desktop/tablet/mobile layouts, visible focus states, high contrast, no charts unless data warrants them, and no unsupported active features.

## 13. Open decisions
- **Diputuskan:** M1 satu pengguna tanpa login.
- Final project detail route and API shape after database schema.
- Whether status metrics include archived as separate fifth card (recommend no for M1).
- Whether Recent Activity should appear only after event logging exists (recommend yes).
