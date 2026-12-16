# WORKFLOW: Personal Cloud Sync, JSON Backup/Restore & Local Workspace Modules
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: W-15, W-17, W-18, W-64, W-66, W-67, W-68, W-72, W-73, W-74

---

## Overview
Governs offline-first browser state persistence (`localStorage`, OPFS/IndexedDB, `sw.js`), personal bidirectional cloud sync (`GET/POST /api/sync`), personal JSON backup/restore conflict detection, Sites & Funnels version snapshots, Media Library binary hygiene, Header Notification Bell overdue evaluation, and `OmniTasks` quick-jump navigation.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Browser Creator (`app.js` + modules) | Edits posts, contacts, sites, campaigns, competitors, media library, and triggers backup/sync |
| Backend Sync API (`backend/src/app.js`) | Enforces optimistic `base_version` locking, nullable `stats` semantics, and `pendingDelivery` locks |
| Service Worker (`sw.js`) | Serves versioned offline shell (`omnisocial-v41-r192`) without caching `/api/` |

---

## Prerequisites
- Browser storage writes (`localStorage`, IndexedDB, OPFS) must ALWAYS be checked for success before reporting confirmation or deleting paired binaries.
- `stats` nullable metrics (`reach`, `engagement`, `posts_count`) MUST preserve `NULL` (unrecorded) vs `0` (recorded zero) across sync and exports.

---

## Workflow Tree

### STEP 1: Personal Bulk Cloud Sync (`GET /api/sync`, `POST /api/sync`)
**Actor**: Browser (`app.js`) <-> Backend (`app.js:2882-3242`)
**Action**:
1. `GET /api/sync` reads all 7 personal tables + `sync_version` inside a single read transaction (`BEGIN`..`COMMIT`) so WAL snapshots are mutually consistent.
2. `POST /api/sync` opens `BEGIN IMMEDIATE` BEFORE checking `base_version === syncVersion(req.userId)` (closing multi-process race).
3. For matched `stats` rows, omitted nullable columns (`reach`, `engagement`, `posts_count`) preserve `null` (NEVER coerced to `0`).
4. For matched `posts` rows, blocks transitioning to `'posted'` while `pendingDelivery(db, match.id)` is true (`409`).
5. `POST /api/outreach/opt-outs` runs inside `BEGIN IMMEDIATE` and calls `bumpSync(req.userId)` whenever outreach rows close so other devices detect the change.
**Timeout**: `beFetch` keeps `AbortController` active through BOTH response headers AND body parsing (`res.json()`/`res.blob()`).

### STEP 2: Personal JSON Backup Export & Restore (`app.js:8192-8576`)
**Actor**: Browser Creator
**Action**:
1. On startup, `restoreObserved` captures baseline serialized values of `BACKUP_STORAGE_KEYS` so external edits from **another tab** are caught before overwriting.
2. Whenever the **current tab** intentionally writes `"sm-theme"` or any of the 18 `BACKUP_EXTRA_KEYS` (via `store.set` or module helpers), it refreshes `restoreObserved` for that key (matching `sm-ideas`'s existing pattern) so same-tab theme toggles or module edits do not falsely lock out same-tab backup restore while cross-tab edits remain strictly blocked.

### STEP 3: Queue Deletion & Status Cycling (`app.js:3936-3983, 4296-4310`)
**Actor**: Browser Creator
**Action**:
1. Per-post in-flight lock (`postActionBusy` Set) prevents double-click duplicate `PUT`/`DELETE` calls.
2. After `await askConfirm(...)` and `await beFetch("DELETE ...")`, `delPost()` re-resolves `const idx = posts.findIndex(x => x.id === id)` instead of splicing a stale pre-`await` index.
3. After a team post `PUT` succeeds in `cycleStatus()`, UI updates even if local `localStorage` is constrained (team posts are stripped from `sm-posts` anyway).

### STEP 4: Sites & Funnels Version Save / Restore (`sites-funnels.js`)
**Actor**: Browser Creator
**Action**:
1. Clicking "Save version" writes structured `{ name, domain, pages }` snapshot into `ver.snapshot`.
2. `sanitizeSiteVersion()` validates structured snapshots AND gracefully upgrades legacy page-array snapshots instead of stripping `snapshot` to `undefined`.
3. Clicking "Restore" guards against missing/empty snapshots and restores `pages` cleanly without throwing `SyntaxError`.
4. All `save()` callers check boolean return and report storage errors honestly instead of reverting edits behind a false success toast.

### STEP 5: Media Library Hygiene & Cross-Module Navigation (`composer-media.js`, `shell-chrome.js`, `workspace.js`, `contacts-crm.js`, `competitors.js`, `campaigns-ai.js`)
**Actor**: Browser Creator
**Action**:
1. `removeLibraryItem()` verifies `saveLibrary(next)` succeeded BEFORE deleting the OPFS/IDB binary; `#lib-upload-input` re-reads fresh library before saving and deletes newly written binaries if `saveLibrary` fails or evicts items.
2. `shell-chrome.js` `isPostOverdueSafe()` calls `isOverdueReadyPost(p)` (the actual function in `app.js:1881`) and restricts fallback strictly to `status === 'ready'` non-WhatsApp posts.
3. `workspace.js` `OmniTasks` quick-jump selectors match both `h2` and `h3` on `#comp-list` and `#camp-ad-preview`.
4. `openShareView`, `sendShareDecision` (`app.js`), and `campaigns-ai.js` enforce `AbortController` timeouts through body read; `competitors.js` `lookupBlueskyProfile` enforces `credentials: "omit"`, `redirect: "error"`, and response size limits.

---

## Cleanup Inventory
| Resource | Created At | Destroyed By | Method |
|---|---|---|---|
| OPFS/IDB media binary | Library upload | `removeLibraryItem` (only after metadata save succeeds) or failed-upload rollback | `deleteAssetBinary(assetId)` |
| `AbortController` timers | `beFetch`, share view/comment, AI tester | `finally` after body read finishes | `clearTimeout(timer)` |
| Stale SW cache revisions | Deploy bump to `omnisocial-v41-r192` | `sw.js` `activate` event | `caches.delete(oldKey)` |

---

## Reality Checker Findings
| # | Finding | Severity | Spec Section | Resolution |
|---|---|---|---|---|
| RC-1 | `sites-funnels.js` saved `ver.snapshot` as an Array while `sanitizeSiteVersion` stripped Arrays -> `JSON.parse(undefined)` crash & permanent snapshot loss | Critical | Step 4 | Fixed snapshot format + legacy-array compat in `sites-funnels.js` |
| RC-2 | `POST /api/sync` coerced omitted nullable `stats` columns (`reach`, `engagement`, `posts_count`) from `NULL` to `0` and bypassed `pendingDelivery` | High | Step 1 | Fixed in `app.js` + regression tests |
| RC-3 | `POST /api/sync` checked `base_version` outside deferred `BEGIN`; `GET /api/sync` lacked read txn; `POST /api/outreach/opt-outs` skipped txn & `bumpSync` | High / Medium | Step 1 | Fixed in `app.js` + regression tests |
| RC-4 | `importData` blocked backup restore after any same-tab edit to `sm-theme` or 18 extra keys because `restoreObserved` was never refreshed on same-tab writes | High | Step 2 | Fixed baseline sync for same-tab writes in `app.js` |
| RC-5 | `delPost` spliced `posts` using stale pre-`await` index; `cycleStatus` lacked per-post lock & gated team-post UI on `store.set` | High / Low | Step 3 | Fixed in `app.js` |
| RC-6 | `shell-chrome.js:92` called nonexistent `isOverduePost` instead of `isOverdueReadyPost`, flagging drafts as overdue danger alerts | High | Step 5 | Fixed in `shell-chrome.js` |
| RC-7 | `beFetch` & `campaigns-ai.js` cleared fetch timeout before reading body; `openShareView`/`sendShareDecision` lacked timeouts entirely | Medium | Step 1 / 5 | Fixed in `app.js` and `campaigns-ai.js` |
| RC-8 | `workspace.js:86,90` targeted `h3` when Competitors & Campaigns render `h2` (broken quick-jump pills & command palette) | Medium | Step 5 | Fixed in `workspace.js` |
| RC-9 | `composer-media.js` deleted binaries on failed `saveLibrary` and orphaned binaries on failed upload; `contacts-crm.js`, `sites-funnels.js`, `competitors.js`, `whatsapp-inbox.js` ignored `save()` failure | Medium | Steps 4–5 | Fixed checked saves & binary cleanup |
| RC-10 | `competitors.js` `lookupBlueskyProfile` lacked `credentials: "omit"`, `redirect: "error"`, and size cap | Low | Step 5 | Hardened in `competitors.js` |

---

## Test Cases
| Test | Trigger | Expected Behavior |
|---|---|---|
| TC-01: Sync preserves `NULL` stats | `POST /api/sync` updates existing `stats` row omitting `reach`/`engagement`/`posts_count` | Columns remain `NULL`, never `0` |
| TC-02: Sync enforces `pendingDelivery` | `POST /api/sync` sets `status: 'posted'` on post with `delivery-verification-required:` hold | Returns `409`; post stays `ready` |
| TC-03: Outreach opt-out bumps `sync_version` | `POST /api/outreach/opt-outs` closes active outreach row | `users.sync_version` increments by 1 atomically |
| TC-04: Sites version save & restore | Click Save version -> re-render -> click Restore | Version snapshot survives `load()`/`sanitizeSiteVersion()` and restores pages without error |
| TC-05: Header bell overdue accuracy | Draft dated yesterday vs Ready post dated yesterday | Draft NOT flagged overdue; Ready post IS flagged overdue |
| TC-06: Same-tab theme toggle + restore | Toggle theme -> import backup in same tab | Restore succeeds; cross-tab edit still blocked |
