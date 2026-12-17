# OmniSocial — Locked Flow, Architecture & Navigation Map (`FLOW-MAP.md`)

> **FILES ARE THE TRUTH, NOT THE CHAT.**
> **Current baseline:** main `a4b7b44`, public Pages `r205`. The six original chunks and pre-change findings below are history, not current verdicts. All seven Phase 3–7 routers are now mounted; Voice remains disabled by default. Active gap evidence and redesign gates: [Feature Build Status](docs/product/FEATURE-BUILD-STATUS.md#current-evidence-dec-17-r205-ten-competitor-audit).
>
> Created from disk audit of `C:\Users\ASAD\Documents\Omni Social\repo` on **2026-12-17** (branch `feat/postiz-p3-p7-full-parity` at `1a1377b`, `main` at `6736e2f`).
> **Original audit status:** `APPROVED BY OWNER (2026-12-17) — Executing Chunks 1–5 + Chunk 6 (Phase 3–7 WIP safely archived on wip/postiz-p3-p7-unwired-archive @ cf7b741)`
> **OpenSpec Change:** `openspec/changes/fix-flow-map-navigation-states/`
> **Rule:** Every code change follows this locked map and OpenSpec contract. Update `FLOW-MAP.md` and `openspec/` FIRST on any scope change.

---

## 0. Problem Statement (1 Line) & Protected Locks

- **1-Line Problem**: A free-first, local-first multi-channel social media workspace where a creator or small agency can compose, preview, schedule, review with team/clients, publish (or copy honestly), track brand outreach/inbox/WhatsApp, and measure results in one place with optional self-hosted sync.
- **Protected Locks (NEVER Break / NEVER Touch During Flow Fixes)**:
  1. **Brand Identity**: 13 frozen logo/wordmark/favicon/manifest assets (`scripts/qa_approved_identity.py`).
  2. **Calendar Interior**: Preserve `#s-calendar` grid, date picker, drag/slot controls, and feed grid (`FEEDBACK.md`).
  3. **Design System**: White-first `shadcn/ui` + Geist + violet (`#6938dc` light / `#a78bfa` dark) in `DESIGN-SYSTEM.md`, `design-tokens.css`, `tools/ui/layout.css` → `shadcn.css`.
  4. **Security & Budgets**: Strict CSP (`script-src 'self'; style-src 'self'`), zero inline styles/handlers, zero external CDNs, `index.html` strictly `< 70,000` LF bytes (currently `69,688` — 312 bytes headroom).
  5. **Public Website**: `website/*` untouched unless explicitly scoped separately.
  6. **Voice & Audio**: Remains paused/opt-in per `FEEDBACK.md` until separately unpaused.

---

## Lock 1 — User Journeys (Actions Only, Start to Finish)

1. **Creator Publishing Loop**: `open tool → choose local planner or sign in → add/connect account → write post & attach media → preview per platform → pick date/timezone or slot → save to queue → inspect on calendar → copy manually or auto-publish via verified connection`
2. **Team & Client Approval Loop**: `sign in → create workspace → invite teammate via link → editor drafts & submits to review → owner/admin approves OR creates expiring client review link → client comments/approves without login → manager marks ready`
3. **Conversations & Outreach Loop**: `log brand outreach DM → track day-3 / day-7 follow-ups → log/reply to manual DMs in Inbox OR handle connected WhatsApp workspace threads (assign / human takeover / reply) → view unified contact in Contacts CRM`
4. **Growth & Measurement Loop**: `record or refresh metrics in Analytics → compare periods & export CSV/Excel/Markdown/PowerPoint → track competitors & draft counter-post → plan campaigns or build Link-in-Bio / pages in Sites & Funnels`
5. **Sync, Backup & Recovery Loop**: `configure weekday queue slots → export/import JSON backup → sign in to backend → upload/download with explicit conflict resolution`

---

## Lock 2 — Target Navigation Map (Max Depth ≤ 1 Click Desktop / ≤ 2 Clicks Mobile)

**Initial audit findings (historical; recheck against current baseline)**:
- Desktop `#nav` currently mixes 4 groups + a hidden duplicate `<button data-s="connect" hidden>` + dynamically injected `Inbox` (`app.js:1167`).
- `#s-accounts` bounces users to hidden `#s-connect` ("Manage connections" ↔ "Back to accounts") with two separate search/filter/account lists (`V-11`).
- `#overview-growth-card` duplicates 5 sidebar links inside Overview (`V-20`).

**Locked Target Tree (15 visible 1-click destinations, 0 hidden bounces, 1:1 Desktop & Mobile More parity)**:

```text
OmniSocial Workspace
├── DAILY WORK (1 click desktop / bottom nav on mobile)
│   ├── Overview          (#dashboard)   [Bottom nav 1]
│   ├── Compose           (#composer)    [Bottom nav 2]
│   ├── Queue             (#queue)       [Bottom nav 3]
│   ├── Calendar          (#calendar)    [Bottom nav 4]
│   └── Library           (#library)     [More → Daily work]
├── CONVERSATIONS & GROWTH (1 click desktop / 2 clicks mobile via More)
│   ├── Inbox             (#inbox)       [Manual DM/comment log — static in nav, no hidden injection]
│   ├── WhatsApp          (#whatsapp)    [Connected WhatsApp companion workspace]
│   ├── Outreach          (#outreach)    [Brand outreach & day-3/7 follow-ups]
│   ├── Contacts          (#contacts)    [Unified CRM contact pipeline]
│   ├── Analytics         (#analytics)   [Platform metrics, comparison, exports]
│   ├── Competitors       (#competitors) [Tracked competitors & improvement playbook]
│   ├── Campaigns & AI    (#campaigns)   [Campaign briefs, ads approval, single AI DM simulator, MCP/agents]
│   └── Sites & Funnels   (#sites)       [Pages, funnels & sole home of Link-in-Bio]
└── WORKSPACE (1 click desktop / 2 clicks mobile via More)
    ├── Accounts          (#accounts)    [Sole home for Accounts + Connections; absorbs #s-connect]
    ├── Team              (#team)        [Local assignees + online workspaces/invites/roles/audit]
    └── Settings          (#settings)    [Sign-in/sync, notifications, queue slots, JSON+CSV backup/export, danger zone]
```

**Depth Check**:
- Every primary destination: **1 click** (desktop), **1 click** (4 bottom-nav items) or **2 clicks** (More sheet) on mobile.
- Every modal/detail action (edit post, review history, direct connect dialog, add assignee): **2 clicks** max.
- Legacy `#connect` hash redirects cleanly to `#accounts` (zero broken bookmarks).

---

## Lock 3 — One Job Per Screen (Audit vs. Locked Scope)

| Screen (`section`) | Journey Served | Locked One Job (`"This screen is ONLY for ___."`) | Current Violations Found on Disk (To Fix) |
| :--- | :--- | :--- | :--- |
| `#s-entry` | Journey 1 | Choosing local browser mode vs. signing in to a synced workspace. | Clean. |
| `#s-dashboard` | Journey 1 | Seeing today's queue priorities, streak, due follow-ups, and onboarding next step. | **V-20**: `#overview-growth-card` clones 5 sidebar nav links inside Overview → **Remove**. |
| `#s-composer` | Journey 1, 2 | Writing, attaching media to, previewing, and scheduling ONE post (plus bulk drafts). | **V-01** (`#composer-add-account`), **V-02** (legacy `addUtm` prompt vs `#utm-builder-form`), **V-08** (`#p-add-employee` modal trigger) → **Keep single UTM builder; replace Add Account / Add Assignee with link-only jumps**. |
| `#s-queue` | Journey 1, 2 | Reviewing, filtering, approving, sharing with clients, and tracking delivery of queued posts. | **V-14**: Scope-preserving Review lives in `#q-chips`; the duplicate Queue-header control is removed. Calendar retains its existing navigation. |
| `#s-calendar` | Journey 1 | Visualizing and rescheduling posts on month/week calendar and 3×3 IG feed grid. | **LOCKED — preserve layout/drag/grid untouched**. |
| `#s-library` | Journey 1 | Storing reusable content assets: Ideas, Uploaded Media + Media Links, Hashtags, Prompts, Templates. | **V-10** (duplicates Link-in-Bio CRUD from `#s-sites`), **V-13** (splits Media Links from Uploaded Media), **V-18** (hosts detached Posts/Outreach CSV export/import) → **Move Link-in-Bio to Sites, move CSV to Settings, unify Media**. |
| `#s-inbox` | Journey 3 | Reading, drafting, and recording manually logged DMs and comments. | Currently injected dynamically by JS instead of static nav row → **Align cleanly with spine & counts**. |
| `#s-whatsapp` | Journey 3 | Managing connected WhatsApp companion threads, assignments, human takeover, and rules. | Missing explicit empty/error banner markup (`empty_markup=0`, `role_alert=0`) → **Add all 4 states**. |
| `#s-outreach` | Journey 3 | Logging brand outreach DMs and tracking day-3 / day-7 follow-ups. | **V-09**: Per-row `Save to Contacts` clones CRM write → **Auto-upsert + link-only `Open in Contacts`**. |
| `#s-contacts` | Journey 3 | Managing unified contact profiles, pipeline stages, consent/opt-outs, and history. | Missing explicit loading (`aria-busy`) state → **Add all 4 states**. |
| `#s-analytics` | Journey 4 | Recording/refreshing platform metrics, comparing periods, and exporting reports. | **V-17**: `Record metrics` jump repeated up to 6× → **Keep 1 header CTA + empty-state CTA only**. |
| `#s-competitors` | Journey 4 | Auditing tracked competitors and drafting counter-posts from public evidence. | Cleanest module; keep 4 states verified. |
| `#s-campaigns` | Journey 4 | Planning campaign briefs, gated ad approvals, single AI DM flow simulator, and MCP/agent tools. | **V-16**: Two stacked AI DM simulators (`#flow-sim-form` + `#ai-sandbox-form`) → **Consolidate into 1 simulator**; add loading/error states to `agents-hub.js` & `automations-ui.js`. |
| `#s-sites` | Journey 4 | Building brand pages, funnels, and Link-in-Bio pages with sandboxed preview & export. | **V-10**: Absorb sole ownership of Link-in-Bio links; add explicit loading/error states. |
| `#s-accounts` | Journey 1, 2 | Managing social accounts AND their provider connection lifecycle (connect/verify/reconnect/disconnect). | **V-11**: Split across `#s-accounts` and hidden `#s-connect` with duplicate search/filter/lists → **Fold `#s-connect` into `#s-accounts`**. |
| `#s-team` | Journey 2 | Managing local assignees (device-only) and online workspaces, invites, roles, and audit log. | Clean job; verify 4 states on workspace fetch/error. |
| `#s-settings` | Journey 5 | Managing server sign-in/sync, browser notifications, queue time slots, JSON+CSV backups, and danger zone. | **V-06** (Export cloned in Profile menu), **V-18** (adopt Posts/Outreach CSV portability). |

---

## Lock 4 — Button-to-Destination & Dead/Duplicate Audit

- **Verified Disk Facts (`audit_omni_deep.py`)**:
  - `ACTIONS` registry in `app.js`: `173` entries, `151` static `data-act` call sites, **`0` missing/broken handlers**.
  - **8 unused/stale keys in `ACTIONS`** to remove or reconcile: `addEmployee`, `clearInboxFilters`, `closeAndCmd`, `closeAndSettings`, `closeAndShortcuts`, `closeAndTheme`, `openAssigneeWorkspace`, `pickPlatform`.
  - **Chrome Duplicates (`V-03`, `V-04`, `V-05`, `V-06`)**: Keep **1** Theme toggle (Header Profile menu + `T` key), **1** Shortcuts trigger (Header Profile menu + `?` key), **1** Search trigger (`#cmd-open` + `Ctrl+K`), **1** Export Backup home (`#s-settings`; Profile menu links to Settings).
- **Every Button Rule**: Every visible button in `#nav`, `.app-header`, `#bottomnav`, `#more-sheet`, and all 16 active sections must execute a real action or navigate to its exact mapped destination. Zero dead buttons, zero placeholder actions.

---

## Lock 5 — 4 Mandatory States Per Screen (`Empty`, `Loading`, `Error`, `Data`)

Audit findings (`audit_omni_deep.py`) — modules needing explicit state hardening:

| Screen / Module | Empty State | Loading State (`aria-busy`/skeleton) | Error State (`role="alert"` + recovery) | Action Required |
| :--- | :--- | :--- | :--- | :--- |
| `app.js` core screens (`Dashboard`, `Queue`, `Outreach`, `Inbox`, `Analytics`, `Accounts`, `Team`) | Present (`37` `.empty` sites) | Partial (`8` busy sites) | Weak (`1` `role="alert"`) | Standardize visible `role="alert"` error banners with Retry/recovery CTA on all server/storage failures. |
| `whatsapp-inbox.js` (`#s-whatsapp`) | **0 `.empty` markup** | Present (`2`) | **0 `role="alert"`** | Add explicit Empty (no threads + setup/sandbox CTA), Loading skeleton, and Error banner + Retry. |
| `contacts-crm.js` (`#s-contacts`) | Present (`4`) | **0** | Present (`1`) | Add Loading state (`aria-busy`) on sync/import & verify Error recovery banner. |
| `sites-funnels.js` (`#s-sites`) | Present (`4`) | **0** | **0 `role="alert"`** | Add Loading state on export/preview & Error alert banner on storage/validation refusal. |
| `campaigns-ai.js` (`#s-campaigns`) | Present (`1`) | **0** | **0 `role="alert"`** | Add Empty per tab, Loading on simulator/Ollama calls, and Error alert + fallback notice. |
| `channel-connect.js`, `composer-rich.js`, `agents-hub.js`, `automations-ui.js` | **0** | **0** | **0** | Add unified Empty + Loading + Error alert panels so dynamically mounted panels never fail silently or render blank. |

---

## Lock 6 — Data, Backend & Original Phase 3–7 Audit (`openspec/`)

Historical source audit. Reconciled main mounts the Phase 3–7 routes and browser modules; this does not establish end-to-end support. Preserve the historical counts below, not as current results.

- **Verified Working Core**:
  - Frontend: Local-first browser SPA (`localStorage` + IndexedDB/OPFS media) + `sw.js` (`92` precached assets).
  - Backend: Express + SQLite WAL (`backend/src/app.js`, schema `v30`) — **`744/744` tests passing**, `workflow-gate --fast` **`6/6` passing**, `openspec validate --all --strict` **`171/171` passing**.
- **CRITICAL UNWIRED BATCH FOUND ON DISK (`feat/postiz-p3-p7-full-parity`)**:
  - **7 untracked backend route files NEVER mounted in `backend/src/app.js`** (`mounted = False` for all 7):
    - `backend/src/media-routes.js`
    - `backend/src/channels/oauth-routes.js`
    - `backend/src/plugs-routes.js`
    - `backend/src/live-analytics-routes.js`
    - `backend/src/agents/ai-routes.js`
    - `backend/src/enterprise-routes.js`
    - `backend/src/voice-bridge.js`
  - **4 untracked frontend modules (`11,734` lines) NEVER loaded in `index.html`, `channel-connect.js`, or `sw.js`**:
    - `media-studio.js` (4,396 lines)
    - `copilot-ui.js` (4,253 lines)
    - `i18n-rtl.js` (2,532 lines)
    - `voice-copilot.js` (553 lines — Voice is paused/opt-in per `FEEDBACK.md`)
  - **5 incomplete OpenSpec changes**: `media-storage-and-design-studio` (5/6), `native-oauth-channels-plugs-analytics` (9/11), `multi-agent-social-os-and-ai-suite` (7/12), `opt-in-conversational-voice-agents` (10/11), `agentic-trust-mcp-api-ecosystem` (6/11).
  - **Branch/Worktree Drift**: `main` is at `6736e2f` (`r200`), current branch `feat/postiz-p3-p7-full-parity` is at `1a1377b` (`r202`) with all Phase 3–7 files untracked, plus 9 old worktrees in `C:\Users\ASAD\Documents\Omni Social\`.

---

## Lock 7 — Design System Lock

- Single locked design system: `DESIGN-SYSTEM.md` (`design-tokens.css` → `preview.css` → `app.css` → `workspace.css` → `modules.css` → `shell-chrome.css` → `shadcn.css` compiled from `tools/ui/layout.css`).
- Any CSS changes go through `tools/ui/layout.css` + `npm run build` in `tools/ui/` (or existing semantic stylesheets), respecting contrast (`>= 4.5:1` text, `>= 3:1` borders), 44px mobile touch targets, and zero inline styles.

---

## Chunked Fix Plan (1 Small Flow Chunk → Live Click-Test → Fix → Commit)

| Chunk | Exact Scope | Files Touched (Preview) | Untouched Guarantees | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Chunk 1** | **Git Safety & Unwired Phase 3–7 Triage** — Archived all 90 unwired Phase 3–7 files on `wip/postiz-p3-p7-unwired-archive` (`cf7b741`); locked `FLOW-MAP.md` & OpenSpec on `feat/flow-map-core-fixes`. | `FLOW-MAP.md`, `openspec/changes/fix-flow-map-navigation-states/` | Zero app/UI code changes yet | `[x] Done (2a1cc4a)` |
| **Chunk 2** | **Navigation Spine & Accounts/Connections Polish (`V-11`, `V-19`, `V-20`)** — Removed `#overview-growth-card` nav-clone, pruned 4 dead `ACTIONS` keys, added inline `#accounts-conn-summary` in `#s-accounts`. | `campaigns-ai.js`, `app.js`, `channel-connect.js` | `#s-calendar`, brand assets, `website/*`, design tokens | `[x] Done (de1dc87)` |
| **Chunk 3** | **One-Job-Per-Screen Cleanup (`V-02`, `V-10`, `V-16`)** — Removed legacy Compose `addUtm` duplicate (-98 LF bytes in `index.html`), consolidated stacked AI DM sandbox into unified Flow Simulator, added Library → Sites Link-in-Bio handoff. | `index.html`, `campaigns-ai.js`, `sites-funnels.js` | `#s-calendar`, brand assets, `website/*`, design tokens | `[x] Done (2b6d050)` |
| **Chunk 4** | **4 Mandatory States Across Every Screen (`Empty`, `Loading`, `Error`, `Data`)** — Added explicit Empty, `aria-busy` Loading, and `role="alert"` Error+Retry states across all 8 workspace modules + `flow-map-states.test.js`. | `whatsapp-inbox.js`, `contacts-crm.js`, `sites-funnels.js`, `campaigns-ai.js`, `channel-connect.js`, `composer-rich.js`, `agents-hub.js`, `automations-ui.js` | `#s-calendar`, brand assets, `website/*`, existing passing flows | `[x] Done (10a2065)` |
| **Chunk 5** | **Full Live Click-Through QA (Desktop 1440px + Mobile 390px, Light & Dark)** — Live headless Chrome click-through caught & fixed `agents-hub.js` static-mode 404 on `/api/v1/openapi.json`; verified 0 console/page/HTTP errors & 0 overflow. | `agents-hub.js`, `sw.js` (`r203`) | All passing chunks preserved | `[x] Done (9d2dd6a)` |
| **Chunk 6** | **Incremental Phase 3–6 Wiring** — Mounted all 6 Phase 3–6 backend routers (`media`, `oauth`, `plugs`, `live-analytics`, `ai`, `enterprise`) + 22 adapters in `backend/src/app.js` and wired `media-studio.js`, `copilot-ui.js`, `i18n-rtl.js` in `channel-connect.js` & `sw.js` (`r204`), keeping Voice paused/opt-in on `cf7b741`. | `backend/src/app.js`, Phase 3–6 backend/frontend/tests, `channel-connect.js`, `sw.js` (`r204`) | Core flows, Calendar, brand assets, Voice paused | `[x] Done` |

---

## Flow Test Checklist (Mandatory After Every Chunk)
- [ ] Every button clicks and goes to the exact mapped destination
- [ ] Zero dead buttons or empty links
- [ ] User always knows where they are and how to navigate back
- [ ] Empty state displays a clear message & action (never blank)
- [ ] Error state displays a clear cause and next recovery step
- [ ] Design matches locked `DESIGN-SYSTEM.md` across all screens (Light & Dark)
- [ ] Mobile (390px) layout and navigation flow work cleanly
- [ ] All previously working flows + `744+` tests + `qa_approved_identity.py` + `workflow-gate` still pass
