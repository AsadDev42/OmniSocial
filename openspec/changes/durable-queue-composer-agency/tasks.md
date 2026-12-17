## 1. OpenSpec & Schema Migration
- [x] Author `openspec/changes/durable-queue-composer-agency` proposal, tasks, and `durable-queue` spec.
- [x] Append guarded additive migration #32 (`PRAGMA user_version = 32`) in `backend/src/db.js` adding 10 Phase 1 tables plus additive columns on `social_connections` and `posts`.

## 2. Durable JobStore & Scheduler Integration
- [x] Implement `backend/src/job-store.js` (`createJobStore(db)`) with `BEGIN IMMEDIATE` WAL leasing, idempotency deduplication, lease expiry reclamation, retries, verification holds, dead-letter queue, and channel rate locks.
- [x] Wire `JobStore` into `backend/src/scheduler.js` alongside `publish_queue` for `delayed_thread_item`, `recurring_requeue`, and `verify_delivery` holds with `OMNI_SCHEDULER_MODE` and `SIGTERM` drain support.

## 3. Pure-Node Nostr Direct Adapter (11th `$0` Direct Channel)
- [x] Implement `backend/src/channels/adapters/nostr.js` with pure-JS BIP-340 Schnorr signing over secp256k1, Bech32 `nsec1` decoding, SSRF-checked `wss://` relays, NIP-01 notes up to 100,000 chars, and NIP-10 thread replies.
- [x] Register `nostr` across `registry.js`, `direct-publishers.js`, `connect-team.js`, `app.js`, and `mcp-server.js` (27 channels, 11 Tier-1 direct).

## 4. Phase 1 Agency, Composer & Review REST APIs
- [x] Add `PATCH /api/connections/direct/:id` lifecycle controls (`custom_name`, `disabled`, `customer_id`, `extra_settings`).
- [x] Add workspace-scoped CRUD routes for Customers, Channel Sets, Signatures, Color Tags, Channel Time Slots + `POST /api/slots/find-next`, and Admin/Owner workflow diagnostics (`GET /api/workflow-jobs*`).
- [x] Enhance `/api/posts` with `thread_items` (<=25), `alt_texts`, `post_group_id`, `signature_id`, `customer_id`, `repeat_every_days` (1-30), `thread_delay_minutes` (0-120), `tag_ids`, `GET /api/posts/streak`, `PATCH /api/posts/:id/reschedule` (with published-post 409 safeguard), and `GET/POST /api/share/:token/comments`.

## 5. Frontend Parity & Verification
- [x] Coordinate with Phase 1 frontend (`composer-rich.js`, `automations-ui.js`, `channel-connect.js`, `sw.js` `omnisocial-v41-r200`) and update `docs/workflows/REGISTRY.md` + `docs/product/diagrams/technical-architecture.drawio`.
- [x] Add `backend/test/phase1-queue-composer-agency.test.js` covering JobStore, BIP-340 official vectors + Nostr NIP-01, agency/composer endpoints, published-post safeguard, delayed threads/recurring requeue, and inline anchored share comments, then run full `npm test` and strict OpenSpec validation.
