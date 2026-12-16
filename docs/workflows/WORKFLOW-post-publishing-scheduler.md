# WORKFLOW: Scheduled Post Publishing, Repeat Drafts, MCP & Direct Publishers
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: OmniSocial Publishing Scheduler, Repeat Drafts, Hosted Carousels, MCP Server, Graceful Shutdown

---

## Overview
Evaluates due `ready` posts on a 60-second worker loop, atomically claims each eligible post in `publish_queue`, verifies publishing holds/channel ownership/media readiness, dispatches through BulkPublish MCP (or routes to `copy_paste` when unconfigured/unsupported), transitions confirmed deliveries to `posted`, optionally schedules the next repeat draft, and drains safely on `SIGTERM`/`SIGINT` without closing SQLite mid-tick.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Creator / Manager | Creates/approves `ready` posts, pauses/resumes channels, triggers manual retries |
| Backend Scheduler (`scheduler.js`) | Runs 60s `runOnce` + `refreshDueConnections` ticks and stuck-queued recovery |
| SQLite Database (`db.js`) | Enforces single-claim index, `channel_publishing` holds, `retired_channel_slots`, and transactional post transitions |
| BulkPublish MCP API | External Streamable HTTP MCP provider (`list_channels`, `upload_media`, `create_post`, `publish_post`) |
| Repeat Draft Service (`repeat-drafts.js`) | Creates deduplicated next-cycle `'draft'` posts after confirmed publication or manual trigger |
| MCP Agent Client (`mcp-server.js`) | Stdio JSON-RPC 2.0 caller creating/updating posts with parity guards |
| Process Manager (`server.js`) | Handles startup ordering and graceful `SIGTERM`/`SIGINT` drain |

---

## Prerequisites
- `OMNI_SCHEDULER_MODE` is `'active'` (when `'off'`, API runs with zero automatic publishing/renewal).
- SQLite DB initialized with WAL mode, `foreign_keys = ON`, and `idx_queue_one_queued_per_post`.
- For automated BulkPublish delivery: `BULKPUBLISH_API_KEY`, `BULKPUBLISH_OWNER_USER_ID`, and a `connected` BulkPublish row in `social_connections` for the exact workspace/platform/handle (not paused in `channel_publishing`).

---

## Trigger
1. Automated: `startScheduler(db, 60_000, { key })` immediate boot tick + 60s interval (`server.js:33`).
2. Manual retry: `POST /api/queue/:postId/retry` (`app.js:2800`) clears eligible `failed` rows (blocked with `409` if `delivery-verification-required:`).
3. Shutdown: `SIGTERM` / `SIGINT` (`server.js:46`).

---

## Workflow Tree

### STEP 1: Stuck-Queued Recovery & Due Post Selection
**Actor**: Scheduler (`scheduler.js:211, 141-206`)
**Action**: Marks `publish_queue` rows stuck in `queued` >15m as `failed` (`stuck-queued-recovered:...`, preserving any `delivery-verification-required:` detail), then queries up to 50 due `ready` posts ordered by Karachi-normalized due instant.
**Timeout**: 5s SQLite `busy_timeout`
**Input**: `{ now: Date, env: ProcessEnv }`
**Output on SUCCESS**: `Post[]` (max 50, excluding paused/missed/retired holds, invalid DST wall times, active `queued`, already `published` for current `updated_at`, `delivery-verification-required:`, or 3x/1h failed backoff) -> GO TO STEP 2
**Output on FAILURE**:
  - `FAILURE(db_error)`: SQLite busy/I/O error -> log error in `schedulerState.last_error`, release `running` lock, retry on next 60s tick.

**Observable states during this step**:
  - Customer sees: Post remains `Ready` in Queue.
  - Operator sees: `/health` shows `scheduler.running = true`.
  - Database: Stuck rows transitioned to `failed` with millisecond `processed_at`.
  - Logs: Only unexpected errors logged; quiet mode suppresses routine noise.

---

### STEP 2: Atomic Queue Claim & Publish Guard
**Actor**: Scheduler (`scheduler.js:825-885`)
**Action**: Re-validates `postClock.problem`, `channelHold(post)`, and inserts `{ post_id, state: 'queued' }` under partial unique index `idx_queue_one_queued_per_post`. Evaluates `publishGuard(db, post, env)` (owner, connection, channel pause/hold, >7d stale overdue, carousel/media readiness, X weighted length, YouTube title).
**Timeout**: 5s SQLite `busy_timeout`
**Input**: `{ post: Post }`
**Output on SUCCESS**: `{ queueId: number, guard: { ok: true, connection } }` -> GO TO STEP 3
**Output on FAILURE**:
  - `FAILURE(concurrent_claim)`: `UNIQUE constraint failed` on `publish_queue(post_id)` -> skip post silently, no cleanup needed.
  - `FAILURE(channel_hold_race)`: Channel paused/missed between Step 1 and `publishGuard` (`guard.hold` truthy) -> DELETE unsubmitted `queued` row (`WHERE id = ? AND state = 'queued' AND detail NOT LIKE 'delivery-verification-required:%'`), skip post without writing spurious `copy_paste`.
  - `FAILURE(copy_paste_fallback)`: Key/connection missing, unsupported platform, >7d stale, explicit YouTube title, or carousel -> UPDATE `publish_queue` to `state = 'copy_paste'` with plain English detail.
  - `FAILURE(permanent_validation)`: Invalid media/reel/X-length -> UPDATE `publish_queue` to `state = 'failed'`.

**Observable states during this step**:
  - Customer sees: Post `Ready`; if fallback, Queue shows `Copy & paste` badge with reason.
  - Operator sees: `publish_queue` row created in `queued` or `copy_paste`.
  - Database: Single active `queued` row per `post_id`.
  - Logs: None on routine fallback.

---

### STEP 3: BulkPublish Prepare (`list_channels` -> `upload_media` -> `create_post`)
**Actor**: Scheduler -> BulkPublish MCP (`scheduler.js:540-698`)
**Action**: Calls `list_channels` (exact `external_account_id` or unique normalized handle match), optionally `upload_media`, then `create_post` (`status: 'draft'`). Every step checks `toolError()` (including non-`isError` failure payloads such as `ok: false`, `status: 'failed'`, or `plainFail` text).
**Timeout**: `BULKPUBLISH_TIMEOUT_MS` (default 15s, clamped 100ms–60s) per tool call; 1 MiB response body cap; `redirect: 'error'`; reader released/cancelled in `finally`.
**Input**: `{ channelId, content: effectiveText(post), mediaFileIds, platformSpecific }`
**Output on SUCCESS**: `{ providerPostId }` -> GO TO STEP 4
**Output on FAILURE**:
  - `FAILURE(timeout | network | provider_error)`: Before `publish_post` is ever called -> safe `state = 'failed'` (retryable after 1h up to 3x); no `VERIFY_DELIVERY_PREFIX` needed.
  - `FAILURE(channel_ambiguous)`: Handle ambiguous or missing -> `state = 'copy_paste'` (never guesses channel).

**Observable states during this step**:
  - Customer sees: Post remains `Ready`.
  - Operator sees: `publish_queue.state = 'queued'`.
  - Database: No `delivery-verification-required:` marker yet.
  - Logs: Key redacted from all error strings.

---

### STEP 4: Pre-Dispatch Lock & Irreversible `publish_post` Handoff
**Actor**: Scheduler -> SQLite -> BulkPublish MCP (`scheduler.js:700-740, 854-884`)
**Action**: Inside `BEGIN IMMEDIATE`, re-verifies post snapshot unchanged (`beforeProviderStep`) and channel still unpaused with matching revision, then commits `detail = 'delivery-verification-required: ...'` onto the `queued` row. Only after commit executes `publish_post({ postId })` and validates response with `parsePublishResponse(..., { confirmDelivery: true })`.
**Timeout**: `BULKPUBLISH_TIMEOUT_MS` (default 15s)
**Input**: `{ postId: providerPostId }`
**Output on SUCCESS**: `{ ok: true, detail, provider_post_id, provider_post_url }` -> GO TO STEP 5
**Output on FAILURE**:
  - `FAILURE(pre_dispatch_drift)`: Post edited or channel paused during Step 3 -> DELETE unsubmitted `queued` row (`state = 'skipped'`), leave post `Ready` (or edited state), no retry penalty.
  - `FAILURE(timeout | unconfirmed | http_5xx)`: Provider may have published -> UPDATE `publish_queue` to `state = 'failed'` keeping `delivery-verification-required:` prefix -> permanent retry hold until verified.

**Observable states during this step**:
  - Customer sees: On unconfirmed outcome, Queue shows "Delivery unconfirmed — check destination before retrying or marking posted."
  - Operator sees: `publish_queue.state = 'failed'`, `detail LIKE 'delivery-verification-required:%'`.
  - Database: Hold prevents both automatic retry and blind `PUT /api/posts/:id { status: 'posted' }`.
  - Logs: Redacted provider summary in `publish_queue.detail`.

---

### STEP 5: Atomic Delivery Commit & Repeat Draft
**Actor**: Scheduler + Repeat Drafts (`scheduler.js:892-932`, `repeat-drafts.js:23-81`)
**Action**: Inside `BEGIN IMMEDIATE`, updates `publish_queue` to `state = 'published'` AND transitions `posts.status = 'posted'` (with millisecond `updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')` if snapshot unchanged, else bumps `updated_at` by +1s) AND bumps `users.sync_version` for personal posts. After commit, if `moved` and `post.recycle` in `[7,14,30]`, invokes `saveRepeatDraft` (which re-reads full post row inside `BEGIN IMMEDIATE` and deduplicates).
**Timeout**: 5s SQLite `busy_timeout`
**Input**: `{ queueId, post, outcome }`
**Output on SUCCESS**: Post `posted`, receipt persisted, repeat draft created if eligible -> DONE
**Output on FAILURE**:
  - `FAILURE(tx_error)`: Roll back via `rollbackIfActive(db)`. `catch` handler MUST NEVER overwrite `state = 'published'` or strip `delivery-verification-required:` on `publish_queue`.

---

### ABORT_CLEANUP: Graceful Shutdown & Unhandled Error Recovery
**Triggered by**: `SIGTERM` / `SIGINT` (`server.js:46-66`) or per-post exception (`scheduler.js:933-940`)
**Actions (in order)**:
  1. On signal: stop scheduler interval, close idle HTTP connections, close HTTP server, and await in-flight scheduler tick drain (bounded by 10s force timer) BEFORE calling `db.close()`.
  2. On per-post error: update `publish_queue` ONLY `WHERE id = ? AND state = 'queued'`, preserving `delivery-verification-required:` if already stamped, and NEVER overwriting `state = 'published'`.
  3. On `server.on('error')` (e.g. `EADDRINUSE`): close SQLite cleanly before `process.exit(1)`.
**What customer sees**: Active delivery completes cleanly or preserves exact verification hold without duplicate publishing.
**What operator sees**: Clean process exit without `ERR_SQLITE_ERROR: database is not open` or lost receipts.

---

## State Transitions
```
[ready] -> (claim) -> queue:[queued] -> (guard fail) -> queue:[copy_paste] (post stays ready)
[ready] -> (claim) -> queue:[queued] -> (channel hold race) -> queue:[deleted] (post stays ready)
[ready] -> (claim) -> queue:[queued] -> (pre-publish fail) -> queue:[failed] (retryable 3x / 1h)
[ready] -> (claim) -> queue:[queued + VERIFY_PREFIX] -> (unconfirmed publish) -> queue:[failed + VERIFY_PREFIX] (held)
[ready] -> (claim) -> queue:[queued + VERIFY_PREFIX] -> (confirmed publish, atomic TX) -> queue:[published] + post:[posted]
```

---

## Handoff Contracts

### Scheduler -> BulkPublish MCP
**Endpoint**: `POST ${BULKPUBLISH_API_URL}` (`https://mcp.bulkpublish.com/mcp`)
**Payload**:
```json
{
  "jsonrpc": "2.0",
  "id": "number",
  "method": "tools/call",
  "params": {
    "name": "list_channels | upload_media | create_post | publish_post",
    "arguments": {}
  }
}
```
**Success response**: JSON-RPC `result` with explicit `published`/`posted`/`live` confirmation for `publish_post` (no `isError`, no `ok: false`, no failure text).
**Failure response**: JSON-RPC `error`, `result.isError: true`, `ok: false`, non-2xx HTTP, empty/unparseable body, or timeout.
**Timeout**: `BULKPUBLISH_TIMEOUT_MS` (default 15s, max 60s) — treated as `delivery-verification-required:` if raised during `publish_post`.

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| `publish_queue` `queued` row | Step 2 | Step 2/4/5 or `ABORT_CLEANUP` | `DELETE` (unsubmitted hold/skip) or `UPDATE state='failed'` |
| HTTP response stream reader | Step 3/4 | `callTool` `finally` | `reader.cancel()` + `reader.releaseLock()` |
| Scheduler interval & active tick | Server boot | `SIGTERM`/`SIGINT` | `clearInterval` + `await scheduler.stop()` before `db.close()` |
| BulkPublish remote draft/media | Step 3 | Remote provider (manual) | Known limitation: BulkPublish MCP has no verified delete tool |

---

## Reality Checker Findings

| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-A1 | `scheduler.js:892-940` wrote `publish_queue='published'` and `posts='posted'` in separate autocommit queries, and `catch` overwrote `published` & `VERIFY_DELIVERY_PREFIX` with `failed` | Critical | Step 5 & ABORT_CLEANUP | Fixed: atomic `BEGIN IMMEDIATE` commit + guarded `catch` preserving `published` and `VERIFY_DELIVERY_PREFIX` |
| RC-A2 | `scheduler.js:850,872` wrote spurious `copy_paste` row when channel was paused between `channelHold` and `publishGuard` | High | Step 2 | Fixed: delete unsubmitted `queued` claim and skip when `guard.hold` is set |
| RC-A3 | `scheduler.js:258-309,582` `toolError()` missed non-`isError` failure JSON (`ok:false`, `status:'failed'`, `plainFail`), letting failed `create_post` reach `publish_post` | Medium | Step 3 | Fixed: attach `code: 'provider_error'` on explicit failure branches in `parsePublishResponse` |
| RC-A4 | `server.js:50-63` closed SQLite & exited immediately on `SIGTERM` while a scheduler tick was in-flight; `server.on('error')` leaked open DB | High | ABORT_CLEANUP | Fixed: `startScheduler` exposes `stop()` drain promise; `server.js` drains tick before `db.close()` |
| RC-A5 | `scheduler.js:548-558` `callTool` stream reader lacked `try/finally` release/cancel | Medium | Cleanup Inventory | Fixed: added `try/finally` cancel + releaseLock |
| RC-A6 | `scheduler.js:900` and `mcp-server.js:638,856` used second-precision `datetime('now')` for `posts.updated_at`, breaking same-second comparisons with ms `publish_queue` | High | Step 5 & MCP | Fixed: switched to `strftime('%Y-%m-%d %H:%M:%f', 'now')` |
| RC-A7 | `mcp-server.js:494-642` bypassed `postClock.problem()`, `automatedDeliveryIssue()`, `WhatsApp Business` feed block, and `pendingDelivery()` | High | MCP Server | Fixed: enforced all four parity guards in `create_post` and `update_post_status` |
| RC-A8 | `repeat-drafts.js:37,67-78` cloned stale pre-lock post snapshot & used bare `ROLLBACK`; `carousel-references.js:203-204,253` sent HTTP response before `ROLLBACK` & used bare `ROLLBACK` | Medium | Step 5 / Carousel | Fixed: full row re-read inside `BEGIN IMMEDIATE`, `rollbackIfActive(db)`, rollback before sending HTTP error |
| RC-A9 | `direct-publishers.js:1918-1934,1637-1717` collided with OmniSocial `post.status='ready'` on WordPress, routed video URLs to Telegram `sendPhoto`, misclassified HTTP 200 non-JSON, and omitted `platform_meta` camelCase fallbacks | High | Direct Publishers | Fixed: ignore OmniSocial queue statuses (`ready`/`review`/`posted`) on WordPress in favor of `meta/config.status`, route Telegram videos to `sendVideo`, classify HTTP 200 non-JSON as `invalid_response`, add `platform_meta` fallbacks |
| RC-A10 | `youtube-comments.js:103-107` swallowed `TimeoutError` during error-body read as `503` instead of `504` | Low | YouTube Comments | Fixed: rethrow `AbortError`/`TimeoutError` in `respondProviderFailure` so outer handler returns `504` |

---

## Test Cases

| Test | Trigger | Expected behavior |
|---|---|---|
| TC-A01: Atomic publish commit & catch preservation | Simulated error after `onDeliveryAttempt` or during commit | `publish_queue` never overwrites `published` to `failed` and never strips `delivery-verification-required:` |
| TC-A02: Channel pause race between selection & guard | Pause channel after `duePosts` check before `publishGuard` | Unsubmitted `queued` row deleted; zero `copy_paste` row written |
| TC-A03: Non-`isError` failure JSON on `create_post` | Mock returns `{ result: { content: [{ text: '{"ok":false,"postId":123}' }] } }` | `toolError` catches failure; `publish_post` is never called |
| TC-A04: Graceful shutdown drains in-flight tick | Slow `runOnce` tick in progress when `stop()` is invoked | `stop()` waits until active tick settles before resolving |
| TC-A05: MCP readiness, DST clock, WhatsApp & `pendingDelivery` parity | MCP `create_post`/`update_post_status` with DST gap, image-only reel, WhatsApp ready, or `pendingDelivery` | All 4 rejected cleanly with structured error messages |
| TC-A06: Millisecond `updated_at` same-second retry | Queue fails at `.100` then post updated at `.500` in same second | `posts.updated_at` > `publish_queue.processed_at` |
| TC-A07: `repeat-drafts.js` re-reads fresh post inside TX | Source post edited between caller read and `saveRepeatDraft` | Repeat draft copies latest DB content/workspace |
| TC-A08: `direct-publishers.js` WordPress `ready` + Telegram video + HTTP 200 non-JSON | Pass OmniSocial `post.status='ready'` to WP, `.mp4` to Telegram, non-JSON 200 to Telegram | WP uses `config.status`, Telegram calls `sendVideo`, non-JSON 200 returns `code:'invalid_response'` |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | Single writer process per SQLite database | Verified: `BACKEND.md` single-writer rule | Multi-writer requires external lock/Postgres |
| A2 | BulkPublish MCP `publish_post` has no remote delete/rollback API | Verified: `scheduler.js:413-430` | Orphaned remote drafts require manual cleanup in BulkPublish UI |
| A3 | `direct-publishers.js` remains an opt-in standalone module until credential storage is specced | Verified: `PROGRESS.md:298` | Must not auto-dispatch without separate credential/consent spec |

## Open Questions
- Should a future admin-only endpoint allow explicitly clearing a verified `delivery-verification-required:` hold with an audit note after operator inspection on BulkPublish? (Kept strict/fail-closed per existing tests `Unconfirmed provider delivery is not retried automatically or from the API`.)

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Initial discovery audit found RC-A1 through RC-A10 | Spec approved; all 10 findings fixed and covered by automated tests |
