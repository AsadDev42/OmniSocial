# WORKFLOW: Auth, Team Workspaces, Post Approval, Share Links, Connections & Billing
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: Auth Lifecycle, Post RBAC/Approval, Client Review Share Links, Workspaces & Invitations, Social OAuth Connections, Stripe Test Billing

---

## Overview
Governs user authentication, role-based team post approvals, anonymous client review links, workspace membership/invitations, social provider OAuth verification/refresh, Stripe test billing rehearsals, and safe user/workspace deletion without privilege escalation, orphaned live posts, or Express 4 unhandled-rejection crashes.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Workspace Owner / Admin | Manages roles, invitations, connections, channel pauses, post approvals, billing rehearsal, workspace deletion |
| Workspace Editor / Viewer | Authors/reviews drafts (Editor) or views read-only posts/carousels (Viewer) |
| Anonymous Client Reviewer | Views single post via `?share=<token>` and submits comment/decision |
| Backend Express API (`app.js`, `connect-team.js`, `billing-test.js`) | Enforces JWT `token_version`, rate limits, RBAC, and transactional state transitions |
| External OAuth / Stripe Test API | Verifies provider accounts, refreshes OAuth tokens, manages Stripe `sk_test_` checkout/portal |

---

## Prerequisites
- Strong `JWT_SECRET` (>=32 chars in production) and `TOKEN_ENCRYPTION_KEY` (32-byte hex in production).
- Rate-limit table `rate_limits` active with canonical `Bearer` token hashing.
- `OMNI_HOSTED_UI=1` and `OMNI_STRIPE_TEST_KEY=sk_test_*` + HTTPS `OMNI_PUBLIC_ORIGIN` for test billing.

---

## Trigger
- Auth: `POST /api/auth/{register,login,verify-email,forgot-password,reset-password,change-password,logout}`, `DELETE /api/auth/me`
- Posts/Share: `POST/PUT/DELETE /api/posts`, `POST /api/posts/:id/{review-decision,share}`, `POST /api/share/:token/comment`
- Workspaces/Connections: `/api/workspaces/*`, `/api/connections/*`
- Billing: `/api/workspaces/:workspace/billing{,/checkout,/portal}`

---

## Workflow Tree

### STEP 1: Authentication & Rate-Limit Gate
**Actor**: Express Middleware (`app.js:1070-1186`)
**Action**: Extracts canonical `Bearer <jwt>` (case-normalized scheme so `Bearer`/`bearer`/`BEARER` hash to the same `tokenKey`), enforces per-token/per-email/per-IP/canonical-workspace rate limits, validates HS256 JWT + DB `token_version`.
**Timeout**: 5s SQLite `busy_timeout`
**Input**: `Authorization` header, route params, JSON body
**Output on SUCCESS**: `{ req.userId, req.tokenVersion }` -> GO TO STEP 2
**Output on FAILURE**:
  - `FAILURE(rate_limited)`: `429` + `Retry-After` header.
  - `FAILURE(invalid_token)`: `401` (token expired, malformed, or `token_version` bumped).

**Observable states during this step**:
  - Customer sees: Prompted to sign in on 401 or retry later on 429.
  - Operator sees: `X-Request-Id` logged with route template and status.
  - Database: `rate_limits` row inserted; periodic 60s sweep wrapped in `try/catch`.
  - Logs: Never logs raw JWTs or passwords.

---

### STEP 2: Team Post Mutation & Approval RBAC (`PUT /api/posts/:id`)
**Actor**: Posts API (`app.js:2355-2548`)
**Action**: Normalizes incoming `req.body.status` (case-insensitive + aliases via `cleanValue('enum')`) BEFORE evaluating editor role guards. Blocks `editor` from setting normalized `'ready'` or `'posted'`, moving a `ready`/`posted` personal post into a team workspace, or changing a `'posted'` team post back to draft/review.
**Timeout**: 5s SQLite `busy_timeout`
**Input**: `{ id, body: PostPatch }`
**Output on SUCCESS**: Updated post + `approved_by` + `audit_log` -> DONE
**Output on FAILURE**:
  - `FAILURE(editor_approval_attempt)`: Normalized status is `'ready'`/`'posted'` -> `403` (`Editor approve nahi kar sakta, admin ya owner ready karega`).
  - `FAILURE(pending_delivery)`: Marking `posted` while `delivery-verification-required:` exists -> `409`.
  - `FAILURE(validation_error)`: Invalid schema -> `400`.

---

### STEP 3: OAuth Connection Verification & Token Refresh (`connect-team.js`)
**Actor**: Connections API -> External Provider (`connect-team.js:303-468, 686-1029`)
**Action**: Validates `admin`/`owner` role and `state_expires_at`, calls provider verify/refresh URL (`15s` timeout, `redirect: 'error'`, 1 MiB cap). AFTER async `fetch`, re-verifies active `token_version`, `memberRole` (`admin`/`owner`), `BULKPUBLISH_OWNER_USER_ID`, and `state_expires_at > datetime('now')` before committing encrypted tokens. Guards `audit()` calls against concurrent workspace deletion (`upd.changes > 0`). Returns `connectionWithPolicy` so pause state never disappears.
**Timeout**: 15s per provider HTTP call
**Input**: `{ connectionId, state / token }`
**Output on SUCCESS**: `{ connection }` with `publishing_queue` policy -> DONE
**Output on FAILURE**:
  - `FAILURE(role_revoked_midflight)`: Member demoted/removed or logged out during `fetch` -> `401`/`403`, DB unchanged.
  - `FAILURE(deleted_midflight)`: Connection or workspace deleted during `fetch` -> `404`, no FK crash on `audit_log`.
  - `FAILURE(provider_timeout)`: `502`, connection stays `pending` or transitions to `reconnect_needed` (if row still exists).

---

### STEP 4: Workspace Member & Pending Invitation Lifecycle (`connect-team.js`)
**Actor**: Team API (`connect-team.js:1210-1412`)
**Action**:
- `PUT /api/workspaces/:id/members/:memberId`: Rejects mutating a pending `status = 'invited'` row's role silently (requires replacing the invitation so `invite_revision` rotates and the invitee cannot accept a different role than displayed).
- `DELETE /api/workspaces/:id/members/:memberId`: Rejects `status = 'invited'` rows (`409` directing caller to `DELETE /invitations/:memberId` with `invite_revision`).
- `DELETE /api/workspaces/:id`: Cleans up `whatsapp_thread_meta` alongside `share_links`, `publish_queue`, and downgraded drafts inside `SAVEPOINT ws_delete`.
**Timeout**: 5s SQLite `busy_timeout`

---

### STEP 5: Account Deletion (`DELETE /api/auth/me`)
**Actor**: Auth API (`app.js:1579-1663`)
**Action**: Verifies password via async `scrypt`, re-verifies `token_version` & `password_hash` after `await`, enters `BEGIN IMMEDIATE`:
  1. For owned workspaces with another active member: transfers `owner_id` & user's team posts to highest-ranked active member.
  2. For owned workspaces with NO other active member (will cascade-delete): sanitizes any remaining posts authored by other users (`user_id != req.userId`) — revokes their share links, deletes their `publish_queue` rows, downgrades `status = 'ready'` to `'draft'`, clears `approved_by`, bumps those owners' `sync_version`, and deletes orphaned `whatsapp_thread_meta` rows. (If any such post still holds Team Carousel slides, `keep_carousel_references_with_draft` aborts cleanly -> rolled back via `rollbackIfActive` and forwarded via `asyncRoute` -> HTTP `409`, never crashing Node!)
  3. When reassigning the deleting user's team `share_links` to `w.owner_id`: locks `feedback_only = 1` on any link whose original creator did not hold `admin`/`owner` role (preventing editor-to-owner approval escalation).
  4. Disconnects user's `social_connections`, anonymizes email in `audit_log`, deletes `users` row, `COMMIT`.
**Timeout**: 5s SQLite `busy_timeout`
**Output on SUCCESS**: `{ ok: true, deleted: true }` -> Frontend runs silent local logout without discard prompt or dead-token `/logout` call.
**Output on FAILURE**:
  - `FAILURE(carousel_conflict)`: `409` via Express error middleware (`asyncRoute`), transaction rolled back via `rollbackIfActive(db)`.

---

### STEP 6: Stripe Test Billing Rehearsal (`billing-test.js`)
**Actor**: Billing API -> Stripe Test API (`billing-test.js:39-121`)
**Action**: Canonicalizes numeric workspace ID (`Number(req.params.workspace)`) in rate limiter, verifies primary owner (`workspaces.owner_id`), acquires per-workspace `busy` lock, queries/creates Stripe `sk_test_*` checkout/portal (`10s` timeout). Re-checks `owns.get(ws, user)` BEFORE writing `session.id` to `test_checkout`, returning `403` (not `502`) on ownership loss.
**Timeout**: 10s per Stripe request

---

### ABORT_CLEANUP: Express 4 Async Error Containment
**Triggered by**: Any unexpected thrown error inside an `async` route handler (`app.js`, `connect-team.js`, `whatsapp-inbox.js`)
**Actions (in order)**:
  1. `asyncRoute(fn)` catches rejected promises and delegates to `next(err)`.
  2. Active SQLite transaction rolled back via `rollbackIfActive(db)`.
  3. Central error middleware (`app.js:3623`) maps `omni_carousel_reference_conflict` -> `409`, malformed JSON -> `400`, or opaque `500` with `X-Request-Id` — zero unhandled rejections or process crashes.

---

## State Transitions
```
Post (Team):    [draft] <-> [review] --(admin/owner only)--> [ready] -> [posted]
Share Link:     [active (editor, may_change=false)] --(editor deletes account)--> [active (owner, feedback_only=1, may_change=false)]
Connection:     [pending] --(verified + post-fetch role/expiry ok)--> [connected] -> [reconnect_needed | disconnected]
Invitation:     [invited (rev N)] --(accept / cancel w/ rev N / replace w/ rev N)--> [active | deleted | invited (rev N+1)]
```

---

## Handoff Contracts

### Backend -> External OAuth Verify / Refresh
**Endpoint**: `POST ${PROVIDER_VERIFY_URL | PROVIDER_REFRESH_URL}` (HTTPS or loopback HTTP only)
**Timeout**: 15s (`AbortSignal.timeout(15000)`), `redirect: 'error'`, 1 MiB response cap.
**On Failure**: Keep `pending` (verify) or mark `reconnect_needed` if row still exists (refresh); cancel unread response body.

### Backend -> Stripe Test API
**Endpoint**: `GET/POST https://api.stripe.com/v1/{checkout/sessions,billing_portal/sessions}`
**Timeout**: 10s, `redirect: 'error'`, `sk_test_*` only.
**On Failure**: Cancel unread response body; return `502` on provider failure, `403` on lost ownership.

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| `whatsapp_thread_meta` rows | WhatsApp assign/takeover | Workspace delete / sole-owner account delete | `DELETE FROM whatsapp_thread_meta WHERE workspace_id = ?` |
| `share_links` approval power | Editor share creation | `DELETE /api/auth/me` | `SET feedback_only = 1` on non-manager reassigned links |
| Former member's `publish_queue` rows | Team scheduling | Sole-owner `DELETE /api/auth/me` | `DELETE FROM publish_queue` + downgrade `ready -> draft` + `bumpSyncVersion` |
| HTTP `response.body` streams | Provider/Stripe/Auth webhook fetches | Error branches | `response.body.cancel().catch(() => {})` |

---

## Reality Checker Findings

| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-B1 | `app.js:2397-2404` checked raw `req.body.status` against lowercase `['ready','posted']` before `validateBody()` normalized `"READY"`/`"scheduled"`/`"published"` — allowing editors to self-approve team posts | Critical | Step 2 | Fixed: normalize status before editor role and posted guards |
| RC-B2 | `app.js:1634-1637` reassigned deleted editor's `share_links.user_id` to `w.owner_id` without setting `feedback_only = 1`, granting client approval power | Critical | Step 5 | Fixed: force `feedback_only = 1` when reassigning links created by non-admin/owner |
| RC-B3 | Express 4 unguarded `async` handlers in `app.js`, `connect-team.js`, `whatsapp-inbox.js` caused `UnhandledPromiseRejection` crashes (e.g., `DELETE /api/auth/me` carousel trigger, `/connections/:id/refresh` deleted workspace) | High | ABORT_CLEANUP, Step 3, Step 5 | Fixed: wrapped all async routes with `asyncRoute`, guarded `/refresh` against deleted row/workspace (`upd.changes > 0` + 404) |
| RC-B4 | `DELETE /api/auth/me` sole-owner cascade left former teammates' team `ready` posts as live Personal `ready` posts with uncleaned `publish_queue` and unbumped `sync_version` | High | Step 5 | Fixed: mirror `DELETE /api/workspaces/:id` cleanup for sole-owner workspaces inside `DELETE /api/auth/me` |
| RC-B5 | `connect-team.js:686-955,1020-1029` had TOCTOU role/expiry/session gaps across 15s provider `fetch`, and omitted `channel_publishing` join on write responses | High | Step 3 | Fixed: post-fetch `token_version` + `memberRole` + `state_expires_at` + owner checks; return `connectionWithPolicy` |
| RC-B6 | `app.js:1128` case-sensitive `tokenKey` allowed 64× rate-limit bypass via `Bearer` case permutations | Medium | Step 1 | Fixed: normalize `Bearer ` scheme prefix to lowercase in `tokenKey` |
| RC-B7 | `billing-test.js:26,82,109-114` allowed workspace rate-limit bypass (`01`/`1.0`), wrote `session.id` before ownership re-check, and returned `502` on ownership loss | Medium | Step 6 | Fixed: canonicalize numeric workspace ID in limiter, check ownership before DB write, return `403` |
| RC-B8 | `connect-team.js:1304,1388` let `PUT /members/:memberId` mutate pending invite role without rotating `invite_revision`, and let `DELETE /members/:memberId` bypass `invite_revision` CAS | Medium | Step 4 | Fixed: reject `status='invited'` mutations on `/members/:memberId` (direct to invite endpoints) |
| RC-B9 | `app.js:3465-3481` approving client share link skipped persisting defaulted `time='09:00'` and ran non-atomically; `app.js:1582-1587` skipped post-scrypt `token_version` check | Medium | Step 5 / Share Links | Fixed: persist defaulted `time`, wrap share approval in `BEGIN IMMEDIATE` with `rollbackIfActive`, re-verify `token_version` + `password_hash` after scrypt |
| RC-B10 | `app.js:1074` `sweepTimer` lacked `try/catch` around `DELETE FROM rate_limits`; multiple `ROLLBACK` calls used bare `db.exec('ROLLBACK')` instead of `rollbackIfActive(db)` | Low | Step 1 / ABORT_CLEANUP | Fixed: wrapped sweep in `try/catch` and unified `rollbackIfActive(db)` |

---

## Test Cases

| Test | Trigger | Expected behavior |
|---|---|---|
| TC-B01: Editor `"READY"` / `"scheduled"` / `"POSTED"` bypass | Editor calls `PUT /api/posts/:id` with `{ status: "READY" }` or `{ status: "scheduled" }` | `403`; post stays `draft`/`review`, `approved_by` unchanged |
| TC-B02: Editor account deletion share-link escalation | Editor creates non-feedback-only share link -> deletes account -> client posts `approve` | `may_change_status: false`; post stays `draft`, approval blocked |
| TC-B03: Sole-owner `DELETE /api/auth/me` with former member's `ready` post | Former member leaves workspace with `ready` post -> sole owner deletes account | Post downgraded to `draft`, `publish_queue` cleared, former member `sync_version` bumped |
| TC-B04: Sole-owner `DELETE /api/auth/me` with former member's carousel | Former member's post has saved carousel slides -> sole owner deletes account | Returns `409` cleanly via Express error handler; server does not crash |
| TC-B05: Concurrent workspace delete during `/connections/:id/refresh` | Delete workspace while refresh `fetch` is in flight | Returns `404` cleanly; no `TypeError` or FK crash |
| TC-B06: Post-fetch role revocation in `/connections/complete` | Demote/remove Admin B while `/complete` `fetch` is in flight | Returns `403`; connection stays `pending` |
| TC-B07: `Bearer` case-permutation rate limit | Alternate `Bearer`/`bearer`/`BEARER` on `change-password` | Shares single bucket; hits `429` at 11th request |
| TC-B08: Billing canonical workspace ID limiter & ownership loss | Hit `/workspaces/01/billing` and `/workspaces/1/billing`; transfer owner mid-checkout | Shares single bucket; ownership loss returns `403` and does not save session |
| TC-B09: Pending invite role & delete protection | `PUT /members/:inviteId` or `DELETE /members/:inviteId` on `status='invited'` | Rejected (`409`); pending invite untouched |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | `DELETE /api/auth/me` must preserve existing test contracts for owned workspaces with remaining active members | Verified: `backend/test/cycle7.test.js`, `cycle12.test.js`, `cycle24.test.js` | Breaking existing multi-member handoff tests |
| A2 | `billing-test.js` failed-checkout row deletion is required by `test/audit-security-fixes.test.js` M1 | Verified: `backend/test/audit-security-fixes.test.js` | Changing delete-on-failure breaks M1 recovery test |

## Open Questions
- None blocking; all verified defects have deterministic, backwards-compatible fixes.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Initial audit identified RC-B1 through RC-B10 | Spec approved; fixes implemented and verified with regression tests |
