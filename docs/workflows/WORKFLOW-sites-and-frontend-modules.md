# WORKFLOW: Sites Versions, Contacts CRM, Campaigns/AI, Queue Recovery & Service Worker
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: Sites & Funnels Version Restore & Cross-Tab Isolation (`sites-funnels.js`), Contacts CRM Persistence (`contacts-crm.js`), Campaigns/AI Rollback (`campaigns-ai.js`), Queue/Workspace/Share Edge Guards (`app.js`), Service Worker Update Prompt (`sw.js`, `app.js`)

---

## Overview
Protects browser-resident growth modules, workspace administration dialogs, client review dialogs, and service-worker updates from silent data loss, broken version restores, false-success toasts on storage failure, cross-tab overwrites, and stale-tab races.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Creator / Operator | Saves/restores Sites versions, manages Contacts/Campaigns/Queue/Workspaces, reloads on SW update |
| Browser Storage (`localStorage`, `sessionStorage`) | Durable single-origin persistence with quota limits and cross-tab visibility |
| Service Worker (`sw.js`) | Network-first shell caching, offline fallbacks, and versioned cache cleanup |

---

## Prerequisites
- Locked Constitution Article II: Calendar interior layout, approved rounded L+dot brand assets, and white-first `shadcn/ui` tokens remain untouched.
- Strict CSP (`script-src 'self'`, zero inline styles/handlers).

---

## Trigger
1. Sites: Click **Save version** (`#site-publish-btn`) / **Restore** (`[data-ver-restore]`) / Overview growth refresh (`OmniOverviewGrowth.refresh()`)
2. Contacts: Edit/Move/Delete/Note/Sync (`contacts-crm.js`), WhatsApp Save to Contacts (`whatsapp-inbox.js:1650`)
3. Campaigns & AI: Add/Delete FAQ, New Flow, Reset Starters (`campaigns-ai.js`)
4. Workspace/Queue/Share/SW: Rename/Delete Workspace, Delete Account, Queue Duplicate/Edit Result/Move/Undo, Public Share Review, SW `updatefound` (`app.js`)

---

## Workflow Tree

### STEP 1: Sites Version Save, Sanitization & Restore (`sites-funnels.js`)
**Actor**: Sites Module (`sites-funnels.js:248-266, 830-843, 1018-1034`)
**Action**:
  1. `#site-publish-btn` stores version snapshot as a deep-cloned `{ name, domain, pages }` object (matching `sanitizeSiteVersion`) — AND `sanitizeSiteVersion` ALSO accepts legacy Array snapshots (normalizing to `{ name: "", domain: "", pages: sanitizedArray }`) so existing saved versions survive without loss.
  2. `[data-ver-restore]` extracts `pages = Array.isArray(ver.snapshot) ? ver.snapshot : ver.snapshot?.pages`, refuses with a clear toast if snapshot pages are missing/empty (never `JSON.parse(undefined)`), checks cross-tab `siteSnapshot`, persists via `save()`, and rolls back `proj.pages` if `save()` fails.
  3. `OmniOverviewGrowth.refresh()` (`campaigns-ai.js:1879`) reads `sm-sites` count read-only via `readArr("sm-sites")` instead of calling `OmniSites.load()` (preserving Sites' `siteSnapshot` cross-tab guard and unsaved in-memory edits).
**Timeout**: Synchronous `localStorage` write
**Output on FAILURE**:
  - `FAILURE(storage_full)`: Restores `proj.pages = previousPages`, toasts error, zero data loss.
  - `FAILURE(missing_snapshot)`: Refuses cleanly with plain-English message, zero `SyntaxError`.

---

### STEP 2: Contacts CRM Honest Saves, Deduplicated Sync & Capacity Guard (`contacts-crm.js`)
**Actor**: Contacts Module (`contacts-crm.js:239-525, 1130-1220`, `whatsapp-inbox.js:1650-1662`)
**Action**:
  1. Every mutating action (`upsert`, `moveStage`, opt-out toggle, delete, edit details, add note, `syncFromWorkspace`) checks the boolean return value of `save()`; on `false` (quota/storage failure), reverts/does not claim success and displays an explicit failure toast.
  2. `syncFromWorkspace()` deduplicates timeline entries using a deterministic signature (`type + source note`) so clicking **Sync Outreach & Inbox** repeatedly never duplicates existing timeline entries.
  3. `upsert()` refuses creating a new contact when already at `MAX_CONTACTS` (2,000) instead of silently evicting the oldest contact; WhatsApp "Save to Contacts" uses `OmniContacts.saveManualSource` (or checks return status) and only toasts success on durable save.

---

### STEP 3: Campaigns & AI Atomic Rollback (`campaigns-ai.js`)
**Actor**: Campaigns Module (`campaigns-ai.js:319-325, 726-741, 1215-1245, 1547-1550`)
**Action**: Moves `syncAiConfigFromForm()` / `syncFlowFromForm()` / `syncLlmFromForm()` calls INSIDE the `changeAiConfig(edit)` callback so `before = structuredClone(aiConfig)` is captured BEFORE any mutation. If `saveAiConfig()` rejects (cross-tab conflict or quota), `aiConfig` cleanly restores to `before`.

---

### STEP 4: Workspace Dialogs, Queue Guards, Share Timeout & SW Update (`app.js`, `sw.js`)
**Actor**: Core App (`app.js`)
**Action**:
  1. Workspace rename/delete (`app.js:11634-11654`): uses `withBusy` lock, passes snapshotted `selectedWs` (never mutated global `workspaceId`), and verifies `selectedWs === workspaceId && selectedScope === inviteScope()` after confirm/prompt dialogs.
  2. Delete account (`app.js:11630`): clears local deleted-account auth state directly without triggering the unsaved-draft discard prompt or sending `POST /api/auth/logout` with the deleted token.
  3. Queue cross-tab protection (`app.js:2002-2046, 3490-3537, 3979-3982`): guards `dupPost`, `editPostResult`, and `movePost`/`reorderPost` with `personalQueueWriteAllowed()` for personal posts; team undo refreshes `mergeTeamPosts()` when reverting to `review` so `review_decision_version` stays valid.
  4. `beFetch` 401 expiry (`app.js:9841`): strips trailing slash on `backend.url` when matching `url` so expired tokens always clear.
  5. Public Share dialog (`app.js:10993, 11056`): adds 15s `AbortController` timeout + request sequence counter so `shareSending` can never lock permanently on stalled network.
  6. Library `useTemplate` / `addTagSet` (`app.js:9476, 10743`): returns early if `needsWorkspaceSetup("composer")` redirected to `#s-entry`.
  7. Service Worker update toast (`app.js:9627`): passes explicit `"Refresh"` action label instead of defaulting to `"Undo"`, and bumps `sw.js` cache key (`omnisocial-v41-r186`).

---

### ABORT_CLEANUP: Local Storage Quota & Conflict Recovery
**Triggered by**: `QuotaExceededError`, cross-tab storage modification, or network timeout
**Actions**:
  1. Roll back in-memory state (`proj.pages`, `aiConfig`, `contacts`) before re-rendering.
  2. Never emit a false-success toast when `save()` returns `false`.
  3. Release `shareSending` / busy locks in `finally`.

---

## State Transitions
```
Sites Version:   [editing] -> (Save version) -> [snapshot {name,domain,pages}] -> (load/sanitize) -> [snapshot preserved] -> (Restore) -> [pages restored]
Contacts Save:   [mutated] -> (save()===true) -> [persisted + success toast]
                 [mutated] -> (save()===false) -> [reverted + error toast]
SW Update Toast: [updatefound] -> [toast(..., reload, "Refresh")] -> (click Refresh) -> [reloaded on new cache]
```

---

## Handoff Contracts

### Sites -> Contacts Test Lead
**Call**: `window.OmniContacts.saveManualSource({ name, handle, platform, email, phone, source: "Sites & Funnels", note })`
**Success**: `{ ok: true, contact }`
**Failure**: `{ ok: false, reason: "storage" | "limit" | "invalid" }` -> Sites displays inline warning without claiming capture.

### Public Share Dialog -> Backend
**Endpoints**: `GET /api/share/:token`, `POST /api/share/:token/comment`
**Timeout**: 15s `AbortController` -> on abort, resets `shareSending = false` and shows retryable timeout message.

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| `AbortController` timeout timers | Step 4 (`openShareView`, `sendShareDecision`) | `finally` | `clearTimeout(timer)` |
| Old `omnisocial-*` SW caches | SW `install` | SW `activate` | `caches.delete(k)` (scoped to `omnisocial-*`) |

---

## Reality Checker Findings

| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-D1 | `sites-funnels.js:252,834,1024` stored `pages` Array snapshot while `sanitizeSiteVersion` stripped Arrays, causing every version Restore to throw `SyntaxError` and subsequent edits to wipe all snapshots | Critical | Step 1 | Fixed: store `{ name, domain, pages }` object, accept legacy Array snapshots in sanitizer, guard restore |
| RC-D2 | `campaigns-ai.js:1879` `OmniOverviewGrowth.refresh()` called `OmniSites.load()`, advancing `siteSnapshot` and discarding unsaved Sites edits | High | Step 1 | Fixed: read `sm-sites` read-only via `readArr("sm-sites")` |
| RC-D3 | `contacts-crm.js` ignored `save()` failures (false success toasts), duplicated timelines on `syncFromWorkspace()`, and evicted oldest contact at 2,000 cap on `upsert()` | Medium | Step 2 | Fixed: check `save()` return on all mutations, deduplicate sync timeline entries, enforce 2,000 cap on `upsert()`, use checked save in WhatsApp |
| RC-D4 | `campaigns-ai.js:726-741,1215-1245,1547` mutated `aiConfig` before `changeAiConfig()` cloned rollback snapshot | Medium | Step 3 | Fixed: run form sync inside `changeAiConfig` callback |
| RC-D5 | `app.js:11623-11654` workspace rename/delete lacked locks & used live `workspaceId` after dialogs; `delete-account-btn` ran `backendLogout()` with discard prompt & dead token | Medium | Step 4 | Fixed: lock buttons, verify `selectedWs`, clear deleted-account state directly without discard prompt/dead `/logout` |
| RC-D6 | `app.js:2002-2046,3490-3537,3979-3982` `dupPost`/`editPostResult`/`movePost` skipped `personalQueueWriteAllowed()`; team undo back to `review` left `review_decision_version` empty | Medium | Step 4 | Fixed: enforce `personalQueueWriteAllowed()`, refresh `mergeTeamPosts()` on team undo |
| RC-D7 | `app.js:9627` SW update toast button displayed `"Undo"` instead of `"Refresh"`; `9841` trailing-slash 401 token-clear bug; `10993,11056` Share dialog lacked timeout; `9476,10743` Library template/hashtag bypassed setup gate | Low-Medium | Step 4 | Fixed: explicit `"Refresh"` label, normalized `backend.url` on 401, 15s `AbortController` + seq counter on Share dialog, setup gate check on `useTemplate`/`addTagSet` |

---

## Test Cases

| Test | Trigger | Expected behavior |
|---|---|---|
| TC-D01: Sites Save version -> render -> Restore | Save v1 -> edit page -> click Restore on v1 | Snapshot survives `load()`/`sanitizeSiteProject()`; page content restores cleanly with zero `SyntaxError` |
| TC-D02: Overview refresh preserves Sites cross-tab guard | Edit Sites in Tab B -> call `OmniOverviewGrowth.refresh()` in Tab A | Tab A `siteSnapshot` unchanged; does not silently clobber Tab B |
| TC-D03: Contacts storage failure & deduplicated sync | Mock `localStorage.setItem` throw during add note / stage move; run `syncFromWorkspace()` twice | Error toast shown (never false success); zero duplicate timeline entries |
| TC-D04: Campaigns rollback on failed save | Mock `localStorage.setItem` throw on Add FAQ / New Flow | `aiConfig` rolls back completely to pre-mutation state |
| TC-D05: App SW toast label, 401 normalization, Share timeout & setup gate | Static/VM verification of `app.js` handlers | `"Refresh"` button label, trailing-slash 401 clears token, Share dialog aborts cleanly after timeout |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | Existing `sites-funnels.js` users may already have Array snapshots in `localStorage["sm-sites"]` | Verified: `sites-funnels.js:834` | Sanitizer supports both Array and `{ name, domain, pages }` formats seamlessly |

## Open Questions
- None.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Audit identified RC-D1 through RC-D7 | Spec approved; fixes implemented and verified with automated tests |
