# WORKFLOW: Scheduled Publishing, Queue Recovery & Graceful Shutdown
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: W-03, W-05, W-20, W-21, W-22, W-29, W-30, W-31, W-32

---

## Overview
Every 60 seconds (when `OMNI_SCHEDULER_MODE=active`), the backend scheduler recovers stuck `queued` rows, selects due `ready` posts across personal and team workspaces (respecting channel holds, DST gaps, failure backoff, and delivery-verification locks), dispatches eligible posts to BulkPublish MCP, updates post status + optional repeat drafts, and refreshes expiring OAuth tokens. Graceful shutdown drains any in-flight scheduler tick before closing SQLite.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Scheduler Worker (`scheduler.js`) | Executes 60s ticks with single-process `running` mutex |
| SQLite Database (`db.js`) | Stores `posts`, `publish_queue`, `social_connections`, `channel_publishing`, `retired_channel_slots`, `users` |
| BulkPublish MCP API | External Streamable HTTP JSON-RPC publisher (`list_channels`, `upload_media`, `create_post`, `publish_post`) |
| Server Process (`server.js`) | Manages lifecycle (`SIGTERM`/`SIGINT`) and drains active HTTP + scheduler work |
| Operator / Workspace Manager | Inspects `GET /api/queue`, triggers `POST /api/queue/:postId/retry`, toggles channel pause |

---

## Prerequisites
- `OMNI_SCHEDULER_MODE` is `'active'` (validated on boot before `openDb()`).
- SQLite DB opened at `user_version >= 25` with WAL and `busy_timeout = 5000`.
- For automated delivery: `BULKPUBLISH_API_KEY` (HTTPS URL), valid `BULKPUBLISH_OWNER_USER_ID`, and an active non-expired, non-paused `bulkpublish` connection matching workspace + platform + handle.

---

## Trigger
- Periodic: `startScheduler(db, 60000, { key: tokenKey })` after HTTP server `listen` callback (`server.js:33`).
- On-demand retry: `POST /api/queue/:postId/retry` (`app.js:2800`).
- Shutdown: `SIGTERM` or `SIGINT` (`server.js:46`).

---

## Workflow Tree

### STEP 1: Recover Stuck Queued Rows (`recoverStuckQueued`)
**Actor**: Scheduler Worker
**Action**: Marks `publish_queue` rows stuck in `state='queued'` for `>= 15 minutes` as `failed`, preserving any `delivery-verification-required:` prefix and tagging ordinary recoveries with `stuck-queued-recovered:` so they do not incur 1-hour backoff.
**Timeout**: 5s SQLite `busy_timeout`
**Output on SUCCESS**: Recovery count -> GO TO STEP 2
**Output on FAILURE**:
- `FAILURE(sqlite_error)`: Logged in `schedulerState.last_error`, tick ends -> retry next 60s interval.
**Observable states**:
- Customer/Operator sees: `GET /api/queue` shows `failed` with recovery or verification-required notice.
- Database: `publish_queue.state = 'failed'`, `processed_at = now`.

### STEP 2: Select Due Posts (`duePosts`)
**Actor**: Scheduler Worker
**Action**: Queries `posts WHERE status='ready' AND date <= karachiToday` in 500-row batches; filters out invalid `postClock` DST times, future Karachi instants, active `queued` rows, already-`published` rows (`processed_at >= updated_at`), `delivery-verification-required:` holds, `>= 3` failures or `< 1h` backoff, channel holds (`paused`/`missed`/`retired`), and unresolved `copy_paste` rows; sorts by true Karachi due instant; caps at 50 posts/tick.
**Output on SUCCESS**: Ordered `posts[]` (0..50) -> GO TO STEP 3

### STEP 3: Atomic Claim & Pre-Dispatch Guards (`runOnce`)
**Actor**: Scheduler Worker
**Action**: Re-reads fresh `posts` row, re-verifies `status='ready'` and due time and `channelHold`, inserts `publish_queue (state='queued')` (unique partial index prevents duplicate claim across processes), evaluates overdue >7d guard, `publishGuard()`, and `automatedDeliveryIssue()`.
**Output on SUCCESS**: Claimed `queueId` + verified `connection` -> GO TO STEP 4
**Output on FAILURE**:
- `FAILURE(unique_conflict)`: Another scheduler claimed post -> `skipped`, no queue row modified.
- `FAILURE(guard_blocked)`: No key / unsupported platform / overdue >7d / manual YouTube title -> `publish_queue.state = 'copy_paste'`.
- `FAILURE(media_invalid)`: Carousel or missing video on Reel/Short -> `publish_queue.state = 'failed'`.

### STEP 4: BulkPublish 4-Stage Dispatch (`publishPost`)
**Actor**: Scheduler Worker -> BulkPublish MCP
**Action**: Executes sequential JSON-RPC calls with `redirect: 'error'`, 1 MiB response cap, and `AbortSignal.timeout(15000)` (configurable 100–60000ms):
1. `list_channels` -> match exact `external_account_id` or unambiguous handle.
2. `upload_media` (if `post.media` present; requires public HTTPS URL).
3. `create_post` (`status: 'draft'`).
4. `onDeliveryAttempt`: Inside `BEGIN IMMEDIATE`, re-verifies post fields & `channel_publishing.revision`, then persists `publish_queue.detail = 'delivery-verification-required: ... provider_post_id: <id>'` BEFORE invoking `publish_post`.
5. `publish_post({ postId })` -> strict `parsePublishResponse(..., { confirmDelivery: true })`.
**Timeout**: `BULKPUBLISH_TIMEOUT_MS` (default 15s) per RPC step.
**Output on SUCCESS**: `{ state: 'published', provider_post_id, provider_post_url }` -> GO TO STEP 5
**Output on FAILURE**:
- `FAILURE(post_or_channel_changed_before_send)`: Unsubmitted claim deleted (`DELETE ... WHERE id=? AND state='queued' AND COALESCE(detail,'')=''`) -> `skipped`.
- `FAILURE(timeout_or_unconfirmed_after_publish_post)`: `publish_queue.state = 'failed'`, preserves `delivery-verification-required:` prefix -> blocks automatic retry to prevent double-posting.
- `FAILURE(pre_dispatch_error)`: `publish_queue.state = 'failed'`, eligible for backoff retry (up to 3 attempts).

### STEP 5: Persist Receipt, Update Post Status & Generate Repeat Draft
**Actor**: Scheduler Worker
**Action**: Updates `publish_queue` (`state`, `detail`, `processed_at`). On `'published'`, conditionally updates `posts SET status='posted'` ONLY if all content/schedule/scope columns still match the published snapshot; bumps `users.sync_version` for personal posts; generates next repeat `draft` via `saveRepeatDraft()` if `recycle IN (7, 14, 30)`.
**Output on FAILURE (`catch` in `runOnce`)**:
- **CRITICAL GUARD**: Catch block MUST ONLY mark `publish_queue` failed `WHERE id = ? AND state = 'queued'` AND MUST preserve `delivery-verification-required:%` via `CASE WHEN detail LIKE 'delivery-verification-required:%' THEN detail ELSE ? END`. It must NEVER clobber an already-written `'published'` receipt or erase a delivery-verification hold.

### STEP 6: Graceful Shutdown (`SIGTERM`/`SIGINT`)
**Actor**: Server Process (`server.js`)
**Action**: Stops scheduler interval, closes idle HTTP sockets, awaits both `server.close()` AND any in-flight `schedulerTimer.waitForIdle()` (bounded by 10s force timer), closes SQLite DB cleanly, exits `0`.

---

## Handoff Contracts

### Scheduler -> BulkPublish MCP
- **Endpoint**: `POST ${BULKPUBLISH_API_URL || 'https://mcp.bulkpublish.com/mcp'}`
- **Headers**: `Authorization: Bearer <BULKPUBLISH_API_KEY>`, `Content-Type: application/json`, `Accept: application/json, text/event-stream`
- **Payload**: `{ "jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": { "name": "list_channels|upload_media|create_post|publish_post", "arguments": {} } }`
- **Timeout**: 15s default (100ms–60000ms), `redirect: 'error'`, max 1 MiB response body.
- **On Timeout after `publish_post`**: Treated as `FAILURE(unconfirmed)` with `delivery-verification-required:` hold (never auto-retried).

---

## Cleanup Inventory
| Resource | Created at Step | Destroyed / Resolved By | Method |
|---|---|---|---|
| `publish_queue` `queued` row | Step 3 | Step 4 (`skipped`), Step 5 (terminal state), Step 1 (>15m recovery) | `DELETE` (unsubmitted only) or `UPDATE state` |
| Stream `reader` lock | Step 4 | `finally` block in `callTool` | `reader.releaseLock()` |
| Scheduler interval & in-flight tick | Boot | Step 6 (`SIGTERM`/`SIGINT`) | `clearInterval` + `await waitForIdle()` before `db.close()` |

---

## Reality Checker Findings
| # | Finding | Severity | Spec Section | Resolution |
|---|---|---|---|---|
| RC-1 | `scheduler.js:937` catch block overwrote `'published'` rows and erased `delivery-verification-required:` holds without `AND state = 'queued'` | Critical | Step 5 | Fixed in `scheduler.js` + regression test |
| RC-2 | `server.js:50-63` closed SQLite immediately on shutdown without waiting for an in-flight scheduler tick | High | Step 6 | Fixed via `timer.waitForIdle()` + graceful shutdown await |
| RC-3 | `POST /api/queue/:postId/retry` lacked `BEGIN IMMEDIATE` and `NOT LIKE 'delivery-verification-required:%'` on `DELETE` | High | Trigger / Step 5 | Fixed in `app.js` + regression test |
| RC-4 | `GET /api/queue` returned `can_retry: true` for failed carousels/invalid reels rejected with `400` on retry | Medium | Trigger | Fixed in `app.js` using `automatedDeliveryIssue()` |
| RC-5 | `scheduler.js:548` omitted `reader.releaseLock()` in `finally` | Low | Cleanup Inventory | Fixed in `scheduler.js` |
| RC-6 | `delivery-verification-required:` holds had no explicit operator "confirm/clear hold" endpoint (manual DB/delete escape) | High | Step 4 | **Fixed** via `POST /api/queue/:postId/resolve-hold` (`confirmed_published` / `confirmed_not_published`) + `can_resolve_hold` on `GET /api/queue` + regression test `WF-RC6` |

---

## Test Cases
| Test | Trigger | Expected Behavior |
|---|---|---|
| TC-01: Happy path publish | Due `ready` post, valid BulkPublish mock | `publish_queue.state='published'`, `posts.status='posted'`, `sync_version` bumped |
| TC-02: Post-publish DB error protection | DB failure after `publish_queue` marked `published` | `publish_queue` retains `state='published'` (never overwritten to `failed`) |
| TC-03: Delivery-verification hold preservation | Failure after `onDeliveryAttempt` writes `VERIFY_DELIVERY_PREFIX` | `detail` keeps `delivery-verification-required:` prefix; retry returns `409` |
| TC-04: Queue `can_retry` accuracy | Failed `ready` carousel post | `GET /api/queue` returns `can_retry: false` |
| TC-05: Graceful shutdown drain | Shutdown requested while `runOnce` in-flight | `waitForIdle()` resolves only after tick finishes before `db.close()` |
| TC-06: Explicit hold resolution (`RC-6`) | Owner/admin calls `POST /api/queue/:postId/resolve-hold` (`confirmed_published` or `confirmed_not_published`) | Editor/viewer `403`; active `<15m` queued attempt `409 DELIVERY_IN_PROGRESS`; `confirmed_published` atomically commits `published` + `posted` + `sync_version`/`audit_log`; `confirmed_not_published` clears `VERIFY_DELIVERY_PREFIX` so `/retry` succeeds |

## Open Questions
- None — explicit `POST /api/queue/:postId/resolve-hold` (`confirmed_published` vs `confirmed_not_published`) is now implemented, RBAC-enforced, audited, and locked by `WF-RC6`.
