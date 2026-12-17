# WORKFLOW: Direct Zero-Audit Publishing (10 Adapters)

> Current Hashnode boundary: [Hashnode Pro is required for GraphQL reads and writes](https://hashnode.com/changelog/2026-05-13-graphql-api-paid-access). Manual posting remains separate. Earlier free-API claims below are historical and do not describe current access.
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect (with Reality Checker pass)
**Status**: Approved
**Implements**: W-47 (`GET /api/connections/direct/capabilities`, `POST /api/connections/direct`, `backend/src/direct-publishers.js`, `backend/src/scheduler.js`)

---

## Overview
Connects and executes zero-audit ($0/mo) direct publishing channels across 10 official APIs/webhooks (Bluesky ATProto, Mastodon REST, Telegram Bot API, Discord Webhook, WordPress REST v2, Dev.to Forem v1, Hashnode GraphQL, Listmonk REST, Slack Webhook, Lemmy API v3) while enforcing honest Tier-4 manual boundaries (Facebook Group, X, Skool, Medium), AES-256-GCM credential encryption at rest, public DNS SSRF guards, and atomic delivery-verification holds.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Workspace Owner / Admin | Queries capabilities and connects/rotates/disconnects direct channel credentials |
| Express API (`connect-team.js`) | Enforces RBAC (`admin+`), canonicalizes platform aliases, validates config, encrypts credentials |
| SQLite (`db.js` v30) | Persists encrypted `social_connections` (`provider='direct'`), `channel_publishing`, `publish_queue`, `audit_log` |
| Scheduler (`scheduler.js`) | Resolves due posts, enforces holds/ambiguity/expiry guards, dispatches `publishDirectConnectionPost()` |
| Direct Publishers (`direct-publishers.js`) | Validates post payload, resolves public DNS (SSRF check), triggers `onBeforeSend`, posts with `redirect:'error'` |
| External Platform API | Receives direct HTTPS POST and returns confirmed post ID/URL or error |

---

## Prerequisites
- Authenticated user with active `owner` or `admin` role in target workspace.
- Valid `TOKEN_ENCRYPTION_KEY` configured on server (32-byte AES-256-GCM key).
- Target direct platform in `SUPPORTED_DIRECT_PLATFORMS` (10 supported adapters); Tier-4 platforms fail closed to `copy_paste`.

---

## Trigger
1. Capability discovery: `GET /api/connections/direct/capabilities`
2. Channel credential save/update: `POST /api/connections/direct`
3. Scheduled dispatch: `startScheduler()` 60s tick -> `duePosts(db, env, now, opts)` -> `runOnce()` -> `publishDirectConnectionPost()`

---

## Workflow Tree

### STEP 1: Direct Connection Intake & Encrypted Save
**Actor**: Express API (`connect-team.js`)
**Action**: Authenticate caller, verify `admin+` workspace role, reject unknown query/body fields, canonicalize all 10 platform aliases (`DIRECT_ALIASES`), validate handle shape, run `validateDirectPublishConfig(platform, config)` (public HTTPS root/webhook rules, no credentials in URL, strict field validation), encrypt normalized JSON with AES-256-GCM (`encryptToken`), and upsert inside `BEGIN IMMEDIATE` + write `audit_log`.
**Timeout**: Synchronous (< 500ms; SQLite `busy_timeout = 5000ms`)
**Input**: `{ platform: string, handle: string, config: object, workspace_id?: number }`
**Output on SUCCESS**: `201` (new) or `200` (updated) `{ ok: true, connection: publicConnection }` (never returns secrets) -> READY FOR STEP 2
**Output on FAILURE**:
  - `FAILURE(validation_error)`: unsupported platform / bad handle / invalid config -> return `400 { error, code?, errors? }`, no DB writes
  - `FAILURE(auth_or_rbac)`: missing session or role `< admin` -> return `401` / `403`, no DB writes
  - `FAILURE(missing_key)`: `TOKEN_ENCRYPTION_KEY` unset -> return `500`, no DB writes
  - `FAILURE(concurrent_write)`: two simultaneous connects for same `(workspace_id, platform, omni_norm(handle))` -> serialized by `BEGIN IMMEDIATE`, second updates cleanly without duplicate rows
**Observable states during this step**:
  - Customer sees: Connected direct channel badge in `#accounts` / `#connect` (no secret echoed)
  - Operator sees: `connection.connected` row in `audit_log` with `provider='direct'`
  - Database: `social_connections.status = 'connected'`, `access_token_enc = <AES-256-GCM>`, `scopes = 'direct'`
  - Logs: Standard request log; secrets redacted

---

### STEP 2: Scheduler Resolution, Hold & Calendar Expiry Guard
**Actor**: Scheduler (`scheduler.js`: `duePosts` -> `publishGuard` -> `resolveDirectConnection`)
**Action**: Select due `ready` posts (passing `opts` including `tokenKey` through `duePosts` so `copy_paste` posts recover when a direct channel is connected), look up active `provider='direct'` rows matching canonical or normalized direct platform, reject invalid/impossible calendar `token_expires_at` dates (e.g. `2026-02-30`) and expired tokens, reject ambiguous multi-account or multi-workspace direct matches, verify `publishingHoldLookup(db)(post)` (`paused` / `missed` / `retired`), and claim post atomically in `publish_queue` (`state='queued'`).
**Timeout**: Per-tick DB guard (< 5s `busy_timeout`)
**Input**: `post` row + `db` + `env` + `opts`
**Output on SUCCESS**: `{ ok: true, mode: 'direct', connection }` -> GO TO STEP 3
**Output on FAILURE**:
  - `FAILURE(channel_hold)`: paused/missed/retired -> `state='skipped'`, delete unsubmitted `publish_queue` claim
  - `FAILURE(ambiguous_connection)`: multiple direct handles or multiple workspace connections -> `state='copy_paste'` with explicit disambiguation detail
  - `FAILURE(missing_key_or_decrypt)`: encryption key unavailable or corrupt ciphertext -> `state='failed'`, no network call
  - `FAILURE(concurrent_claim)`: another worker inserted `queued` row -> `UNIQUE` catch -> `state='skipped'`
**Observable states during this step**:
  - Customer sees: Post stays `ready` (or `copy_paste` if disambiguation needed)
  - Operator sees: `publish_queue` row `state='queued'`
  - Database: `publish_queue.state = 'queued'`, `detail = NULL`
  - Logs: None until tick summary

---

### STEP 3: Pre-Send Validation, DNS SSRF Guard & Point-of-No-Return Handoff
**Actor**: `publishDirectConnectionPost()` -> `publishDirectPost()` -> `postJson()`
**Action**:
1. Run `beforeProviderStep()` to verify saved post fields and connection `queue_revision` are unchanged.
2. Validate config and post payload (`caption_empty`, `caption_too_long`, `media_unsupported`, etc.) before any network call.
3. Resolve target hostname via `verifyPublicDnsHost()` (`dns.promises.lookup(..., { all: true })` / injectable `lookupImpl`) and block any IPv4/IPv6 loopback, RFC1918 private, link-local/cloud-metadata (`169.254.169.254`), CGNAT (`100.64.0.0/10`), multicast, ULA (`fc00::/7`), or IPv4-mapped IPv6 (`::ffff:127.0.0.1`) IP with code `ssrf_blocked`.
4. (Bluesky only): execute reversible `com.atproto.server.createSession` first (with DNS SSRF check, WITHOUT arming delivery hold).
5. Invoke `onBeforeSend()` -> `onDeliveryAttempt(pending)` inside `BEGIN IMMEDIATE`, re-running `beforeProviderStep()` and writing `delivery-verification-required:` to `publish_queue.detail` immediately before the irreversible publish `fetchImpl(..., { redirect: 'error', signal: AbortSignal.timeout(timeoutMs) })`.
6. Read response capped at `1 MiB` (`MAX_RESPONSE_BYTES`), redact all secrets, and parse confirmed provider post ID/URL.
**Timeout**: `DIRECT_PUBLISH_TIMEOUT_MS` / `BULKPUBLISH_TIMEOUT_MS` clamped `[100ms, 60000ms]` (default `15000ms`)
**Input**: `{ platform, post, config, fetchImpl, lookupImpl, onBeforeSend, timeoutMs, now }`
**Output on SUCCESS**: `{ ok: true, state: 'published', detail, provider_post_id, provider_post_url }` -> GO TO STEP 4
**Output on FAILURE**:
  - `FAILURE(pre_send_validation | ssrf_blocked)`: `deliveryPending` is empty -> `publish_queue.state='failed'` WITHOUT `delivery-verification-required:` hold (retryable after fixing post/config)
  - `FAILURE(post_or_channel_changed_before_send)`: `onBeforeSend` throws `{ postChanged | channelChanged }` before `deliveryPending` set -> `ABORT_CLEANUP` (`state='skipped'`, delete unsubmitted queue row)
  - `FAILURE(timeout | network_error | ambiguous_http_error after send)`: `deliveryPending` is armed -> `publish_queue.state='failed'` WITH `delivery-verification-required:` prefix blocking blind automated retries
  - `FAILURE(tier4_manual_only)`: returns `state='copy_paste'` with honest boundary explanation
**Observable states during this step**:
  - Customer sees: Delivery record with exact error or `Verify on <platform> before retrying` notice
  - Operator sees: `publish_queue.state = 'failed'` or `'copy_paste'`
  - Database: `publish_queue` updated with redacted detail; `posts.status` remains `'ready'`
  - Logs: Secret-redacted error detail only

---

### STEP 4: Atomic Publish Commit & Repeat Draft Hook
**Actor**: Scheduler (`scheduler.js`)
**Action**: Inside `BEGIN IMMEDIATE`, mark `publish_queue.state='published'`, conditionally transition `posts.status='posted'` ONLY if all saved post columns still match the published snapshot (bumping `posts.updated_at + 1s` if edited mid-flight so the newer edit stays `ready`), and bump `users.sync_version` for personal posts. If `recycle` in `[7, 14, 30]`, invoke `saveRepeatDraft()`.
**Timeout**: Synchronous SQLite transaction (< 5s `busy_timeout`)
**Output on SUCCESS**: Post `posted`, receipt saved.
**Output on FAILURE**: Rollback transaction; outer `catch` preserves any `delivery-verification-required:` hold without overwriting `published`.

---

### ABORT_CLEANUP: Unsubmitted Direct Claim Release
**Triggered by**: `channel_hold`, `postChanged`, or `channelChanged` prior to `onBeforeSend`.
**Actions**:
1. `DELETE FROM publish_queue WHERE id=? AND state='queued' AND COALESCE(detail,'')=''` (never deletes a row once `delivery-verification-required:` is written).
2. Return `{ state: 'skipped' }`; post remains `ready`.
**What customer sees**: Post remains scheduled cleanly with no spurious failure record.
**What operator sees**: Clean `skipped` counter in `schedulerState.last_results`.

---

## State Transitions
```
social_connections: [absent] -> (POST /api/connections/direct) -> [connected (provider='direct')] -> (DELETE /api/connections/:id) -> [disconnected]
publish_queue:      [queued] -> (pre-send fail / ssrf_blocked) -> [failed (retryable)]
publish_queue:      [queued] -> (channel/post changed pre-send) -> [deleted / skipped]
publish_queue:      [queued] -> (onBeforeSend armed -> timeout/err) -> [failed (delivery-verification-required: hold)]
publish_queue:      [queued] -> (onBeforeSend armed -> provider 2xx) -> [published] + posts[ready -> posted]
```

---

## Handoff Contracts

### Client -> Express API (`POST /api/connections/direct`)
**Endpoint**: `POST /api/connections/direct`
**Payload**: `{ "platform": "string", "handle": "string", "config": { "...": "adapter-specific" }, "workspace_id": "number (optional)" }`
**Success response**: `201`/`200` `{ "ok": true, "connection": { "id": "number", "platform": "string", "handle": "string", "provider": "direct", "status": "connected" } }`
**Failure response**: `400`/`401`/`403`/`500` `{ "error": "string", "code": "string?", "errors": "string[]?" }`
**Timeout**: 5s SQLite `busy_timeout`

### Scheduler -> Direct Publishers (`publishDirectPost`)
**Payload**: `{ platform, post, config, fetchImpl, lookupImpl?, onBeforeSend?, timeoutMs, now }`
**Success response**: `{ ok: true, state: 'published', platform, detail, provider_post_id?, provider_post_url? }`
**Failure response**: `{ ok: false, state: 'failed' | 'copy_paste', platform, code, detail }`
**Timeout**: 15000ms default (`[100, 60000]`)

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| `publish_queue` `queued` row | Step 2 | ABORT_CLEANUP | `DELETE FROM publish_queue WHERE id=? AND state='queued' AND COALESCE(detail,'')=''` |
| Encrypted direct credential | Step 1 | Disconnect (`W-37`) / Account Delete (`W-14`) | `UPDATE social_connections SET access_token_enc=NULL, status='disconnected'` / `DELETE` |

---

## Reality Checker Findings
| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-W47-1 | `direct-publishers.js` lacked DNS-resolution IP validation, allowing DNS-rebound private/loopback/metadata SSRF | Critical | Step 3 | Fixed: added `isPrivateOrSpecialIp()` + `verifyPublicDnsHost()` in `postJson()` (`ssrf_blocked`) |
| RC-W47-2 | `duePosts()` omitted `opts` when calling `publishGuard()`, permanently stalling `copy_paste` direct recovery when key passed via `opts.tokenKey` | Critical | Step 2 | Fixed: pass `opts` through `duePosts(db, env, now, opts)` -> `publishGuard(db, post, env, opts)` |
| RC-W47-3 | `publishDirectConnectionPost()` armed `delivery-verification-required:` before pre-send validation/SSRF checks | High | Step 3 | Fixed: wired `onBeforeSend` into `publishDirectPost()` so hold arms only right before irreversible network POST |
| RC-W47-4 | `POST /api/connections/direct` lacked `BEGIN IMMEDIATE` and omitted 6 of 10 platform aliases (`wordpress`, `devto`, `hashnode`, `listmonk`, `slack`, `lemmy`); `resolveDirectConnection()` lacked multi-workspace ambiguity check and impossible-date check (`2026-02-30`) | High | Step 1 & Step 2 | Fixed in `connect-team.js` and `scheduler.js` |

---

## Test Cases
| Test | Trigger | Expected behavior |
|---|---|---|
| TC-01: Happy path connect & publish | `POST /api/connections/direct` + `runOnce()` | Encrypted row saved, `publish_queue='published'`, `posts='posted'` |
| TC-02: DNS SSRF block | Mastodon/WordPress host resolving to `127.0.0.1` / `169.254.169.254` / `::ffff:127.0.0.1` | Blocked with `ssrf_blocked`, `fetchImpl` never called, no `delivery-verification-required:` hold |
| TC-03: Pre-send validation failure | Bluesky post > 300 graphemes | Fails cleanly (`caption_too_long`) with zero `delivery-verification-required:` lock |
| TC-04: `copy_paste` recovery with `opts.tokenKey` | Post in `copy_paste`, then direct account connected, `runOnce(..., { tokenKey })` | `duePosts` picks up post and publishes |
| TC-05: All 10 platform aliases + invalid expiry date | Connect `wordpress`/`dev.to`/`slack` + test `token_expires_at='2026-02-30'` | Canonical platform stored/matched; impossible date rejected |
| TC-06: Personal multi-workspace ambiguity | Same handle connected in 2 owned workspaces | Rejected with explicit disambiguation error (`copy_paste`), never guessed |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | Direct credentials rotate cleanly via `rotate-keys.js` | Verified: stored in `social_connections.access_token_enc` | Medium (would break after key rotation) |
| A2 | `channel_publishing` pause/resume applies to `provider='direct'` | Verified: `connect-team.js:263` & `scheduler.js:118-140` | High (paused channel could send) |

## Open Questions
- Whether to add live connection test-ping endpoint for non-destructive adapters (e.g., Mastodon `/api/v1/accounts/verify_credentials`) in a future release.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Initial build-ready spec created + RC-W47-1..4 verified and remediated | Code fixed & locked in `backend/test/workflow-architect-fixes.test.js` & `direct-publishers.test.js` |
