# WORKFLOW: Personal Cloud Sync, Analytics Nullability, Local Backup/Restore & Media Library
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: `GET/POST /api/sync`, `POST /api/outreach/opt-outs`, Personal JSON Backup/Restore, OPFS/IndexedDB Local Media Library, Library-to-Compose Handoff

---

## Overview
Protects Personal workspace data integrity across browser-to-server cloud sync, local JSON backup/restore, and device-local OPFS/IndexedDB media storage. Guarantees that unrecorded (`NULL`) analytics metrics never silently turn into `0`, same-tab edits never poison local backup restores, OPFS/IDB writes never orphan binaries, and Library-to-Compose handoffs respect workspace/edit/conflict gates.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Browser Planner (`app.js`, `composer-media.js`) | Manages `localStorage`, OPFS, IndexedDB, JSON export/import, and chunked Personal Sync |
| Backend Sync API (`backend/src/app.js`) | Reads/writes Personal SQLite tables under `sync_version` optimistic concurrency |
| SQLite Database (`db.js`) | Stores Personal `posts`, `accounts`, `outreach`, `outreach_opt_outs`, `stats` (nullable metrics), `library_items`, `bio_links`, `inbox_messages` |

---

## Prerequisites
- Browser `localStorage` available for planner state; OPFS / IndexedDB `omnisocial-media-v1` optional for full-res local media binaries.
- For Cloud Sync: authenticated user, matching `base_version`, and zero multi-slide local Personal carousels (`protectLocalCarouselSync`).

---

## Trigger
1. Cloud Sync: `GET /api/sync`, `POST /api/sync`, `POST /api/outreach/opt-outs`
2. Local Backup/Restore: Settings **Export backup** / **Import backup** (`app.js:8365-8620`)
3. Local Media Library: Upload (`#lib-upload-input`), Save to Library (`#media-save-lib`), Use in Compose (`[data-lib-compose]`)

---

## Workflow Tree

### STEP 1: Personal Cloud Sync Write (`POST /api/sync`)
**Actor**: Sync API (`backend/src/app.js:2922-3242`)
**Action**: Validates entire payload before opening `BEGIN IMMEDIATE`. Inside `BEGIN IMMEDIATE`, re-checks `users.sync_version === base_version` (preventing TOCTOU overwrites from concurrent MCP/CLI/scheduler writes), enforces `pendingDelivery(db, match.id)` before marking a post `'posted'` or deleting an unconfirmed delivery row, and preserves `NULL` for omitted nullable `stats` columns (`reach`, `engagement`, `posts_count`). Bumps `sync_version` atomically inside the same transaction.
**Timeout**: 5s SQLite `busy_timeout`
**Input**: `{ base_version: number, posts?, accounts?, outreach?, stats?, library?, bioLinks?, inbox? }`
**Output on SUCCESS**: `{ ok: true, counts, _sync_version }` -> DONE
**Output on FAILURE**:
  - `FAILURE(sync_conflict)`: `sync_version !== base_version` inside `BEGIN IMMEDIATE` -> `409` (`sync_conflict`), rollback via `rollbackIfActive(db)`.
  - `FAILURE(pending_delivery)`: Attempted delete or `'posted'` transition on unconfirmed delivery post -> `409`, rollback.
  - `FAILURE(validation_error)`: Rejects whole sync with `400` before touching DB.

**Observable states during this step**:
  - Customer sees: Sync badge updates or shows conflict prompt to export backup before resolving.
  - Operator sees: `sync_version` strictly monotonic.
  - Database: Unrecorded analytics remain `NULL`, never `0`; opt-out mutations (`POST /api/outreach/opt-outs`) run in `BEGIN IMMEDIATE` and bump `sync_version`.

---

### STEP 2: Same-Tab Local JSON Backup & Restore (`app.js`)
**Actor**: Browser Planner (`app.js:8378-8610`)
**Action**: Tracks `restoreObserved` baseline for every `BACKUP_STORAGE_KEYS` key. Whenever same-tab code intentionally writes any backup-covered key (or via `window.OmniBackupSync.noteKey(k)` / `storage` event distinction), updates `restoreObserved` so legitimate same-tab edits do NOT trigger false cross-tab conflicts, while genuine edits from another tab STILL abort restore safely before writing. When restore writes `sm-accounts-list`, immediately reloads in-memory `PLATFORMS` and refreshes `browserAccountListBase` so subsequent account/note edits work without reloading.
**Timeout**: Synchronous `localStorage` write
**Input**: Validated backup JSON file + user confirmation
**Output on SUCCESS**: Selected categories restored atomically; `restoreObserved` & account bases synced -> DONE
**Output on FAILURE**:
  - `FAILURE(cross_tab_change)`: Another tab modified a target key -> abort before any write; toast advises reload.
  - `FAILURE(quota_exceeded)`: Restore aborted/rolled back; prior storage intact.

---

### STEP 3: Local Media Binary Save & Library Cap Eviction (`composer-media.js`)
**Actor**: Composer Media (`composer-media.js:356-401, 992-1004, 2794-2826`)
**Action**:
  1. `storeBinaryAsset`: Writes OPFS file and persists IndexedDB `blobs` metadata. If `idbPut` fails, immediately deletes the just-written OPFS `.bin` file so no orphan binary remains on disk, and returns `{ storage: "none", metadataSaved: false }`.
  2. `#lib-upload-input`: Passes `requireSaved: true` so failed storage writes never create broken Library cards.
  3. `saveLibrary`: When trimming beyond `MAX_LIBRARY_ITEMS` (40), collects evicted items and invokes `deleteAssetBinary(evicted.assetId)` so evicted full-res OPFS/IDB binaries are freed instead of leaking forever.
**Timeout**: Async IDB/OPFS transaction

---

### STEP 4: Library "Use in Compose" Guarded Handoff (`composer-media.js:2857-2878`)
**Actor**: Composer Media (`composer-media.js`)
**Action**: Before attaching a Library card to Compose via `[data-lib-compose]`:
  1. Checks `needsWorkspaceSetup("composer")`, `editId` (never overwrites media on a queued post currently being edited), `addPostBusy`, `personalDraftConflict`, and Team workspace selection (`$("p-workspace").value` — local device slides cannot attach to Team drafts).
  2. Confirms replacement if Compose already has media/carousel, then resolves `slideFromLibraryItem` and verifies `item.assetId -> slide.blobUrl` succeeded.
  3. Re-checks state after `await` before mutating Compose slides.
**Output on FAILURE**:
  - `FAILURE(guarded_state)`: Shows plain-English reason toast; Compose draft/edit untouched.

---

### ABORT_CLEANUP: Partial Storage Write Recovery
**Triggered by**: `idbPut` failure, `localStorage` quota error, or `POST /api/sync` conflict
**Actions**:
  1. Delete orphaned OPFS `.bin` file when IDB metadata write fails.
  2. Roll back SQLite transaction via `rollbackIfActive(db)`.
  3. Keep existing browser drafts and accounts untouched.

---

## State Transitions
```
Analytics Metric:   [NULL (unrecorded)] --(sync update w/ omitted field)--> [NULL (preserved)]
                    [NULL (unrecorded)] --(explicit 0)--> [0 (recorded zero)]
Media Asset:        [writing OPFS] -> (IDB ok) -> [stored] -> (evicted >40 or deleted) -> [freed]
                    [writing OPFS] -> (IDB fail) -> [OPFS deleted -> none]
```

---

## Handoff Contracts

### Browser -> Backend Sync
**Endpoint**: `POST /api/sync`
**Payload**: `{ base_version: number, stats?: [{ platform, account, date, followers, reach?: number|null, engagement?: number|null, posts_count?: number|null, source }] }`
**Success response**: `{ ok: true, counts: { ... }, _sync_version: number }`
**Failure response**: `{ error: string, code?: 'sync_conflict' | 'repeat_conflict' | 'title_conflict' }` (`400`/`409`)
**Timeout**: 30s (`beFetch`)

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| OPFS `.bin` file | Step 3 (`writeOpfsBlob`) | Step 3 (`idbPut` fail) / Library eviction / Reset | `deleteOpfsBlob(assetId)` |
| IDB `blobs` record | Step 3 (`idbPut`) | Library eviction (>40) / Delete / Reset | `deleteAssetBinary(assetId)` |

---

## Reality Checker Findings

| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-C1 | `backend/src/app.js:3196-3201` overwrote omitted nullable `stats` columns (`reach`, `engagement`, `posts_count`) with `0` on sync update | High | Step 1 | Fixed: preserve `null` for nullable `stats` fields on sync update |
| RC-C2 | `backend/src/app.js:2857-2869` `POST /api/outreach/opt-outs` mutated Personal `outreach` without transaction or `bumpSyncVersion` | Medium | Step 1 | Fixed: wrapped in `BEGIN IMMEDIATE` + `bumpSyncVersion` |
| RC-C3 | `backend/src/app.js:2930-3228` `POST /api/sync` used DEFERRED `BEGIN`, never re-checked `sync_version` inside TX, and skipped `pendingDelivery` guard on `'posted'`/delete | Medium | Step 1 | Fixed: `BEGIN IMMEDIATE`, inside-TX `sync_version` re-check, `pendingDelivery` guard, `rollbackIfActive` |
| RC-C4 | `app.js:8378-8502,8564` caused false-positive backup restore conflicts after any same-tab module edit and desynced `sm-accounts-list` in memory after restore | High | Step 2 | Fixed: same-tab storage write hook updates `restoreObserved` (while `storage` event from other tabs still triggers conflict) + refresh `PLATFORMS` & `browserAccountListBase` after restore |
| RC-C5 | `composer-media.js:356-386,995,2801` orphaned OPFS `.bin` on `idbPut` failure, allowed broken Library cards, and leaked OPFS/IDB binaries when Library exceeded 40 items | High | Step 3 | Fixed: rollback OPFS file on `idbPut` failure, require `saved` on `#lib-upload-input`, free binaries of evicted items past cap |
| RC-C6 | `composer-media.js:2857-2878` `[data-lib-compose]` bypassed edit-mode, Team-workspace, conflict, setup, and post-await guards | High | Step 4 | Fixed: added full parity guards matching Compose tray & Library Carousel |

---

## Test Cases

| Test | Trigger | Expected behavior |
|---|---|---|
| TC-C01: Sync preserves `NULL` analytics metrics on re-sync | Push `stats` with only `followers` twice via `POST /api/sync` | `reach`, `engagement`, `posts_count` remain `null`, not `0` |
| TC-C02: Opt-out bumps `sync_version` | `POST /api/outreach/opt-outs` closes existing Personal outreach row | `users.sync_version` increments atomically |
| TC-C03: Sync blocks deleting or marking `posted` a `pendingDelivery` post | `POST /api/sync` omits or sets `status:'posted'` on unconfirmed delivery post | Returns `409`; post and queue hold preserved |
| TC-C04: Same-tab edit then backup restore | Edit Contact/Theme/Site in same tab -> Import backup | Succeeds cleanly; cross-tab edit still aborts safely |
| TC-C05: Library cap eviction & OPFS cleanup | Fail `idbPut` during `storeBinaryAsset`; add 41st Library item | Orphan OPFS deleted; 41st item frees 40th evicted binary |
| TC-C06: Library `[data-lib-compose]` blocked on Team / Edit mode | Open Team workspace or edit queued post -> click Use in Compose | Blocked with clear toast; Team/Edit media untouched |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | Browser `storage` event fires only for cross-tab modifications, never same-tab writes | Standard HTML Storage spec | Same-tab writes intercepted cleanly via wrapper |

## Open Questions
- None.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Audit uncovered RC-C1 through RC-C6 | Spec approved; all 6 findings fixed and tested |
