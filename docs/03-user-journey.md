# 03 — User Journey & Information Architecture (PRD v1.2)

**Status:** Draft terkonsolidasi

## Personas
A: Beginner Skill Creator (wizard/templates); B: Frontend Developer (tokens/manual editor); C: AI Coding Agent User (reusable, compatible skill). Persona C prioritas MVP.

## Builder modes
Guided, Visual, AI-Assisted menggunakan **satu canonical configuration schema**. M1 hanya Guided; Visual M2; AI M4.

## End-to-end journey
Dashboard → Create (termasuk pilih mode) → Details → Design DNA → Rules → Generate → Refine → Validate → Export → Iterate. Preview visual mulai M2. Tahapan visual dan AI tersedia sesuai milestone.

## Journeys
### UJ-001: Guided Creation (M1)
Create (jenis builder, titik awal, mode, target) → metadata (proyek disimpan di sini) → Design DNA (new/preset/reuse) → rules → generate → review instruksi → validate → export. Wizard tanpa AI; navigasi back mempertahankan data.

### UJ-002: Visual Creation (M2)
Open project → Visual Builder → template → Design DNA → components/properties → live preview → save → generate → validate → export. Three-panel editor: library, canvas, properties.

### UJ-003: AI-Assisted Creation (M4)
Prompt → structured proposal → schema validation → change review (apply all/selected/reject/regenerate) → preview → generate. AI tidak menimpa data tanpa persetujuan.

### UJ-004: Import & Refine (M3/M4)
Upload SKILL.md/ZIP/token JSON → safe parse → metadata + mapping → review unmapped instructions → draft → refine → validate → export. Preserve unmapped content.

### UJ-005: Validation & Export (M1)
Check metadata, structure, configuration, references, compatibility → error/warning/info → repair → revalidate → export snapshot.

### UJ-006: Versioning & Iteration (M2)
Open version history → compare snapshots → restore/copy → validate → export. States: draft, validated, exported, archived.

## Navigation
- Dashboard: Overview, Recent Projects
- My Skills: All, Drafts, Archived
- Create Skill: Guided, Visual, AI-Assisted (gated by milestone)
- Design DNA: Presets, My Design Systems
- Templates: Login, Dashboard, Components
- Validation Center: Reports, History
- Settings: Profile, AI Providers, Export Profiles

## UI screen inventory

| UI | Screen | Milestone |
|---|---|---|
| UI-01 | Dashboard | M1 |
| UI-02 | My Skills | M1 |
| UI-03 | Create New Skill | M1 |
| UI-04 | Skill Metadata | M1 |
| UI-05 | Builder Mode Selection (digabung ke UI-03) | — |
| UI-06 | Design DNA Library | M1 |
| UI-07 | Design DNA Editor | M1 |
| UI-08 | Guided Builder Wizard | M1 |
| UI-09 | Skill Instruction Editor | M1 |
| UI-10 | Validation Center | M1 |
| UI-11 | Export Skill | M1 |
| UI-12 | Visual Builder Workspace | M2 |
| UI-13 | Authentication UI Designer | M2 |
| UI-14 | Layout Designer | M2 |
| UI-15 | Component Designer | M2 |
| UI-16 | Responsive Preview | M2 |
| UI-17 | Version History | M2 |
| UI-18 | Animation Designer | M3 |
| UI-19 | Embedded Content Designer | M3 |
| UI-20 | Template Library | M3 |
| UI-21 | Import Skill | M3 |
| UI-22 | AI Skill Generator | M4 |
| UI-23 | AI Change Review | M4 |
| UI-24 | AI Refinement Chat | M4 |
| UI-25 | AI Provider Settings | M4 |

## UI flows
- MVP: UI-01 → UI-03 → UI-04 → UI-06 → UI-07 (bila membuat/mengubah DNA) → UI-08 → UI-09 → UI-10 → UI-11.
- Indikator langkah: 1 Create (UI-03), 2 Details (UI-04), 3 Design DNA (UI-06/07), 4 Rules (UI-08), 5 Review & Export (UI-09/10/11).
- Visual: UI-01 → UI-02 → UI-12 → UI-13/14/15 → UI-16 → UI-09 → UI-10 → UI-11.
- AI: UI-01 → UI-03 → UI-22 → UI-23 → UI-12 → UI-09 → UI-10 → UI-11.

## State and recovery
- UI state: panel/tab/viewport client-side. Draft: local + autosave; persisted: database.
- Autosave debounce 1–2 s; show Saving/Saved/Failed; retain unsaved local changes.
- Warn before navigating away with unsaved edits; detect multi-session conflicts.
- Offline/save failure: keep draft and retry; AI/preview/export failure: retain prior state; incompatible import: preserve unmapped content.

## UX acceptance targets

| ID | Target |
|---|---|
| UX-001 | Guided Builder tanpa menulis YAML |
| UX-002 | Project + DNA dasar ≤10 menit dalam usability test |
| UX-003 | Ubah warna di Visual Builder ≤3 interaksi utama |
| UX-004 | Perubahan sederhana terlihat ≤300 ms dalam kondisi uji |
| UX-005 | Validation error menunjuk field terkait |
| UX-006 | Ekspor SKILL valid ≤2 langkah setelah validasi |
| UX-007 | Resume draft tanpa kehilangan konfigurasi |
| UX-008 | Reject AI changes mempertahankan konfigurasi awal |

## UX decisions
- Satu workspace untuk tiga mode.
- Design DNA reusable, independen dan versioned; perubahan preset tidak mengubah ekspor lama.
- Design Preview terpisah dari Skill Preview (`SKILL.md` + references).
- Export berdasarkan snapshot tervalidasi, bukan draft yang masih berubah.
