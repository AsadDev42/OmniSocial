# OmniSocial Workflow Registry

Authoritative 4-view cross-referenced registry of every workflow across the OmniSocial browser planner, Node/Express/SQLite backend, MCP stdio server, and WhatsApp companion service.

**Last full audit**: 2026-12-17 | **Baseline**: `f1e8883`

---

## View 1: By Workflow (Master List)

| Workflow | Spec file | Status | Trigger | Primary actor | Last reviewed |
|---|---|---|---|---|---|
| Scheduled Post Publishing & BulkPublish Delivery | [WORKFLOW-post-publishing-scheduler.md](WORKFLOW-post-publishing-scheduler.md) | Approved | 60s `startScheduler` tick / `POST /api/queue/:postId/retry` | Backend Scheduler (`scheduler.js`) | 2026-12-17 |
| Tier-1 Direct Publishing Adapters | [WORKFLOW-post-publishing-scheduler.md](WORKFLOW-post-publishing-scheduler.md) | Draft | Library API (unwired from scheduler) | Direct Publishers (`direct-publishers.js`) | 2026-12-17 |
| Repeat Draft Generation | [WORKFLOW-post-publishing-scheduler.md](WORKFLOW-post-publishing-scheduler.md) | Approved | Post published (`recycle>0`) / `POST /api/posts/:id/repeat` | Repeat Drafts (`repeat-drafts.js`) | 2026-12-17 |
| Hosted Team Carousel Originals | [WORKFLOW-post-publishing-scheduler.md](WORKFLOW-post-publishing-scheduler.md) | Approved | `GET/PUT /api/posts/:id/carousel-references` | Carousel Service (`carousel-references.js`) | 2026-12-17 |
| MCP Stdio Agent Tooling | [WORKFLOW-post-publishing-scheduler.md](WORKFLOW-post-publishing-scheduler.md) | Approved | JSON-RPC line on `stdin` | MCP Server (`mcp-server.js`) | 2026-12-17 |
| Graceful Server Startup & Shutdown | [WORKFLOW-post-publishing-scheduler.md](WORKFLOW-post-publishing-scheduler.md) | Approved | Process boot / `SIGTERM`, `SIGINT` | Server Entry (`server.js`) | 2026-12-17 |
| Auth, Session & Account Deletion | [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Approved | `POST /api/auth/*`, `DELETE /api/auth/me` | Auth API (`app.js`, `auth.js`) | 2026-12-17 |
| Post CRUD, Approval & Team Review | [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Approved | `POST/PUT/DELETE /api/posts`, `POST /api/posts/:id/review-decision` | Posts API (`app.js`) | 2026-12-17 |
| Client Share Link Review | [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Approved | `POST /api/posts/:id/share`, `GET/POST /api/share/:token` | Share Links API (`app.js`) | 2026-12-17 |
| Workspaces, Invitations & Roles | [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Approved | `/api/workspaces/*` | Team Service (`connect-team.js`) | 2026-12-17 |
| Social OAuth Connections & Refresh | [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Approved | `/api/connections/*`, 60s `refreshDueConnections` | Connections Service (`connect-team.js`) | 2026-12-17 |
| Channel Publishing Pause / Resume | [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Approved | `POST /api/connections/:id/publishing` | Connections Service (`connect-team.js`) | 2026-12-17 |
| Stripe Test Billing Rehearsal | [WORKFLOW-auth-workspace-lifecycle.md](WORKFLOW-auth-workspace-lifecycle.md) | Approved | `/api/workspaces/:workspace/billing/*` | Billing Rehearsal (`billing-test.js`) | 2026-12-17 |
| Personal Cloud Sync & Opt-Outs | [WORKFLOW-personal-sync-and-backup.md](WORKFLOW-personal-sync-and-backup.md) | Approved | `GET/POST /api/sync`, `POST /api/outreach/opt-outs` | Sync API (`app.js`) | 2026-12-17 |
| Scoped Analytics & Multi-Format Export | [WORKFLOW-personal-sync-and-backup.md](WORKFLOW-personal-sync-and-backup.md) | Approved | `GET /api/analytics/{summary,export.*}`, `POST /api/analytics/refresh` | Analytics API (`app.js`, `analytics-*.js`) | 2026-12-17 |
| Local JSON Backup & Restore | [WORKFLOW-personal-sync-and-backup.md](WORKFLOW-personal-sync-and-backup.md) | Approved | Settings Export / Import backup | Browser App (`app.js`) | 2026-12-17 |
| Local Media Library (OPFS + IDB) & Handoff | [WORKFLOW-personal-sync-and-backup.md](WORKFLOW-personal-sync-and-backup.md) | Approved | Media upload / Library Use in Compose / Rotate | Composer Media (`composer-media.js`) | 2026-12-17 |
| OmniSocial <-> WhatsApp Companion Inbox | [WORKFLOW-whatsapp-inbox-bridge.md](WORKFLOW-whatsapp-inbox-bridge.md) | Approved | `/api/workspaces/:id/whatsapp/inbox/*` -> `/internal/omni-inbox/*` | WA Bridge (`whatsapp-inbox.js`, `omni-inbox.routes.ts`) | 2026-12-17 |
| WhatsApp Webhook, Takeover, AI & Payments | [WORKFLOW-whatsapp-inbox-bridge.md](WORKFLOW-whatsapp-inbox-bridge.md) | Approved | `POST /webhooks/whatsapp`, `/inbox/*`, `/ai/*` | WA Companion (`inbox.service.ts`, `assistant.ts`, `payments.service.ts`) | 2026-12-17 |
| WhatsApp Store Checkout & Order Status Sync | [WORKFLOW-whatsapp-inbox-bridge.md](WORKFLOW-whatsapp-inbox-bridge.md) | Approved | Inbound checkout text, `/store/*`, 60s sync interval | WA Store (`checkout.flow.ts`, `orders.service.ts`, `order-status-sync.ts`) | 2026-12-17 |
| Sites & Funnels Editor, Versions & Export | [WORKFLOW-sites-and-frontend-modules.md](WORKFLOW-sites-and-frontend-modules.md) | Approved | `#sites` Save version / Restore / Export / Test Lead | Sites Module (`sites-funnels.js`) | 2026-12-17 |
| Contacts CRM & Workspace Sync | [WORKFLOW-sites-and-frontend-modules.md](WORKFLOW-sites-and-frontend-modules.md) | Approved | `#contacts` CRUD / CSV / Sync Outreach & Inbox | Contacts Module (`contacts-crm.js`) | 2026-12-17 |
| Campaigns & AI DM Assistant | [WORKFLOW-sites-and-frontend-modules.md](WORKFLOW-sites-and-frontend-modules.md) | Approved | `#campaigns` Draft / Flow Builder / Simulator | Campaigns Module (`campaigns-ai.js`) | 2026-12-17 |
| Service Worker Cache & App Update Lifecycle | [WORKFLOW-sites-and-frontend-modules.md](WORKFLOW-sites-and-frontend-modules.md) | Approved | SW `install`/`activate`/`fetch` + `updatefound` | Service Worker (`sw.js`, `app.js`) | 2026-12-17 |
| YouTube Public Comments Read-Only Proxy | `openspec/changes/read-public-youtube-video-comments/` | Approved | `GET /api/comments/youtube?video_id=...` | YouTube Proxy (`youtube-comments.js`, `yt-comments.js`) | 2026-12-17 |
| Public Marketing Website & 3D Studio Stage | `.specify/specs/001-website-threejs-3d/spec.md` | Approved | Static page load / Try-a-draft handoff | Marketing Site (`website/*`) | 2026-12-17 |
| Operator DB Snapshot & Key Rotation CLIs | `BACKEND.md` | Approved | `snapshot-sqlite.cjs`, `rotate-keys.js`, `reset-password.js` | Operator CLI (`backend/scripts/`, `backend/src/`) | 2026-12-17 |

---

## View 2: By Component (Code -> Workflows)

| Component | File(s) | Workflows it participates in |
|---|---|---|
| Backend Express Core | `backend/src/app.js`, `auth.js`, `request-log.js` | Auth & Account Deletion, Post CRUD & Approval, Client Share Link Review, Personal Cloud Sync & Opt-Outs, Scoped Analytics |
| Server Bootstrap & Shutdown | `backend/src/server.js`, `load-env.js`, `hosted.js` | Graceful Server Startup & Shutdown, Hosted Static UI |
| SQLite Schema & Tx Guard | `backend/src/db.js`, `sqlite-transactions.js` | All Backend Workflows (schema foundation, 25 migrations, triggers) |
| Scheduler Worker | `backend/src/scheduler.js`, `vendor/post-clock.js`, `vendor/post-media.js`, `vendor/x-text.js` | Scheduled Post Publishing & BulkPublish Delivery, Graceful Shutdown, Repeat Draft Generation |
| Direct Publishers | `backend/src/direct-publishers.js` | Tier-1 Direct Publishing Adapters (standalone library) |
| Repeat Drafts | `backend/src/repeat-drafts.js` | Repeat Draft Generation, Scheduled Post Publishing |
| Carousel References | `backend/src/carousel-references.js` | Hosted Team Carousel Originals, Client Share Link Review, Post CRUD |
| Team & Connections | `backend/src/connect-team.js`, `crypto-box.js` | Workspaces & Invitations, Social OAuth Connections & Refresh, Channel Publishing Pause/Resume |
| Test Billing | `backend/src/billing-test.js`, `vendor/channel-price.js` | Stripe Test Billing Rehearsal |
| Analytics Exporters | `backend/src/analytics-{report,excel,markdown,powerpoint}.js` | Scoped Analytics & Multi-Format Export |
| Backend WhatsApp Bridge | `backend/src/whatsapp-inbox.js` | OmniSocial <-> WhatsApp Companion Inbox |
| YouTube Comments | `backend/src/youtube-comments.js`, `yt-comments.js` | YouTube Public Comments Read-Only Proxy |
| MCP Server | `backend/mcp-server.js` | MCP Stdio Agent Tooling |
| WA Companion Core & Inbox | `whatsapp-tool/apps/api/src/{app,index}.ts`, `inbox/{inbox.service,inbox.routes,omni-inbox.routes}.ts`, `ws/ws.server.ts` | OmniSocial <-> WhatsApp Companion Inbox, WhatsApp Webhook, Takeover, AI & Payments |
| WA Adapters & Security | `whatsapp-tool/apps/api/src/whatsapp/*.ts`, `lib/{safe-fetch,keyed-lock,rate-limit,secret-box,dashboard}.ts` | WhatsApp Webhook, Takeover & Reply, SSRF/Auth Boundaries |
| WA AI & Payments | `whatsapp-tool/apps/api/src/ai/*.ts` | WhatsApp Webhook, Takeover, AI & Payments |
| WA Store & Orders | `whatsapp-tool/apps/api/src/store/*.ts`, `settings/*.ts` | WhatsApp Store Checkout & Order Status Sync |
| WA Persistence | `whatsapp-tool/apps/api/src/db/*.ts`, `migrations/0001..0004.sql` | All WhatsApp Companion Workflows (12 Postgres tables + memory repos) |
| Frontend Core Planner | `index.html`, `app.js`, `workspace.js`, `shell-chrome.js`, `hosted-carousel.js` | Post CRUD & Approval, Client Share Link Review, Workspaces & Invitations, Personal Cloud Sync, Local JSON Backup & Restore, Service Worker Update |
| Frontend Composer & Media | `composer-media.js` | Local Media Library (OPFS + IDB), Ideas-to-Compose, Carousel Planning |
| Frontend WhatsApp Inbox | `whatsapp-inbox.js` | OmniSocial <-> WhatsApp Companion Inbox (Server & Local Workspace Sandbox) |
| Frontend Growth Modules | `sites-funnels.js`, `contacts-crm.js`, `campaigns-ai.js`, `competitors.js` | Sites & Funnels Editor/Versions, Contacts CRM, Campaigns & AI DM Assistant |
| Service Worker & Website | `sw.js`, `website/{website,three-stage,features-workflows}.js`, `website/*.html`, `404.html` | Service Worker Cache & App Update Lifecycle, Public Marketing Website & 3D Studio Stage |

---

## View 3: By User Journey (User-Facing -> Workflows)

### Customer / Creator Journeys
| What the customer experiences | Underlying workflow(s) | Entry point |
|---|---|---|
| Tries a draft from the public website | Public Marketing Website -> Local Planner Entry -> Compose Draft | `/website/index.html` -> `index.html#composer` |
| Plans, previews & saves a local post or carousel | Post CRUD (local) -> Local Media Library (OPFS + IDB) | `index.html#composer` |
| Connects a social channel & schedules auto-publish | Auth -> Social OAuth Connections -> Post CRUD -> Scheduled Post Publishing | `#settings` -> `#accounts` -> `#composer` |
| Shares a post with an external client for feedback | Client Share Link Review | `#queue` -> `?share=<token>&be=<url>` |
| Exports / restores personal planner backup | Local JSON Backup & Restore | `#settings` |
| Builds a landing page, saves a version, restores or exports ZIP | Sites & Funnels Editor, Versions & Export -> Contacts CRM (test lead) | `#sites` |
| Tracks leads from Outreach / Inbox / WhatsApp in Contacts | Contacts CRM & Workspace Sync | `#contacts`, `#outreach`, `#inbox`, `#whatsapp` |
| Messages a store on WhatsApp to browse, checkout & send payment proof | WhatsApp Webhook -> Store Checkout -> AI Payment Verification | Meta Webhook `POST /webhooks/whatsapp` |

### Operator / Team Manager Journeys
| What the operator does | Underlying workflow(s) | Entry point |
|---|---|---|
| Invites teammates, assigns roles, reviews & approves posts | Workspaces & Invitations -> Post CRUD & Approval -> Hosted Team Carousel | `#team`, `#queue` |
| Pauses or resumes publishing for a channel without disconnecting | Channel Publishing Pause / Resume -> Scheduled Post Publishing | `#accounts` -> Connection details |
| Takes over WhatsApp automation, adds internal notes, sends text/template reply | OmniSocial <-> WhatsApp Companion Inbox -> Takeover & Reply | `#whatsapp` |
| Approves an AI draft or payment proof in WhatsApp companion | WhatsApp Webhook, Takeover, AI & Payments -> Order Lifecycle | Companion `/inbox`, `/payments`, `/orders` |
| Exports scoped Personal Analytics as CSV / Markdown / XLSX / PPTX | Scoped Analytics & Multi-Format Export | `#analytics` |
| Rehearses Stripe test subscription checkout & portal | Stripe Test Billing Rehearsal | `#team` -> Test subscription |
| Snapshots SQLite, rotates token keys, or resets a password | Operator DB Snapshot & Key Rotation CLIs | `backend/scripts/snapshot-sqlite.cjs`, `rotate-keys.js`, `reset-password.js` |

### System-to-System Journeys
| What happens automatically | Underlying workflow(s) | Trigger |
|---|---|---|
| Due `ready` posts claim queue slot & dispatch to BulkPublish | Scheduled Post Publishing & BulkPublish Delivery -> Repeat Draft Generation | 60s `startScheduler` tick |
| Expiring OAuth tokens refresh or mark `reconnect_needed` | Social OAuth Connections & Refresh | 60s `startScheduler` tick (`refreshDueConnections`) |
| Stuck `queued` jobs (>15m) recover without losing delivery holds | Scheduled Post Publishing & BulkPublish Delivery | `recoverStuckQueued` on every tick |
| Store order status updates mirror into WhatsApp companion orders | WhatsApp Store Checkout & Order Status Sync | 60s background interval + `GET /store/orders` stale check |
| Rate-limit history table prunes old entries | Auth & API Rate Limiting | 60s `sweepTimer` in `app.js` |
| Service worker installs new shell, purges old `omnisocial-*` caches & prompts tab reload | Service Worker Cache & App Update Lifecycle | New `sw.js` deploy on GitHub Pages |
| Graceful shutdown drains HTTP + in-flight scheduler tick before closing SQLite | Graceful Server Startup & Shutdown | `SIGTERM` / `SIGINT` |

---

## View 4: By State (Entity State -> Workflows)

### Posts (`posts.status`)
| State | Entered by | Exited by | Workflows that can trigger exit |
|---|---|---|---|
| `draft` | Post creation, Repeat Draft, Workspace delete downgrade, Review changes requested | -> `review`, `ready`, `posted`, deleted | Post CRUD, Team Review, Client Share Review (non-feedback-only), MCP |
| `review` | Editor submit for review, non-approver edit of `ready` team post | -> `draft`, `ready`, deleted | Team Review (`review-decision`), Post CRUD (admin/owner), Client Share Review |
| `ready` | Personal save / Team Admin/Owner approval | -> `posted`, `draft`, `review`, deleted | Scheduled Publishing, Manual mark posted (if no `pendingDelivery`), Post CRUD, Workspace delete |
| `posted` | Confirmed BulkPublish delivery or explicit manual mark posted | -> `draft`/`review`/`ready` (admin/owner only in team), deleted | Post CRUD (reschedule/edit) |

### Publish Queue (`publish_queue.state`)
| State | Entered by | Exited by | Workflows that can trigger exit |
|---|---|---|---|
| `queued` | Atomic scheduler claim (`idx_queue_one_queued_per_post`) | -> `published`, `copy_paste`, `failed`, deleted (unsubmitted skip/hold) | Scheduled Publishing, Stuck-Queued Recovery (>15m) |
| `copy_paste` | Guard fails (missing key/connection/unsupported/carousel/stale >7d) | Superseded by new `queued` attempt when guard passes (<7d) | Scheduled Publishing |
| `failed` | Provider error, media upload failure, delivery-verification hold, stuck recovery | Retried after 1h (up to 3×) or `POST /api/queue/:postId/retry`; **permanently held** if `delivery-verification-required:` | Scheduled Publishing, Manual Retry |
| `published` | Strict `parsePublishResponse(..., { confirmDelivery: true })` | (terminal per post revision; new revision after `posts.updated_at` can queue again) | Post edit/reschedule |

### Social Connections (`social_connections.status`)
| State | Entered by | Exited by | Workflows that can trigger exit |
|---|---|---|---|
| `pending` | `POST /api/connections/start` | -> `connected`, `disconnected` | Connection Complete, Disconnect, Member/Account removal |
| `connected` | Verified `POST /api/connections/complete` | -> `reconnect_needed`, `disconnected` | OAuth Refresh failure/expiry, Explicit Disconnect, User leave/delete |
| `reconnect_needed` | Expired token or failed refresh | -> `pending`/`connected`, `disconnected` | Reconnect Start/Complete, Explicit Disconnect |
| `disconnected` | Explicit Disconnect, Leave/Remove/Delete user | -> `pending` | Reconnect Start |

### Workspace Members (`workspace_members.status`)
| State | Entered by | Exited by | Workflows that can trigger exit |
|---|---|---|---|
| `invited` | `POST /api/workspaces/:id/invite` | -> `active`, deleted | Invite Accept (`POST /accept`), Cancel Invite (`DELETE /invitations/:memberId`), Invite Replace |
| `active` | Workspace creation (owner) or Invite Accept | -> deleted (leave/remove/account delete) | Leave Workspace, Remove Member, Delete Account |

### WhatsApp Companion Conversations (`conversations.state` + `bot_muted`)
| State | Entered by | Exited by | Workflows that can trigger exit |
|---|---|---|---|
| `open` (`bot_muted=false`) | First inbound message or owner read/unmute | -> `awaiting_owner`, `handed_to_owner`, `closed` | Inbound Webhook, AI Handover, Takeover |
| `awaiting_owner` | Inbound message when not muted / pending owner reply | -> `open`, `handed_to_owner`, `closed` | Owner Reply, Takeover, Mark Read |
| `handed_to_owner` (`bot_muted=true`) | AI grounding/escalation handover or Operator Takeover | -> `open` (`bot_muted=false`) | Explicit Unmute (`POST /inbox/.../unmute` or `/takeover { paused: false }`) |

### WhatsApp Store Orders (`orders.status` & `payment_status`)
| State | Entered by | Exited by | Workflows that can trigger exit |
|---|---|---|---|
| `pending` (`unpaid`) | Checkout `confirm` or `POST /store/orders` | -> `confirmed`, `cancelled` | Order Confirm / Reject, Payment Approval |
| `confirmed` | Owner confirm or auto-confirm | -> `shipped`, `cancelled` | Order Transition, Order Status Sync |
| `shipped` | Owner transition or Store Status Sync | -> `delivered` | Order Transition, Order Status Sync |
| `delivered` | Owner transition or Store Status Sync | (terminal status; `payment_status` may transition `unpaid` -> `paid`) | Mark Paid |
| `cancelled` | Owner reject/cancel or Store Status Sync | (terminal; `markPaid` blocked) | — |
