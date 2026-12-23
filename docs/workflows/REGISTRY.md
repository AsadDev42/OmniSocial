# OmniSocial Workflow Registry & Discovery Audit

**Date**: 2026-12-17
**Author**: Workflow Architect (with Reality Checker pass)
**Baseline Commit**: `main` (`omnisocial-v41-r204`, merged Phases 0–7 + RC-6/RC-10)
**Scope**: Full stack — OmniSocial Backend (`backend/src/`), WhatsApp Companion API (`whatsapp-tool/apps/api/src/`), Offline-First Frontend App (`index.html`, root `*.js`, `sw.js`), and Public Marketing Website (`website/`).

---

## Discovery Audit Checklist

### Entry Points Scanned
- [x] All Backend REST API routes (`backend/src/app.js`, `connect-team.js`, `whatsapp-inbox.js`, `carousel-references.js`, `billing-test.js`, `youtube-comments.js`, `hosted.js`)
- [x] All WhatsApp Companion REST & WebSocket routes (`whatsapp-tool/apps/api/src/**/{*.routes.ts,ws.server.ts,dashboard.ts}`)
- [x] All background workers / schedulers (`backend/src/scheduler.js`, `app.js` `sweepTimer`, `whatsapp-tool/.../order-status-sync.ts`, `sw.js`)
- [x] All operator CLI workflows (`backend/src/rotate-keys.js`, `reset-password.js`, `scripts/snapshot-sqlite.cjs`)
- [x] All webhook endpoints (`POST /webhooks/whatsapp`, `GET /webhooks/whatsapp`, `AUTH_WEBHOOK_URL` outbound dispatch)
- [x] All frontend workflow modules (`app.js`, `composer-media.js`, `hosted-carousel.js`, `whatsapp-inbox.js`, `yt-comments.js`, `contacts-crm.js`, `competitors.js`, `sites-funnels.js`, `campaigns-ai.js`, `shell-chrome.js`, `workspace.js`, `website/website.js`, `website/features-workflows.js`, `website/three-stage.js`)

### Infrastructure & Config Scanned
- [x] CI/CD pipeline (`.github/workflows/backend-checks.yml`)
- [x] Container & orchestration config (`whatsapp-tool/Dockerfile`, `whatsapp-tool/docker-compose.yml`, `backend/src/hosted.js`)
- [x] Environment & secret loaders (`backend/src/load-env.js`, `backend/src/crypto-box.js`, `whatsapp-tool/apps/api/src/config/{env,validate}.ts`, `secret-box.ts`)
- [x] Offline service worker & CSP headers (`sw.js`, 15 HTML pages)

### Data Layer Scanned
- [x] 97 SQLite tables & 48 migrations (`backend/src/db.js`, `PRAGMA user_version = 48`). Tables for e-mail, short links and device sync are made by their own modules. Migration 48 stores one client link for many posts (`share_sets`, `share_set_posts`, `share_set_answers`). Migration 47 stores the photos of a post on the server and each step of publishing it (`auto_publish_runs`, `publish_results`). Migration 46 adds the brand (name, colour, small logos) that a client review link shows. Migration 45 stores online funnels with their files, visits and leads. Migration 44 stores Comment to DM on posts and the ID of the published post (`post_releases`). Migration 43 adds the explicit, revocable public bio page table (`public_bio`). Migration 42 enforces optional workspace two-person review. Migration 41 stores revision-bound Team input. Migration 40 adds scoped support thread events and ticket revisions. Migration 39 adds account-scoped private support records. Migration 38 stores exact publishing-attempt revision receipts without changing old queue rows. Migration 37 adds private Studio draft video references. Migration 36 adds a digest-only journal for explicit Facebook Page reply attempts. It does not run a job or prove delivery. Migration 35 stores shared WhatsApp drafts; it does not activate live rules.
- [x] All 4 PostgreSQL migrations (`whatsapp-tool/apps/api/migrations/0001..0004_*.sql`)
- [x] All status enums, foreign keys, and SQLite triggers (`keep_carousel_references_with_draft`, `workspace_assignee_no_viewers`, `trg_*_updated`)
- [x] All client storage namespaces (`localStorage` `sm-*`, `sessionStorage`, IndexedDB `omnisocial-media-v1`, OPFS)

---

## View 1: By Workflow (Master List — 75 Discovered Workflows)

Status values: `Approved` | `Review` | `Draft` | `Missing` | `Deprecated`
> All **75/75** discovered workflows are now mapped to `Approved` build-ready workflow tree specs in `docs/workflows/WORKFLOW-*.md` (**0 Missing**), verified against live code and locked by automated regression suites.

### A. Backend Core, Auth, Sync & Hosting (28 Workflows)

| # | Workflow | Spec File | Status | Trigger | Primary Actor | Last Reviewed |
|---|---|---|---|---|---|---|
| W-01 | Environment Bootstrap | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | Process boot (`load-env.js`) | Backend / CLI Process | 2026-12-17 |
| W-02 | SQLite Open & Schema Migration (v0→v30) | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `openDb()` startup | Backend Process | 2026-12-17 |
| W-03 | HTTP Server Startup & Graceful Shutdown | `WORKFLOW-scheduled-publishing.md` | Approved | `node src/server.js`, `SIGTERM`/`SIGINT` | Operator / OS | 2026-12-17 |
| W-04 | Hosted Offline Shell & Static Delivery | `WORKFLOW-hosted-shell-and-website-handoff.md` | Approved | `GET /`, `GET\|HEAD /OmniSocial/*` (`OMNI_HOSTED_UI=1`) | Public Browser | 2026-12-17 |
| W-05 | Health & Schema Readiness Probe | `WORKFLOW-scheduled-publishing.md` | Approved | `GET /health`, `GET /api/health` | Monitor / Client | 2026-12-17 |
| W-06 | Cross-Cutting Auth, CORS, Rate Limit & Sweep | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | Every HTTP request + 60s `sweepTimer` | Express Middleware | 2026-12-17 |
| W-07 | User Registration & Personal Workspace Provisioning | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `POST /api/auth/register` | Unauthenticated User | 2026-12-17 |
| W-08 | User Login | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `POST /api/auth/login` | Unauthenticated User | 2026-12-17 |
| W-09 | Current User Profile Read | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `GET /api/auth/me` | Authenticated User | 2026-12-17 |
| W-10 | Email Verification & Resend | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `POST /api/auth/verify-email`, `/resend-verify` | User / Token Holder | 2026-12-17 |
| W-11 | Password Reset (Web & Operator CLI) | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `POST /api/auth/forgot-password`, `/reset-password`, `reset-password.js` | User / Operator | 2026-12-17 |
| W-12 | Logout & Change Password | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `POST /api/auth/logout`, `/change-password` | Authenticated User | 2026-12-17 |
| W-13 | Account Data Export | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `GET /api/auth/export` | Authenticated User | 2026-12-17 |
| W-14 | Account Deletion & Workspace/Carousel Cleanup | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | `DELETE /api/auth/me` | Authenticated User | 2026-12-17 |
| W-15 | Generic Personal Resource CRUD (7 Tables) | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | `GET\|POST\|PUT\|DELETE /api/:resource` | Authenticated User | 2026-12-17 |
| W-16 | Team Post CRUD & Editor Approval RBAC | `WORKFLOW-team-posts-and-client-review.md` | Approved | `GET\|POST\|PUT\|DELETE /api/posts` (workspace) | Owner / Admin / Editor / Viewer | 2026-12-17 |
| W-17 | Outreach Do-Not-Contact Opt-Outs | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | `GET\|POST /api/outreach/opt-outs` | Authenticated User | 2026-12-17 |
| W-18 | Personal Bulk Cloud Sync (Pull & Push) | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | `GET /api/sync`, `POST /api/sync` | Authenticated User | 2026-12-17 |
| W-19 | Team Queue Review Decision | `WORKFLOW-team-posts-and-client-review.md` | Approved | `POST /api/posts/:id/review-decision` | Workspace Owner / Admin | 2026-12-17 |
| W-20 | Repeat Draft Creation & Stop | `WORKFLOW-scheduled-publishing.md` | Approved | `POST /api/posts/:id/repeat` + post-publish hook | Author / Manager / Scheduler | 2026-12-17 |
| W-21 | Due Posts Query | `WORKFLOW-scheduled-publishing.md` | Approved | `GET /api/posts/due` | Authenticated User | 2026-12-17 |
| W-22 | Publish Queue Status & Failed Retry | `WORKFLOW-scheduled-publishing.md` | Approved | `GET /api/queue`, `POST /api/queue/:postId/retry` | Personal Owner / Manager | 2026-12-17 |
| W-23 | Client Share Links & Public Review | `WORKFLOW-team-posts-and-client-review.md` | Approved | `POST /api/posts/:id/share`, `GET\|POST /api/share/:token*`, `DELETE /api/share/:id` | Author / Manager / Public Client | 2026-12-17 |
| W-24 | Workspace Carousel References & Originals | `WORKFLOW-team-posts-and-client-review.md` | Approved | `GET\|PUT /api/posts/:id/carousel-references*` | Workspace Member / Editor+ | 2026-12-17 |
| W-25 | Analytics Summary | `WORKFLOW-analytics-summary-exports-and-refresh.md` | Approved | `GET /api/analytics/summary` | Authenticated User | 2026-12-17 |
| W-26 | Analytics Exports (CSV, MD, XLSX, PPTX) | `WORKFLOW-analytics-summary-exports-and-refresh.md` | Approved | `GET /api/analytics/export.{csv,md,xlsx,pptx}` | Authenticated User | 2026-12-17 |
| W-27 | Analytics Live Provider Refresh | `WORKFLOW-analytics-summary-exports-and-refresh.md` | Approved | `POST /api/analytics/refresh` | Verified Owner | 2026-12-17 |
| W-28 | Stripe Test-Mode Billing Rehearsal | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `GET\|POST /api/workspaces/:ws/billing*` | Workspace Primary Owner | 2026-12-17 |

### B. Async Scheduler, OAuth Connections, Teams & Bridges (24 Workflows)

| # | Workflow | Spec File | Status | Trigger | Primary Actor | Last Reviewed |
|---|---|---|---|---|---|---|
| W-29 | Scheduler Tick Loop | `WORKFLOW-scheduled-publishing.md` | Approved | `startScheduler()` 60s interval | Background Worker | 2026-12-17 |
| W-30 | Stuck Queued Entry Recovery | `WORKFLOW-scheduled-publishing.md` | Approved | `recoverStuckQueued()` per tick | Background Worker | 2026-12-17 |
| W-31 | Due Post Selection & Channel Hold Filter | `WORKFLOW-scheduled-publishing.md` | Approved | `duePosts()` per tick | Background Worker | 2026-12-17 |
| W-32 | Atomic Claim, Guard & BulkPublish Dispatch | `WORKFLOW-scheduled-publishing.md` | Approved | `runOnce()` -> `publishPost()` | Background Worker | 2026-12-17 |
| W-33 | List Social Connections (+ Lazy Expiry) | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `GET /api/connections` | Workspace Viewer+ | 2026-12-17 |
| W-34 | OAuth Connection Start | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `POST /api/connections/start` | Workspace Admin+ | 2026-12-17 |
| W-35 | OAuth Connection Complete & Verify | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `POST /api/connections/complete` | Workspace Admin+ | 2026-12-17 |
| W-36 | Channel Publishing Pause / Resume | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `POST /api/connections/:id/publishing` | Workspace Admin+ | 2026-12-17 |
| W-37 | Social Connection Disconnect | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `DELETE /api/connections/:id` | Workspace Admin+ | 2026-12-17 |
| W-38 | OAuth Token Refresh (Manual & Background) | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `POST /api/connections/:id/refresh` & scheduler | Admin+ / Scheduler | 2026-12-17 |
| W-39 | Workspace CRUD & Deletion | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `GET\|POST\|PUT\|DELETE /api/workspaces*` | Auth User / Owner | 2026-12-17 |
| W-40 | Workspace Leave & Owner Handoff | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `POST /api/workspaces/:id/leave` | Workspace Member | 2026-12-17 |
| W-41 | Team Invitations, Role Changes & Removal | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `/api/workspaces/:id/{members,invite,accept,invitations,audit}` | Admin+ / Owner / Invitee | 2026-12-17 |
| W-42 | Shared WhatsApp Inbox Read (List & Thread) | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `GET /api/workspaces/:id/whatsapp/inbox*` | Bound Workspace Editor+ | 2026-12-17 |
| W-43 | Shared WhatsApp Thread Assignment | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `POST .../whatsapp/inbox/:convId/assign` | Bound Workspace Editor+ | 2026-12-17 |
| W-44 | Shared WhatsApp Human Takeover / Resume | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `POST .../whatsapp/inbox/:convId/takeover` | Bound Workspace Editor+ | 2026-12-17 |
| W-45 | Shared WhatsApp Reply Dispatch | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `POST .../whatsapp/inbox/:convId/reply` | Bound Workspace Editor+ | 2026-12-17 |
| W-46 | Shared WhatsApp Internal Whisper Notes | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `POST\|DELETE .../whatsapp/inbox/:convId/notes*` | Bound Workspace Editor+ / Author / Manager | 2026-12-17 |
| W-47 | Direct Zero-Audit Publishers (11 Adapters) | `WORKFLOW-direct-zero-audit-publishing.md` | Approved | `GET/POST/PATCH /api/connections/direct*` + `scheduler.js` `publishDirectConnectionPost()` | Admin+ / Background Worker | 2026-12-17 |
| W-48 | Public YouTube Top-Level Comments Viewer | `WORKFLOW-youtube-comments-and-manual-inbox.md` | Approved | `GET /api/comments/youtube?video_id=...` | Allowlisted User | 2026-12-17 |
| W-49 | Token Encryption Key Rotation CLI | `WORKFLOW-oauth-connections-and-key-rotation.md` | Approved | `node backend/src/rotate-keys.js` | Server Operator | 2026-12-17 |
| W-50 | Durable SQLite Snapshot CLI | `WORKFLOW-operator-cli-mcp-and-companion-ops.md` | Approved | `node backend/scripts/snapshot-sqlite.cjs` | Server Operator | 2026-12-17 |
| W-51 | MCP Server Tool Dispatch | `WORKFLOW-operator-cli-mcp-and-companion-ops.md` | Approved | `node backend/mcp-server.js` (stdio) | AI Assistant / MCP Client | 2026-12-17 |
| W-52 | Carousel Release Smoke Rehearsal | `WORKFLOW-operator-cli-mcp-and-companion-ops.md` | Approved | `npm run smoke:carousel-release --prefix backend` | CI / Operator | 2026-12-17 |

### C. WhatsApp Companion API (`whatsapp-tool/apps/api`, 11 Workflows)

| # | Workflow | Spec File | Status | Trigger | Primary Actor | Last Reviewed |
|---|---|---|---|---|---|---|
| W-53 | Companion Owner Auth & WebSocket Session | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `POST /auth/login`, `GET /auth/me`, WS `/ws` | Companion Owner | 2026-12-17 |
| W-54 | Inbound WhatsApp Webhook & Routing | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `GET\|POST /webhooks/whatsapp` | Meta Cloud API / Stub | 2026-12-17 |
| W-55 | Outbound Delivery Status Callback | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `POST /webhooks/whatsapp` (status payload) | Meta Cloud API | 2026-12-17 |
| W-56 | Companion Owner Inbox & Mute/Unmute | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `/inbox/conversations*`, `/inbox/media/:id` | Companion Owner | 2026-12-17 |
| W-57 | OmniSocial Internal Inbox Bridge Endpoints | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `/internal/omni-inbox/conversations*` | OmniSocial Backend | 2026-12-17 |
| W-58 | Store Connection, Sync & WhatsApp Catalog Push | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `/store/connection`, `/store/sync`, `/settings/whatsapp-catalog/*` | Companion Owner | 2026-12-17 |
| W-59 | Conversational Checkout, Orders, Invoice & Sync | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | Inbound cart intents, `/store/orders*`, `OrderStatusSyncService` | Customer / Owner / Worker | 2026-12-17 |
| W-60 | AI Sales Assistant (Grounded Draft / Auto-Send) | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | Inbound text/audio (`!botMuted`), `/ai/drafts/:id/*` | Customer / Owner / AI | 2026-12-17 |
| W-61 | Payment Screenshot OCR Verification | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | Inbound image webhook, `/ai/payments/:id/*` | Customer / Owner / AI | 2026-12-17 |
| W-62 | Runtime Settings Live Reconfiguration | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `/settings/{whatsapp,ai,business-profile,whatsapp-catalog}` | Companion Owner | 2026-12-17 |
| W-63 | Companion Ops Readiness, Audit & Metrics | `WORKFLOW-operator-cli-mcp-and-companion-ops.md` | Approved | `GET /health`, `/ready`, `/audit`, `/metrics` | Monitor / Owner | 2026-12-17 |

### D. Frontend Offline App & Public Website (12 Workflows)

| # | Workflow | Spec File | Status | Trigger | Primary Actor | Last Reviewed |
|---|---|---|---|---|---|---|
| W-64 | Offline App Shell & Service Worker Cache | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | SW `install`, `activate`, `fetch` | Browser / `sw.js` | 2026-12-17 |
| W-65 | Frontend Backend Auth & Multi-Tab Session Sync | `WORKFLOW-auth-and-account-lifecycle.md` | Approved | Settings auth UI, `storage` event, 2m `/health` | Browser User | 2026-12-17 |
| W-66 | Frontend Personal Cloud Sync (Upload / Download) | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | Settings Upload / Download buttons | Browser User | 2026-12-17 |
| W-67 | Composer, Device Media (OPFS/IDB), Library & Ideas | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | `#composer`, `#library` controls | Browser User | 2026-12-17 |
| W-68 | Queue, Calendar, Best-Time & 3×3 Grid Preview | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | `#queue`, `#calendar` controls | Browser User | 2026-12-17 |
| W-69 | Frontend Team Workspaces, Hosted Carousels & Review | `WORKFLOW-team-posts-and-client-review.md` | Approved | `#team`, `#queue` carousel/share dialogs, `?share=` | Team Member / Client | 2026-12-17 |
| W-70 | Frontend WhatsApp Live & Local Sandbox Inbox | `WORKFLOW-whatsapp-shared-inbox-and-companion.md` | Approved | `#whatsapp` section & controls | Workspace Agent / Local User | 2026-12-17 |
| W-71 | Manual Inbox & Public YouTube Comments UI | `WORKFLOW-youtube-comments-and-manual-inbox.md` | Approved | `#inbox` forms & YouTube reader | Browser User | 2026-12-17 |
| W-72 | Contacts CRM, Competitors, Campaigns/AI DM & Sites/Funnels | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | `#contacts`, `#competitors`, `#campaigns`, `#sites` | Browser User | 2026-12-17 |
| W-73 | Shell Chrome Notifications, Quick-Jump & Command Palette | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | Header bell, profile popover, `Ctrl/Cmd+K`, task pills | Browser User | 2026-12-17 |
| W-74 | Personal JSON Backup Export & Restore | `WORKFLOW-personal-sync-backup-and-modules.md` | Approved | Settings Export / Import JSON | Browser User | 2026-12-17 |
| W-75 | Marketing Website & Try-It Composer Handoff | `WORKFLOW-hosted-shell-and-website-handoff.md` | Approved | `website/*.html`, Try-It form -> `index.html#composer` | Public Visitor | 2026-12-17 |

---

## View 2: By Component (Code → Workflows)

| Component | File(s) | Workflows Participating |
|---|---|---|
| Backend HTTP Core | `backend/src/app.js`, `auth.js`, `request-log.js` | W-05, W-06, W-07..W-23, W-25..W-27 |
| Backend Lifecycle & Env | `backend/src/server.js`, `load-env.js`, `hosted.js` | W-01, W-03, W-04, W-29 |
| SQLite Schema & Txns | `backend/src/db.js`, `sqlite-transactions.js`, `crypto-box.js` | W-02, W-06..W-46, W-49, W-50 |
| Scheduler & Repeats | `backend/src/scheduler.js`, `repeat-drafts.js`, `vendor/post-{clock,media}.js` | W-03, W-20, W-21, W-22, W-29..W-32, W-38, W-47 |
| Connections & Workspaces | `backend/src/connect-team.js` | W-07, W-14, W-33..W-41, W-47 |
| WhatsApp Backend Bridge | `backend/src/whatsapp-inbox.js` | W-42..W-46 |
| Hosted Carousels | `backend/src/carousel-references.js`, `hosted-carousel.js` | W-14, W-24, W-69 |
| Billing & Exports | `backend/src/billing-test.js`, `analytics-{report,markdown,excel,powerpoint}.js` | W-26, W-28 |
| Direct Zero-Audit Publishers | `backend/src/direct-publishers.js`, `connect-team.js`, `scheduler.js` | W-47 (10 official zero-audit adapters, wired with DNS SSRF guard & `onBeforeSend`) |
| YouTube Comments Proxy | `backend/src/youtube-comments.js`, `yt-comments.js` | W-48, W-71 |
| Operator CLIs & MCP | `backend/src/rotate-keys.js`, `reset-password.js`, `scripts/snapshot-sqlite.cjs`, `mcp-server.js` | W-11, W-49, W-50, W-51, W-52 |
| Companion API Core | `whatsapp-tool/apps/api/src/{index,app}.ts`, `auth/*`, `lib/{safe-fetch,rate-limit}.ts` | W-53, W-54, W-63 |
| Companion Inbox & Bridge | `whatsapp-tool/apps/api/src/inbox/*`, `whatsapp/*` | W-54, W-55, W-56, W-57 |
| Companion AI & Payments | `whatsapp-tool/apps/api/src/ai/*` | W-60, W-61 |
| Companion Store & Settings | `whatsapp-tool/apps/api/src/store/*`, `settings/*`, `ops/*` | W-58, W-59, W-62, W-63 |
| Offline App Core & SW | `sw.js`, `index.html`, `app.js`, `workspace.js`, `shell-chrome.js` | W-64..W-74 |
| Growth & Media Modules | `composer-media.js`, `whatsapp-inbox.js`, `contacts-crm.js`, `competitors.js`, `sites-funnels.js`, `campaigns-ai.js` | W-67, W-68, W-70, W-72 |
| Public Marketing Website | `website/*.html`, `website/{website,features-workflows,three-stage}.js` | W-04, W-64, W-75 |

---

## View 3: By User Journey (Experience → Workflows)

### Customer / Creator Journeys
| What the User Experiences | Underlying Workflow(s) | Entry Point |
|---|---|---|
| Tries a draft on the marketing site and opens it in the planner | W-75 -> W-64 -> W-67 | `website/index.html#try-form` -> `index.html#composer` |
| Plans posts offline with media, carousel slides, and calendar scheduling | W-64 -> W-67 -> W-68 | `index.html#composer`, `#library`, `#calendar`, `#queue` |
| Exports and restores a complete local workspace backup | W-74 -> W-67 -> W-72 | `index.html#settings` |
| Registers, verifies email, signs in, and syncs personal data across devices | W-07 -> W-10 -> W-08 -> W-65 -> W-18 / W-66 | `index.html#settings` |
| Connects a social or direct zero-audit channel, pauses/resumes publishing, and lets scheduler publish | W-34 -> W-35 -> W-36 -> W-47 -> W-29..W-32 -> W-22 | `index.html#accounts`, `#queue`, `/api/connections/direct` |
| Collaborates with a team, shares a client review link, and approves posts | W-39 -> W-41 -> W-16 -> W-24 -> W-23 -> W-19 | `index.html#team`, `#queue`, `?share=<token>` |
| Manages shared WhatsApp customer threads, human takeover, replies, and whisper notes | W-54 -> W-42 / W-57 -> W-43 -> W-44 -> W-45 -> W-46 -> W-70 | `index.html#whatsapp` |
| Builds Sites/Funnels versions, tracks Contacts/Competitors, drafts Campaigns | W-72 -> W-73 -> W-74 | `index.html#sites`, `#contacts`, `#competitors`, `#campaigns` |
| Deletes their account cleanly (including solo workspace carousels) | W-14 -> W-39 -> W-24 -> W-23 | `index.html#settings` |

### Operator Journeys
| What the Operator Does | Underlying Workflow(s) | Entry Point |
|---|---|---|
| Starts/stops backend safely during active publishing or token refresh | W-01 -> W-02 -> W-03 -> W-05 | `node backend/src/server.js` |
| Rotates AES-256-GCM social token encryption keys | W-50 -> W-49 | `node backend/src/rotate-keys.js` |
| Resets a locked-out user's password | W-11 | `node backend/src/reset-password.js` |
| Rehearses Stripe test-mode billing checkout & portal | W-28 | `index.html#team` / `/api/workspaces/:ws/billing*` |
| Configures WhatsApp companion Meta/AI/Store credentials live | W-53 -> W-62 -> W-58 -> W-63 | Companion Settings UI / `/settings/*` |
| Reviews AI drafts, OCR payment proofs, and store orders | W-60 -> W-61 -> W-59 | Companion Dashboard / `/ai/*`, `/store/orders*` |

### System-to-System Journeys
| What Happens Automatically | Underlying Workflow(s) | Trigger |
|---|---|---|
| Every 60s: recover stuck queue entries, publish due Ready posts, generate repeat drafts, refresh expiring OAuth tokens | W-29 -> W-30 -> W-31 -> W-32 -> W-20 -> W-38 | `startScheduler()` interval |
| Every 60s: prune expired `rate_limits` and `idempotency_keys` | W-06 | `app.js` `sweepTimer` |
| Inbound Meta WhatsApp webhook routes to checkout, payment OCR, or AI assistant | W-54 -> W-59 / W-61 / W-60 | `POST /webhooks/whatsapp` |
| Periodic store order status sync updates local orders and notifies customers | W-59 | `OrderStatusSyncService` timer |
| Service Worker refreshes offline shell assets on navigation | W-64 | `sw.js` `fetch` / `install` / `activate` |

---

## View 4: By State (Entity State Maps)

### Post Status (`posts.status`)
| State | Entered By | Exited By | Workflows Triggering Exit |
|---|---|---|---|
| `draft` | `POST /api/posts`, `POST /api/sync`, repeat generation, workspace delete demotion, review rejection | `-> review`, `-> ready`, `-> posted` (personal/manager), deleted | W-15, W-16, W-18, W-19, W-23 |
| `review` | Editor submission, edit of `ready` team post, client `changes` feedback | `-> draft`, `-> ready` (owner/admin/authorized share), deleted | W-16, W-19, W-23 |
| `ready` | Personal save, owner/admin approval, authorized client `approve` | `-> posted` (scheduler/manual), `-> review` (content edit / client `changes`), `-> draft`, deleted | W-16, W-18, W-23, W-32, W-39 |
| `posted` | Scheduler publish confirmation, manual mark-posted (non-editor for team posts) | `-> draft`/`review`/`ready` (personal or manager only; editors blocked) | W-15, W-16 (manager only), W-18 |

### Publish Queue Entry (`publish_queue.state`)
| State | Entered By | Exited By | Workflows Triggering Exit |
|---|---|---|---|
| `queued` | Atomic claim `INSERT` in `runOnce()` | `-> published`, `-> copy_paste`, `-> failed`, deleted (`skipped` only if unsubmitted) | W-30 (`recoverStuckQueued` >15m), W-32 |
| `copy_paste` | Missing key / unsupported platform / overdue >7d / manual YouTube title / hold | Re-evaluated on next tick once guard passes or post edited | W-31, W-32 |
| `failed` | Provider error, validation failure, timeout, or stuck recovery | Deleted by `POST /api/queue/:postId/retry` (unless `delivery-verification-required:` hold) or bypassed after `posts.updated_at` | W-22, W-31 |
| `published` | Confirmed provider publish receipt | Terminal for current `posts.updated_at` | W-32 (new edit bumps `updated_at`) |

### Social Connection (`social_connections.status`)
| State | Entered By | Exited By | Workflows Triggering Exit |
|---|---|---|---|
| `pending` | `POST /api/connections/start` (new account) | `-> connected`, `-> disconnected` | W-35, W-37 |
| `connected` | `POST /api/connections/complete` | `-> reconnect_needed` (expiry/refresh fail), `-> disconnected` (explicit/demotion/leave/delete) | W-14, W-33, W-37, W-38, W-40, W-41 |
| `reconnect_needed` | Expired token or failed refresh after expiry | `-> connected` (reconnect), `-> disconnected` | W-34 -> W-35, W-37 |
| `disconnected` | Explicit disconnect, role demotion `<admin`, leave, account delete | `-> pending` -> `connected` (fresh reconnect) | W-34 -> W-35 |

### Workspace Member (`workspace_members.status`)
| State | Entered By | Exited By | Workflows Triggering Exit |
|---|---|---|---|
| `invited` | `POST /api/workspaces/:id/invite` (7-day hashed token + `invite_revision`) | `-> active` (`accept`), deleted (`DELETE /invitations/:memberId` or workspace delete) | W-41, W-39 |
| `active` | Workspace creation (`owner`) or `POST /api/workspaces/:id/accept` | Role updated (`PUT /members/:memberId`), deleted (`leave`, `DELETE /members/:memberId`, account/workspace delete) | W-14, W-39, W-40, W-41 |

### Companion Conversation & AI Takeover (`whatsapp-tool`)
| State | Entered By | Exited By | Workflows Triggering Exit |
|---|---|---|---|
| `new` / `active` | First inbound message (`botMuted=false`) | `-> awaiting_customer` (reply sent), `-> handed_to_owner` (takeover/mute), `-> awaiting_owner` (payment/handoff) | W-54, W-56, W-57, W-60, W-61 |
| `handed_to_owner` (`botMuted=true`) | Owner mute or OmniSocial `POST .../takeover { paused: true }` | `-> active` / `awaiting_customer` ONLY via explicit owner unmute or `takeover { paused: false }` (never by in-flight AI reply) | W-44, W-56, W-57 |
| `awaiting_owner` | Unresolved AI/payment verification awaiting human review | `-> awaiting_customer` (owner reply / draft approve), `-> handed_to_owner` | W-56, W-60, W-61 |
| `awaiting_customer` | Outbound reply delivered | `-> active` / `handed_to_owner` (next inbound message) | W-54 |

---

## Registry Maintenance & Audit Summary

- **Total Discovered Workflows:** **75 / 75 Approved (`0` Missing)** across 16 build-ready tree specifications in `docs/workflows/WORKFLOW-*.md` (11 core/subsystem specs + 5 newly completed specs closing all 12 previously `Missing` rows: `W-04`, `W-25`, `W-26`, `W-27`, `W-47`, `W-48`, `W-50`, `W-51`, `W-52`, `W-63`, `W-71`, `W-75`).
- **Reality Checker Pass #2 (`omnisocial-v41-r198`–`r205`, 2026-12-17):** Surfaced and remediated all remaining deferred & cross-stack defects on top of the initial 68-defect pass: DNS-resolution SSRF guard (`ssrf_blocked`) & `onBeforeSend` point-of-no-return hold in `direct-publishers.js`/`scheduler.js`, `duePosts` `opts.tokenKey` recovery, `POST /api/connections/direct` `BEGIN IMMEDIATE` + all 10 platform aliases + multi-workspace ambiguity + impossible calendar-date expiry guard, `POST /api/analytics/refresh` `BEGIN IMMEDIATE`, `/api/analytics/summary` & `app.js` bare-`"@"` rollup parity, WhatsApp Companion `/audit` integer `limit` + `/ready` resilient `ping().catch(() => false)`, explicit operator hold-resolution endpoint `POST /api/queue/:postId/resolve-hold` (`RC-6`), end-to-end WhatsApp reply `Idempotency-Key` deduplication (`RC-10A`), and non-blocking post-persistence `POST /webhooks/whatsapp` fast-ACK pipeline with per-conversation `KeyedLock` & graceful shutdown drain (`RC-10B`), alongside Flow-Map lock & 4-state coverage (`FLOW-MAP.md`), Node 22.13 savepoint compatibility, and full Postiz Parity Phases 0–7 (`37` channels, `v34`, `80` tables, opt-in Voice default-OFF).
- **Zero `Missing` Workflows & Zero Deferred High Findings Remaining:** All 4 views (By Workflow, By Component, By User Journey, By State) are cross-referenced against `PRAGMA user_version = 48` and verified by automated regression suites.

---

## Companion Workflow Architect Deep-Dive Specs & Audit Artifacts (`omnisocial-v41-r193`)

In addition to the 6 core specs above, detailed discovery audit logs and cross-stack subsystem tree specs are maintained in this directory and locked by automated regression tests:

| Document | Scope | Regression Suite |
|---|---|---|
| [DISCOVERY-AUDIT.md](DISCOVERY-AUDIT.md) | Full codebase entry-point, infrastructure, data-layer, and edge-case discovery checklist | — |
| [WORKFLOW-post-publishing-scheduler.md](WORKFLOW-post-publishing-scheduler.md) | Atomic scheduler publish commits, channel-hold races, direct publishers (WordPress/Telegram), MCP stdio | `backend/test/workflow-architect-fixes.test.js` (`WF-A1`..`WF-A4`) |
| [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Editor RBAC status aliases, `DELETE /api/auth/me` sole-owner & share-link hardening, invited member 409/revision, Bearer rate-limit buckets | `backend/test/workflow-architect-fixes.test.js` (`WF-B1`..`WF-B6`) |
| [WORKFLOW-personal-sync-and-backup.md](WORKFLOW-personal-sync-and-backup.md) | Personal `POST /api/sync` `NULL` metric preservation, outreach opt-outs `sync_version`, backup baseline keys & OPFS/IDB media hygiene | `backend/test/workflow-architect-fixes.test.js` (`WF-B5`, `WF-D2`) |
| [WORKFLOW-whatsapp-inbox-bridge.md](WORKFLOW-whatsapp-inbox-bridge.md) | OmniSocial <-> WhatsApp Companion bridge, `botMuted`/`handed_to_owner` preservation, OCR `TIMESTAMPTZ`, checkout `OrderError` recovery, IPv6/redirect SSRF & WS auth isolation | `whatsapp-tool/apps/api/tests/workflow-architect-fixes.test.ts` & `workflow-audit-fixes.test.ts` |
| [WORKFLOW-sites-and-frontend-modules.md](WORKFLOW-sites-and-frontend-modules.md) | Sites & Funnels version snapshots/restore, Contacts CRM rollback/2,000 cap, Campaigns read-only refresh, SW update & share AbortController guards | `backend/test/workflow-architect-fixes.test.js` (`WF-D1`, `WF-D2`) & `backend/test/workflow-audit-fixes.test.js` (`WA-08`, `WA-09`) |
