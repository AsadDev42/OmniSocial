# WORKFLOW: Team Posts, Editor RBAC, Review Decisions & Client Share Links
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: W-16, W-19, W-23, W-24, W-69

---

## Overview
Defines authorization, status transitions, optimistic concurrency, hosted carousel references, and external client review links for collaborative workspace posts. Guarantees that workspace editors cannot self-approve posts via status-alias normalization, hijack unauthored posts, or revert already-published posts, and that external review comments execute atomically without overwriting `'posted'` posts.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Workspace Owner / Admin | Full CRUD, approves `review -> ready`, sets `posted`, manages review decisions & share links |
| Workspace Editor | Creates drafts, edits own or explicitly assigned drafts/reviews; MUST NOT promote to `ready`/`posted` or alter `posted` posts |
| Workspace Viewer | Read-only access to workspace posts and carousel originals |
| External Client (Anonymous) | Accesses `GET/POST /api/share/:token` with rate-limited token |
| Backend API (`app.js`, `carousel-references.js`) | Enforces RBAC, transactions, carousel byte budgets, and audit logs |

---

## Prerequisites
- Active `workspace_members` row (`status = 'active'`).
- For hosted carousels: `post_type = 'carousel'`, `status IN ('draft', 'review')`, slides 2–10 (PNG/JPEG <=512 KiB/slide, <=2 MiB/draft, <=32 MiB/workspace).

---

## Trigger
- `POST|PUT|DELETE /api/posts[/:id]`
- `POST /api/posts/:id/review-decision`
- `POST /api/posts/:id/share`, `DELETE /api/share/:id`, `GET /api/share/:token`, `POST /api/share/:token/comment`
- `GET|PUT /api/posts/:id/carousel-references[/:itemId/original]`

---

## Workflow Tree

### STEP 1: Workspace Post Update & Normalized RBAC (`PUT /api/posts/:id`)
**Actor**: Backend API (`app.js:2355-2548`)
**Action**:
1. Loads `existing` post and caller's active `role` in `workspace_id`.
2. Editor ownership check: fails closed if `existing.author_id !== req.userId && existing.user_id !== req.userId` (including when `existing.author_id IS NULL`) unless caller is the explicitly assigned active editor (`assignedEditor`).
3. Runs `validateBody()` to normalize status aliases (`"Ready"`, `"READY"`, `"scheduled"` -> `'ready'`; `"Posted"`, `"published"`, `"live"` -> `'posted'`).
4. **Post-normalization Editor RBAC Gate**:
   - If `role === 'editor'` and normalized `data.status` is `'ready'` or `'posted'` (when changing status or moving personal post into workspace) -> `403`.
   - If `role === 'editor'` and `existing.status === 'posted'` -> blocks BOTH explicit status revert AND content edits that would auto-demote `'posted'` to `'review'` (`403`).
5. Checks `pendingDelivery(db, existing.id)` (`409`), carousel reference trigger constraints (`409`), and reel/video readiness (`400`).
**Observable states**:
- Customer/Editor sees: `403` when attempting approval or editing a published team post.
- Database: `posts.approved_by` only ever set by `owner`/`admin` (or personal owner).

### STEP 2: Client Review Comment & Status Transition (`POST /api/share/:token/comment`)
**Actor**: Anonymous Client -> Backend API (`app.js:3391-3554`)
**Action**:
1. Rate limit keyed by trimmed canonical token (blocks whitespace-padded `%20<token>` bucket bypass).
2. Validates comment text and `decision IN ('comment','approve','changes')`.
3. Inside `BEGIN IMMEDIATE` transaction (for BOTH `feedback_only` AND status-mutating links):
   - Re-reads share link and post; checks expiry, revocation, and `review_binding` hash (for `feedback_only`).
   - Inserts `share_comments` row.
   - If non-`feedback_only` and `shareMayChangePost(row)`:
     - On `approve`: validates readiness (`validateBody`), updates `posts SET status = 'ready', time = COALESCE(NULLIF(time,''), '09:00'), approved_by = ? WHERE id = ? AND status IN ('draft', 'review')` (never overwrites `'posted'`).
     - On `changes`: updates `posts SET status = 'review', approved_by = NULL WHERE id = ? AND status = 'ready'` (never reverts `'posted'`).
   - Commits (or `rollbackIfActive(db)` on error).
**Observable states**:
- Client sees: `201` with `approved_applied` / `changes_applied` accurately reflecting whether the post transitioned.
- Database: Comment and post transition are strictly atomic; `'posted'` posts are immune to stale client feedback.

### STEP 3: Hosted Carousel References Replacement (`PUT /api/posts/:id/carousel-references`)
**Actor**: Workspace Editor+ -> `carousel-references.js`
**Action**:
1. Validates manifest schema (version 1, optimistic `revision`, 0 or 2–10 slides).
2. Decodes new PNG/JPEG originals via `sharp` outside SQLite lock (`MAX_PARALLEL_DECODES = 2`).
3. Inside `BEGIN IMMEDIATE` (with `rollbackIfActive(db)`): re-checks post status/role/revision, verifies workspace 32 MiB byte quota, upserts manifest + originals, deletes removed originals, commits.

---

## Reality Checker Findings
| # | Finding | Severity | Spec Section | Resolution |
|---|---|---|---|---|
| RC-1 | `PUT /api/posts/:id` checked editor approval restriction on raw `req.body.status` before `validateBody()` normalized `"Ready"`/`"scheduled"`/`"Posted"` | Critical | Step 1 | Fixed in `app.js` (post-normalization check) + regression test |
| RC-2 | `PUT /api/posts/:id:2405` checked `existing.author_id && ...`, letting unassigned editors edit any post with `author_id IS NULL` | High | Step 1 | Fixed in `app.js` (fail closed on `NULL` `author_id`) + regression test |
| RC-3 | `PUT /api/posts/:id:2493` let editors edit content on `posted` team posts and auto-revert them to `review`, wiping `approved_by` | High | Step 1 | Fixed in `app.js` (`403` for editor edits to `posted` team posts) + regression test |
| RC-4 | `POST /api/share/:token/comment` omitted transaction and `AND status ...` guards for non-`feedback_only` links (could revert `posted` posts) and left `time = ''` on approve | High / Medium | Step 2 | Fixed in `app.js` (`BEGIN IMMEDIATE`, guarded transitions, default `'09:00'`) + regression test |
| RC-5 | `shareKey` rate-limit key hashed raw `req.path` while `findShare` trimmed whitespace (10x bypass via `%20<token>`) | High | Step 2 | Fixed in `app.js` + regression test |
| RC-6 | `carousel-references.js:253` called raw `db.exec('ROLLBACK')` instead of `rollbackIfActive(db)` | Medium | Step 3 | Fixed in `carousel-references.js` |

---

## Test Cases
| Test | Trigger | Expected Behavior |
|---|---|---|
| TC-01: Editor alias approval bypass blocked | Editor sends `PUT /api/posts/:id` with `{ status: "Ready" }`, `"scheduled"`, `"Posted"` | All return `403`; post stays `draft`, `approved_by` remains `null` |
| TC-02: Unassigned editor on `author_id = NULL` post | Post author deletes account; unassigned Editor 2 calls `PUT /api/posts/:id` | Returns `403` |
| TC-03: Editor content edit on `posted` team post | Editor sends `PUT /api/posts/:id` `{ text: "Edited" }` on `posted` team post | Returns `403`; post remains `posted` with original `approved_by` |
| TC-04: Share comment on already-`posted` post | Client sends `approve` or `changes` after post became `posted` | Comment saved, `posts.status` stays `'posted'`, `approved_applied: false` |
| TC-05: Share approval default time | Draft with `date` and empty `time` approved via client share link | `posts.status = 'ready'`, `posts.time = '09:00'` |
| TC-06: Whitespace-padded share token rate limit | Requests alternating `/api/share/<tok>` and `/api/share/%20<tok>` | Share the exact same rate-limit bucket |
