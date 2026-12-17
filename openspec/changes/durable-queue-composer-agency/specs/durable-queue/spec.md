## ADDED Requirements

### Requirement: Durable SQLite WAL Job Leasing and Recovery
The backend SHALL provide an injectable SQLite WAL `JobStore` (`backend/src/job-store.js`) over `workflow_jobs`, `workflow_dead_letters`, and `channel_rate_locks` using `BEGIN IMMEDIATE` transactions. It MUST enforce `idempotency_key` deduplication, claim due jobs with lease expiry, and support lease extension, retries, verification holds, dead-letter transitions, expired-lease reclamation, and channel rate locks.

#### Scenario: Idempotent enqueue and crash lease recovery
- **WHEN** a job is enqueued twice with the same `idempotency_key`, claimed by worker A, and left uncompleted past `lease_until`
- **THEN** the second enqueue returns the existing job without duplicating it, and calling `reclaimExpiredLeases()` returns the job to `pending` so worker B can claim and complete it safely.

#### Scenario: Exhausted retries move to dead-letter queue
- **WHEN** a leased job fails on its final allowed attempt (`attempt >= max_attempts`) or calls `moveToDeadLetter()`
- **THEN** the job transitions to `dead_letter` and an immutable forensic entry is inserted into `workflow_dead_letters` with the payload and last error.

### Requirement: Pure-Node Nostr Direct Publishing Adapter
The backend SHALL implement a zero-dependency NIP-01 Nostr adapter (`backend/src/channels/adapters/nostr.js`) with pure-JS BIP-340 Schnorr signing over secp256k1 and Bech32 `nsec1` decoding. It MUST register `nostr` as the 11th Tier-1 `$0` direct channel (27 total), enforce `wss://` SSRF validation on relays, support up to 100,000-character posts and NIP-10 thread replies, and redact private keys.

#### Scenario: Official BIP-340 signing and NIP-01 relay publish
- **WHEN** the Nostr adapter signs a 32-byte event hash using BIP-340 Schnorr and publishes a root note with follow-up thread items over configured `wss://` relays
- **THEN** signatures pass official BIP-340 verification vectors, thread replies include NIP-10 `e`/`p` tags, and raw `nsec` secrets never appear in API responses, storage plaintext, or error messages.

#### Scenario: SSRF rejection on relay URLs
- **WHEN** a caller supplies a `ws://`, `http://`, loopback, private-IP, or metadata relay URL
- **THEN** validation rejects the configuration with HTTP `400` and makes zero outbound socket connections.

### Requirement: Delayed Threads, Recurring Requeue, and Scheduler Integration
The scheduler (`backend/src/scheduler.js`) SHALL integrate `JobStore` alongside `publish_queue` while keeping existing publishing 100% backward compatible. It MUST reclaim expired leases, process `delayed_thread_item` jobs (`1-120` min delays), `recurring_requeue` jobs (`1-30` day intervals), and `verify_delivery` holds without duplicate sends, and honor `OMNI_SCHEDULER_MODE` and `SIGTERM` drain.

#### Scenario: Post with delayed thread items and recurring interval publishes
- **WHEN** a ready post with `thread_items`, `thread_delay_minutes > 0`, and `repeat_every_days` (`1-30`) is published by `runOnce()`
- **THEN** follow-up `delayed_thread_item` jobs are enqueued at staggered UTC timestamps and a `recurring_requeue` job creates the next scheduled draft on the next open slot without duplicating any delivery-uncertain hold.

### Requirement: Composer, Agency, Time-Slot, and Inline Review APIs
The backend SHALL add additive migration #32 (`PRAGMA user_version = 32`) and workspace-scoped RBAC REST routes for Customers, Channel Sets, Signatures, Color Tags, Channel Time Slots with `find-next`, direct channel lifecycle updates (`custom_name`, `disabled`, `customer_id`, `extra_settings`), posting streaks, reschedule with a published-post `409` safeguard, inline share comments, and workflow diagnostics.

#### Scenario: Published-post reschedule safeguard
- **WHEN** any user sends `PATCH /api/posts/:id/reschedule` targeting a post whose status is `posted`
- **THEN** the server rejects the request with HTTP `409` (`POST_ALREADY_PUBLISHED`) and leaves the published post untouched.

#### Scenario: Inline anchored comments preserve SHA-256 review binding
- **WHEN** a reviewer reads or submits an anchored comment via `GET/POST /api/share/:token/comments` with `anchor_start`, `anchor_end`, `quote_text`, and `body`
- **THEN** the server validates the active share token and `review_binding` without modifying the post status or weakening approval binding checks.
