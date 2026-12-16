# WORKFLOW: OAuth Connections, Workspace Members, Test Billing & Key Rotation
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: W-28, W-33, W-34, W-35, W-36, W-37, W-38, W-39, W-40, W-41, W-49

---

## Overview
Covers the complete social channel OAuth lifecycle (start, server-verified complete, pause/resume, disconnect, token refresh), team workspace membership & invitation governance, Stripe test-mode billing rehearsal, and operator AES-256-GCM token encryption key rotation (`rotate-keys.js`).

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Workspace Owner / Admin | Manages social connections, invites/roles/removals, channel pause/resume, Stripe test checkout (primary owner) |
| Workspace Member / Invitee | Accepts invitations (`POST /accept`), leaves workspace (`POST /leave`) |
| Scheduler Worker | Runs `refreshDueConnections()` every 60s for tokens expiring within 24h |
| External Provider Verify/Refresh APIs | BulkPublish / Upload-Post / custom OAuth verify & token refresh endpoints (15s timeout, `redirect: 'error'`) |
| Server Operator | Executes `node backend/src/rotate-keys.js` during secret rotation |

---

## Prerequisites
- AES-256-GCM `TOKEN_ENCRYPTION_KEY` (derived via `crypto-box.js`).
- Provider `*_VERIFY_URL` / `*_REFRESH_URL` strictly HTTPS (except localhost tests), `redirect: 'error'`, 15s `AbortSignal.timeout`.
- All Express 4 `async` handlers (`complete`, `refresh`) wrapped with `asyncRoute`.

---

## Workflow Tree

### STEP 1: OAuth Connect Complete (`POST /api/connections/complete`)
**Actor**: Workspace Admin+ -> Backend (`connect-team.js:686-956`) -> Provider Verify API
**Action**:
1. Validates workspace `admin`+ role, matching `state_hash`, non-expired `state_expires_at`, and provider owner policy (`BULKPUBLISH_OWNER_USER_ID` or provider-specific owner guard when shared server API key is configured).
2. Calls `POST *_VERIFY_URL` (`15s` timeout, `redirect: 'error'`, 1 MiB cap). Rejects any `providerFalseLike` flag (`ok`, `connected`, `success`, `status`).
3. **Post-await Authorization Re-check**: Re-verifies caller is still signed in (`token_version` unchanged) and still an active `owner`/`admin` of the workspace before writing `status = 'connected'`, `connected_by = req.userId`.
4. Returns full `connectionWithPolicy` view (including `publishing_queue` and `publishing_pause_retained`).
**Output on FAILURE**:
- `FAILURE(demoted_or_logged_out_mid_verify)`: `403`/`401`, connection stays unmodified.
- `FAILURE(provider_ok_false)`: `502`, connection stays `pending`/`reconnect_needed`.

### STEP 2: Token Refresh (`POST /api/connections/:id/refresh` & `refreshDueConnections`)
**Actor**: Workspace Admin+ or Scheduler Worker (`connect-team.js:304-501`)
**Action**:
1. `refreshDueConnections()` selects connected accounts with `refresh_token_enc` expiring within 24h (or malformed expiry), enforcing a 1-hour `last_checked_at` backoff on ALL rows (including malformed `token_expires_at`) to prevent infinite per-minute hammering.
2. `refreshConnection()` calls external `*_REFRESH_URL` (`15s` timeout).
3. Conditional optimistic DB update guards on `WHERE id = ? AND status = ? AND refresh_token_enc IS ? AND access_token_enc IS ? AND token_expires_at IS ?` so a concurrent stale failure NEVER overwrites a freshly succeeded refresh with `reconnect_needed`.
4. Audits only when `changes > 0`, attributing manual refreshes to `actorUserId` (`req.userId`).
5. Returns full `connectionWithPolicy` view.

### STEP 3: Atomic Workspace Leave, Member Role Change & Removal (`connect-team.js`)
**Actor**: Workspace Member / Admin / Owner
**Action**:
- `POST /leave`: Inside `BEGIN IMMEDIATE` (with `rollbackIfActive`), checks sole-owner invariant, revokes user's shares, transfers `owner_id` if primary owner leaving, disconnects user's `social_connections`, deletes member row, audits, commits. Prevents two concurrent co-owners from creating a 0-owner workspace.
- `PUT /members/:memberId`: Inside `BEGIN IMMEDIATE`, rotates `invite_revision` whenever an `'invited'` member's role changes (so any previously displayed invitation dialog/revision cannot silently apply stale actions); handles demotion disconnects, share revocations, and ownership transfer atomically.
- `DELETE /members/:memberId`: Inside `BEGIN IMMEDIATE`, requires `status = 'active'` (pending invites MUST use `DELETE /invitations/:memberId` with `invite_revision` optimistic lock).
- `DELETE /api/workspaces/:id`: Also cleans `whatsapp_thread_meta` for the deleted workspace.
- `publicConnection()`: Reports `pending_reconnect: true` ONLY while `state_hash` is set AND `state_expires_at` has not expired.

### STEP 4: Stripe Test Billing Rehearsal (`billing-test.js`)
**Actor**: Workspace Primary Owner -> Stripe Test API (`10s` timeout)
**Action**:
1. Validates canonical positive integer `:workspace` (`/^[1-9]\d{0,14}$/`) so padded IDs (`01`, `001`, `1.0`) cannot bypass rate limits.
2. Checks `owns.get(ws, user)` BEFORE persisting `session.id` and returns `403` (not `502`) if ownership transferred during the Stripe call.

### STEP 5: Operator Token Encryption Key Rotation (`backend/src/rotate-keys.js`)
**Actor**: Server Operator (CLI)
**Action**:
1. `loadEnv()` runs ONLY under `if (require.main === module)` (never mutating `process.env` on `require()`).
2. CLI verifies `DATABASE_PATH` exists on disk before calling `openDb()` (refuses to silently create an empty DB on typo).
3. Inside `BEGIN IMMEDIATE` BEFORE `SELECT`: reads all non-disconnected `social_connections` tokens, decrypts with `oldKey`, re-encrypts with `newKey`, updates rows.
4. If `failed > 0`: executes `rollbackIfActive(db)` (NO partial mixed-key commit!) and CLI exits with code `1`.
5. Always calls `db.close()` in `finally` to checkpoint WAL cleanly.

---

## Reality Checker Findings
| # | Finding | Severity | Spec Section | Resolution |
|---|---|---|---|---|
| RC-1 | `connect-team.js` async routes (`complete`, `refresh`) lacked Express 4 `.catch(next)` wrappers | Critical | Prerequisites | Fixed with `asyncRoute` |
| RC-2 | `rotate-keys.js` read outside deferred `BEGIN`, committed partial failures (`exit 0`), mutated `process.env` on import, created empty DB on typo, and leaked open DB handle | Critical / High / Medium | Step 5 | Fixed in `rotate-keys.js` + regression tests |
| RC-3 | Concurrent `refreshConnection()` overwrote freshly refreshed tokens with `reconnect_needed` when provider did not rotate `refresh_token` | High | Step 2 | Fixed optimistic predicate (`access_token_enc IS ? AND token_expires_at IS ?`) + `.changes` audit check |
| RC-4 | `POST /api/connections/complete` skipped post-await `memberRole` & `token_version` re-check (15s TOCTOU) and omitted `providerFalseLike(vdata.ok)` | High / Low | Step 1 | Fixed in `connect-team.js` + regression test |
| RC-5 | `/leave`, `PUT /members`, `DELETE /members`, `ensureWorkspace` ran multi-table mutations without `BEGIN IMMEDIATE` | High | Step 3 | Wrapped atomically with `rollbackIfActive(db)` |
| RC-6 | Malformed `token_expires_at` bypassed 1h backoff in `refreshDueConnections`, causing infinite per-minute refresh loop | Medium | Step 2 | Fixed backoff ordering + malformed-expiry fallback |
| RC-7 | `complete`, `DELETE /connections/:id`, `refresh` omitted `publishing_queue` / `publishing_pause_retained`; stale expired `state_hash` stayed `pending_reconnect: true` | Medium | Steps 1–3 | Fixed query projection & expiry check in `connect-team.js` |
| RC-8 | `PUT /members/:memberId` could escalate `'invited'` role without bumping `invite_revision`; `DELETE /members/:memberId` bypassed `invite_revision` | Medium | Step 3 | Restricted `PUT`/`DELETE` guards & preserved existing tests |
| RC-9 | Billing limiter keyed on raw `req.params.workspace` (`01`/`001`/`1.0` unlimited bypass) and returned `502` instead of `403` on ownership transfer | High / Medium | Step 4 | Canonical `/^[1-9]\d{0,14}$/` workspace validation + `403` fix in `billing-test.js` & `app.js` |

---

## Test Cases
| Test | Trigger | Expected Behavior |
|---|---|---|
| TC-01: Concurrent refresh safety | Refresh A succeeds (same refresh_token), Refresh B fails transiently | Connection stays `'connected'` with A's fresh token; B's stale write affects 0 rows |
| TC-02: Mid-verify demotion TOCTOU | Admin demoted to viewer while `POST /connections/complete` awaits verify | Returns `403`; connection is NOT marked `connected` |
| TC-03: `vdata.ok === false` rejection | Verify endpoint returns `{ ok: false, connected: true }` | Rejected (`502`); connection stays `pending` |
| TC-04: Atomic key rotation rollback | `rotateAll` encounters 1 undecryptable row among 2 rows | Rolls back entire transaction (`0` rows mixed), returns `failed: 1` |
| TC-05: Billing canonical workspace ID | Requests to `/api/workspaces/01/billing` and `/001/billing` | Rejected with `400`/`403` (cannot create distinct rate-limit buckets) |
| TC-06: Stale `pending_reconnect` expiry | Connection with `state_hash` whose `state_expires_at` is in the past | `publicConnection()` returns `pending_reconnect: false` |
