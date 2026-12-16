# WORKFLOW: Authentication, Session Security & Account Deletion
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: W-01, W-02, W-06, W-07, W-08, W-09, W-10, W-11, W-12, W-13, W-14, W-65

---

## Overview
Governs environment bootstrap, SQLite migrations, rate limiting, user registration, login, email verification, password reset/change, session revocation via `token_version`, JSON account export, and complete account deletion (including workspace ownership transfer, carousel cleanup, share-link privilege safety, and audit redaction).

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Browser Client (`app.js`) | Sends credential/JWT requests, stores session in `sm-backend`, syncs logout across tabs |
| Express API (`backend/src/app.js`, `auth.js`) | Validates inputs, enforces SQLite sliding-window rate limits, signs/verifies HS256 JWTs |
| SQLite Database (`db.js`) | Stores `users`, `workspaces`, `workspace_members`, `posts`, `post_carousel_*`, `share_links`, `social_connections`, `rate_limits`, `audit_log` |
| Auth Webhook (`AUTH_WEBHOOK_URL`) | Optional HTTPS endpoint delivering verification/reset tokens (10s timeout, `redirect: 'error'`) |

---

## Prerequisites
- `JWT_SECRET` set (non-default in production); `.env` loaded safely on both LF and Windows CRLF files.
- All Express 4 `async` route handlers wrapped in `asyncRoute` so rejections route cleanly to Express error middleware instead of crashing Node.

---

## Trigger
- `POST /api/auth/{register,login,verify-email,resend-verify,forgot-password,reset-password,logout,change-password}`
- `GET /api/auth/{me,export}`
- `DELETE /api/auth/me`
- `node backend/src/reset-password.js <email>` (operator CLI)

---

## Workflow Tree

### STEP 1: Rate Limit & Auth Gate (`rateLimit`, `requireAuth`)
**Actor**: Express Middleware (`app.js`)
**Action**: Enforces IP + canonicalized token rate limits (case-insensitive `Bearer` prefix stripped before hashing so `Bearer`/`bearer` share one bucket). Verifies JWT signature, expiry, and `users.token_version === payload.tv`.
**Output on FAILURE**:
- `FAILURE(rate_limited)`: `429` + `Retry-After`.
- `FAILURE(invalid_or_revoked_token)`: `401`, browser clears `sm-backend`.

### STEP 2: Password Change (`POST /api/auth/change-password`)
**Actor**: Backend API
**Action**: Loads current user (returns `401` if concurrently deleted), verifies old password via async scrypt, hashes new password, and inside conditional `UPDATE users ... WHERE id=? AND token_version=? AND password_hash=?` increments `token_version` and clears verify/reset tokens; issues fresh JWT.
**Output on FAILURE**:
- `FAILURE(concurrent_logout_or_change)`: `409` or `401`, old sessions invalidated.

### STEP 3: Account Deletion (`DELETE /api/auth/me`)
**Actor**: Backend API
**Action**:
1. Verifies password via async scrypt.
2. Enters `BEGIN IMMEDIATE` transaction (rolled back via `rollbackIfActive(db)` on any error).
3. Re-verifies user still exists with unchanged `token_version` and `password_hash` (closes logout/password-change TOCTOU).
4. For each workspace owned by the user:
   - If another active member exists -> transfers `workspaces.owner_id` and promotes successor to `'owner'`, reassigns team posts and queue entries to successor, disconnects deleting user's `social_connections`.
   - If NO other active member exists (solo workspace about to cascade-delete) -> clears `post_carousel_originals` and `post_carousel_references` for posts in that workspace (preventing `keep_carousel_references_with_draft` trigger abort on `ON DELETE SET NULL`), deletes `whatsapp_thread_meta` for that workspace.
5. For `share_links` authored by the deleting user in remaining team workspaces:
   - If the deleting user was NOT an active `owner`/`admin` of that workspace, sets `revoked = 1` BEFORE transferring `user_id` to `workspaces.owner_id` so an editor's share link NEVER escalates to owner approval authority.
6. Nullifies `author_id`, `approved_by`, `invited_by`, `actor_user_id`; redacts user email from `audit_log` and `rate_limits`; deletes pending invites; executes `DELETE FROM users WHERE id = ?`; commits.
**Timeout**: 5s SQLite `busy_timeout`.
**Observable states**:
- Customer sees: `200 { ok: true }`, local auth cleared.
- Database: User row removed; solo workspaces + carousels + thread metadata cleaned; team workspaces preserved under successor; editor share links revoked rather than escalated.

---

## Cleanup Inventory
| Resource | Created At | Destroyed By | Method |
|---|---|---|---|
| `users` & personal tables | Registration / CRUD | `DELETE /api/auth/me` | `ON DELETE CASCADE` |
| Solo workspace `post_carousel_references` & `originals` | Carousel upload | `DELETE /api/auth/me` Step 3.4 | Explicit `DELETE` before `DELETE FROM users` |
| Solo workspace `whatsapp_thread_meta` | WhatsApp assign/takeover | `DELETE /api/auth/me` & `DELETE /api/workspaces/:id` | Explicit `DELETE` |
| Editor-created `share_links` in team workspaces | Share link creation | `DELETE /api/auth/me` Step 3.5 | `UPDATE share_links SET revoked = 1` before ownership reassignment |
| Expired `rate_limits` & `idempotency_keys` | Request pipeline | 60s `sweepTimer` (guarded with `try/catch`) | `DELETE WHERE ts/expires_at < cutoff` |

---

## Reality Checker Findings
| # | Finding | Severity | Spec Section | Resolution |
|---|---|---|---|---|
| RC-1 | `DELETE /api/auth/me` aborted on `keep_carousel_references_with_draft` trigger for solo workspace carousels and threw unhandled rejection | Critical | Step 3 | Fixed in `app.js` + regression test |
| RC-2 | 8 Express 4 `async` routes in `app.js` lacked `.catch(next)` wrappers (unhandled rejection crashes Node 22+) | Critical | Prerequisites | Wrapped with `asyncRoute` in `app.js` |
| RC-3 | `DELETE /api/auth/me` transferred editor `share_links` to `workspaces.owner_id`, escalating `may_change_status` from `false` to `true` | High | Step 3.5 | Fixed in `app.js` (revoke non-manager share links) + regression test |
| RC-4 | `tokenKey` rate-limit key hashed raw case-sensitive `Authorization` header (64x bypass via `bearer`/`BeArEr`) | High | Step 1 | Fixed in `app.js` (canonicalized bearer prefix) + regression test |
| RC-5 | `change-password` dereferenced `user.password_hash` without null check; `DELETE /api/auth/me` skipped post-await `token_version` re-check | High / Low | Steps 2–3 | Fixed in `app.js` |
| RC-6 | `load-env.js:30-31` failed to close multiline quoted `.env` values with inline `# comment` on Windows CRLF | Medium | Prerequisites | Fixed in `load-env.js` + regression test |
| RC-7 | Raw `db.exec('ROLLBACK')` & unguarded `sweepTimer` could mask root errors or throw on closed DB | Medium | Step 3 / Cleanup | Replaced with `rollbackIfActive(db)` and `try/catch` |

---

## Test Cases
| Test | Trigger | Expected Behavior |
|---|---|---|
| TC-01: Solo carousel account deletion | User saves 2 carousel slides in solo workspace, calls `DELETE /api/auth/me` | Returns `200 { ok: true }`; user, workspace, and carousel originals deleted cleanly |
| TC-02: Editor share-link non-escalation | Editor shares team `review` post (`may_change_status: false`), then deletes account | Share link is revoked (`404`/revoked); client cannot approve as owner |
| TC-03: Case-varied Bearer rate limit | 11 rapid wrong-password calls alternating `Bearer`/`bearer`/`BEARER` | 11th request returns `429` |
| TC-04: Windows CRLF multiline `.env` with `# comment` | Parse multiline quoted value ending with `" # comment\r\nNEXT=1` | Closing quote recognized; `NEXT=1` loaded properly |
| TC-05: Concurrent delete during `change-password` | User deleted before `change-password` runs | Returns `401` (no TypeError / unhandled rejection) |
