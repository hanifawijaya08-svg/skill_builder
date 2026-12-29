# Google Stitch Master Prompt — UI-01 Dashboard

**Purpose:** Generate a high-fidelity responsive UI mockup for the Dashboard of Frontend Skill Builder. **Status:** Design prompt only; not a production implementation or sample of real user data.

## Copy-ready prompt (English)

Design a premium, professional, high-fidelity **Dashboard** for a SaaS web application named **Frontend Skill Builder**, a platform for creating, validating, and exporting reusable AI coding-agent SKILL packages. This is the first screen of a larger modular product that will eventually include Testing and Documentation Skill Builders, but those future builders are not active.

**Visual language:** Modern Enterprise Studio, clean, refined, highly legible, practical developer productivity aesthetic. Use Inter or equivalent sans-serif. Light theme first: app canvas `#F7F9FC`, cards `#FFFFFF`, primary text `#14243A`, secondary text `#53657D`, primary blue `#1D4ED8`, subtle border `#CBD5E1`. Rounded corners 10–16px, 4px spacing scale, restrained shadows, clear typography hierarchy. Avoid excessive gradients, glassmorphism, decorative illustrations, and busy charts.

**Application shell:** A persistent left sidebar 248px wide on desktop, with compact brand mark and product name at top. Navigation groups: Workspace (Dashboard active, My Skills, Create Skill), Resources (Design DNA), Utilities (Validation Center, Settings). Do not show Templates as active because it belongs to a future milestone. Active Dashboard nav item has a pale-blue background, blue accent indicator, icon and readable label. A 64px top bar includes breadcrumb `Workspace / Dashboard`, an optional Help icon, and a user avatar/menu. Do not invent user identity. Use a content area with generous 24–32px padding.

**Dashboard content:**
1. Header with prominent title `Dashboard`, supporting text `Create, manage, and refine your AI Skills`, and a blue primary button `+ Create New Skill` aligned right on desktop.
2. Four equally sized summary cards: `Total Skills`, `Drafts`, `Validated`, `Exported`. Each has a small purposeful icon, large numeric placeholder, and brief label. Use sample values only as clearly fictional mockup content, never imply live data.
3. Main content two-column section: wider `Recent Skills` card on the left (roughly 2/3) and `Quick Actions` card on the right (roughly 1/3). Recent Skills shows up to five fictional sample project rows with name, concise description, status badge, target agent label (always `Google Antigravity`, the only supported target), last updated text, and `Open` action. Include `View All Skills` link. Quick Actions lists `Create New Skill`, `My Skills`, `Manage Design DNA`, `Validation Center` with concise descriptions and consistent icons.
4. A compact `Builder Availability` section below: `Guided Frontend Skill Builder — Available (M1)`, `Visual Design Builder — Planned (M2)`, `Advanced Visual Features — Planned (M3)`, `AI-Assisted Builder — Planned (M4)`. Planned features are visibly noninteractive, not bright active CTA buttons. Testing Skill Builder and Documentation Skill Builder may appear as subtle roadmap text, not available tools.
5. Provide a separate **first-use empty state variant** with no fake projects: zero metric counts, `Create Your First Skill` CTA, and simple 3-step guidance `Create Skill → Configure Design DNA → Generate & Export`.

**Responsiveness:** Show desktop 1440px, tablet 768px, and mobile 375px variants. Desktop KPI grid is four columns; tablet two columns; mobile one column. On mobile the sidebar becomes a navigation drawer, project rows become stacked cards, and the primary CTA remains easy to tap. No page-level horizontal overflow at 320px.

**Interaction and accessibility states:** Include clear hover/focus styles, text-based status badges, loading skeleton concept, error/retry state, and accessible contrast. Respect reduced motion. Use meaningful iconography and consistent spacing. No charts, no AI chat window, no code editor, no login form, and no active future features on this screen.

**Deliverable:** A polished design system-consistent Dashboard screen and an empty-state variant. Keep labels accurate and components practical for Next.js + Tailwind CSS implementation. The goal is an elegant, usable, production-oriented workspace, not a marketing landing page.

## Review checklist
- [ ] Sidebar, top bar, Dashboard CTA present and aligned.
- [ ] Four metric cards and five-or-fewer Recent Skills entries.
- [ ] Quick Actions and future milestone availability clearly separated.
- [ ] Empty state is distinct from populated state.
- [ ] Desktop/tablet/mobile variants follow the same design system.
- [ ] No unsupported M2–M4 feature appears active.
- [ ] Contrast, typography, and touch targets reviewed.
