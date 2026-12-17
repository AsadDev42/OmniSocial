## Why

OmniSocial's scheduler currently handles immediate single-post dispatch via `publish_queue`, without a durable leasing queue for delayed multi-part thread follow-ups, recurring requeues, per-channel pacing locks, or dead-letter forensics (ADR-001). Creators and agencies also need Nostr (`PZ-019`) as the 11th zero-audit `$0` direct channel alongside first-class composer and agency primitives: detached per-channel grouping, multi-part delayed threads, client groups (`customers`), channel sets, synced signatures, color tags, channel time slots with next-slot discovery, server-backed posting streaks, a published-post reschedule safeguard, and text-anchored inline client review comments.

## What Changes

1. **Durable SQLite WAL Job Leasing (`backend/src/job-store.js`, `backend/src/scheduler.js`)**:
   - Introduce an injectable `createJobStore(db)` over `workflow_jobs`, `workflow_dead_letters`, and `channel_rate_locks` using `BEGIN IMMEDIATE` transactions with idempotency deduplication, lease expiry reclamation, exponential retry backoff, dead-letter transitions, verification holds, and channel rate locks.
   - Wire `JobStore` cleanly alongside `publish_queue` in `backend/src/scheduler.js` to process `delayed_thread_item` (`1-120` min delays), `recurring_requeue` (`1-30` day intervals), and `verify_delivery` holds while honoring `OMNI_SCHEDULER_MODE=active|off` and `SIGTERM` graceful drain.

2. **Pure-Node Nostr Direct Channel (`backend/src/channels/adapters/nostr.js`)**:
   - Implement zero-dependency NIP-01 publishing with audited pure-JS BIP-340 Schnorr signing over secp256k1, Bech32 `nsec1...` decoding, SSRF-checked `wss://` relays, up to 100,000-character posts, NIP-10 thread replies (`e`/`p` tags), and injectable WebSocket transport for deterministic offline tests.
   - Register `nostr` as the 11th Tier-1 `$0` direct channel (27 total channels) across `registry.js`, `direct-publishers.js`, `connect-team.js`, `app.js`, and `mcp-server.js` (without adding new MCP tool names).

3. **Purely Additive SQLite Migration #32 (`backend/src/db.js`)**:
   - Guarded additive migration bumping `PRAGMA user_version` (`31 -> 32`) adding 10 tables (`workflow_jobs`, `workflow_dead_letters`, `channel_rate_locks`, `customers`, `channel_sets`, `signatures`, `tags`, `post_tags`, `channel_time_slots`, `post_inline_comments`) and additive columns on `social_connections` and `posts`.

4. **Agency, Composer, Time-Slot, Reschedule, Streak, Inline Review & Diagnostics APIs (`backend/src/app.js`, `backend/src/connect-team.js`)**:
   - Add workspace-scoped RBAC routes for Customers, Channel Sets, Signatures, Color Tags, Channel Time Slots + `POST /api/slots/find-next`, `PATCH /api/connections/direct/:id`, `GET /api/posts/streak`, `PATCH /api/posts/:id/reschedule` (with published-post `409` safeguard), `GET/POST /api/share/:token/comments`, and Admin/Owner workflow diagnostics (`GET /api/workflow-jobs`, `GET /api/workflow-jobs/dead-letters`).

## What Remains Unchanged

- All 25 original tables and Phase 0 columns remain intact; existing `publish_queue` semantics, `VERIFY_DELIVERY_PREFIX` non-duplication holds, 4-role RBAC ceilings, SHA-256 `share_links.review_binding` approval locks, and MCP tool names remain unchanged.
- `index.html` (< 70,000 B), strict zero-CDN CSP, white-first `shadcn/ui` + Geist tokens, Month/Week Calendar interiors, frozen brand assets, and Constitution Art. I.4 (Voice & Audio ON HOLD) remain untouched.
