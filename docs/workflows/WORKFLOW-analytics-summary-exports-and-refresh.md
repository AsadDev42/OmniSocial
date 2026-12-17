# WORKFLOW: Analytics Summary, Multi-Format Exports & Live Provider Refresh
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect (with Reality Checker pass)
**Status**: Approved
**Implements**: W-25 (`GET /api/analytics/summary`), W-26 (`GET /api/analytics/export.{csv,md,xlsx,pptx}`), W-27 (`POST /api/analytics/refresh`)

---

## Overview
Provides authenticated personal analytics rollups, snapshot-verified multi-format exports (CSV streaming, Markdown, Excel `.xlsx`, PowerPoint `.pptx`), and owner-scoped live provider metric refresh into SQLite `stats` without ever overwriting manual records or faking live connectivity.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Authenticated User | Requests summary rollups and downloads filtered CSV/MD/XLSX/PPTX reports |
| Verified Analytics Owner (`ANALYTICS_OWNER_USER_ID`) | Triggers live provider metric refresh (`POST /api/analytics/refresh`) |
| Express API (`backend/src/app.js`) | Filters, verifies SHA-256 snapshot digest, throttles binary renders, writes refreshed rows |
| Report Generators (`analytics-{report,markdown,excel,powerpoint}.js`) | Computes sort-invariant rollups, formula/XSS-safe Markdown, OOXML `.xlsx`, and `.pptx` decks |
| External Analytics Endpoint (`ANALYTICS_API_URL`) | Optional HTTPS JSON endpoint returning `{ platforms: [...] }` |

---

## Prerequisites
- Valid bearer session (`requireAuth`).
- For W-26 binary exports (`.xlsx`, `.pptx`): 64-hex SHA-256 `snapshot` digest matching current server query result.
- For W-27 live refresh: `ANALYTICS_OWNER_USER_ID === req.userId`, verified `email_verified_at`, valid HTTPS `ANALYTICS_API_URL`, and `ANALYTICS_API_KEY`.

---

## Trigger
- W-25: `GET /api/analytics/summary?days=&platform=&from=&to=`
- W-26: `GET /api/analytics/export.{csv,md,xlsx,pptx}?days=&from=&to=&platform=&account=&accounts=&q=&sort=&snapshot=`
- W-27: `POST /api/analytics/refresh`

---

## Workflow Tree

### STEP 1 (W-25): Analytics Summary Rollup
**Actor**: Express API (`backend/src/app.js`)
**Action**: Validate `analyticsFilter(req)`, query up to latest 365 observations per `(platform, omni_norm(account))`, compute `growth`, `growthPercent`, and `engagementRate` preserving `null` vs `0`, normalize handles via `normalizeHandle()` when excluding overlapping platform totals (so bare `"@"` never double-counts), and return honest `live: false` summary JSON.
**Timeout**: Synchronous SQLite read (< 5s `busy_timeout`)
**Output on SUCCESS**: `200 { days, platform, live: false, configured, totals, platforms }`
**Output on FAILURE**: `FAILURE(validation_error)` -> `400 { error }`
**Observable states**: Customer sees summary totals matching export rollup; DB read-only; no secrets logged.

---

### STEP 2 (W-26): Multi-Format Export & Snapshot Integrity Check
**Actor**: Express API (`exportAnalytics`) + Report Generators
**Action**:
1. Reject duplicate query params, non-GET binary methods (`405`), invalid SHA-256 `snapshot`, invalid date ranges, >10 multi-account pairs, or invalid `sort`.
2. Query `stats` via SQLite iterator (`LIMIT max + 1`: CSV streams unlimited rows, MD/XLSX cap at `5,000`, PPTX caps at `240`).
3. For MD/XLSX/PPTX: return `413 report_too_large` if over cap, `404 report_empty` if zero rows, `409 report_changed` if `snapshot !== snapshotDigest(rows)`.
4. For binary formats (`.xlsx`/`.pptx`), enforce `activeBinaryReports < 2` concurrency semaphore (`503 report_busy` with `Retry-After: 2`).
5. Generate output with formula-injection neutralization (CSV leading `'`, XLSX `inlineStr`, MD HTML entities, PPTX plain text) and deterministic `reportMetrics(rows)` rollup; always decrement `activeBinaryReports` in `.finally()`.
**Timeout**: Bounded by row cap + concurrency semaphore (2 concurrent binary builds max)
**Output on SUCCESS**: `200` attachment download (`text/csv`, `text/markdown`, XLSX, PPTX).
**Output on FAILURE**: `400` / `404` / `405` / `409` / `413` / `503` JSON error; zero partial binary files sent.
**Observable states**: Customer downloads exact previewed dataset or sees actionable stale-preview prompt; Operator sees no memory spike (CSV streamed line-by-line, binary capped).

---

### STEP 3 (W-27): Live Analytics Provider Refresh
**Actor**: Express API (`POST /api/analytics/refresh`)
**Action**:
1. Reject unknown query/body fields (`400`). Check `analyticsSourceFor(req.userId)`; if unconfigured/unverified/non-owner, return `200 { ok: false, live: false, configured: false, status: 'not_connected' }`.
2. Fetch `ANALYTICS_API_URL` with `Authorization: Bearer <key>`, `redirect: 'error'`, `AbortSignal.timeout(15000)`, streaming response capped at `1 MB`.
3. Re-verify `analyticsSourceFor(req.userId)` post-await to guard against mid-flight revocation.
4. Validate `payload` (reject `ok: false`/`success: false` and non-array `platforms`), cap at 100 items (recording excess in `skipped`).
5. Open `BEGIN IMMEDIATE` transaction: for each item, reject future dates (`> today`), all-null metrics, in-batch duplicates, and existing non-`'api'` manual records (keeping manual records untouched); upsert `'api'` rows within the 5,000-row user cap; bump `users.sync_version` if any saved; `COMMIT`.
**Timeout**: `15000ms` HTTP fetch + `5000ms` SQLite `busy_timeout`
**Output on SUCCESS**: `200 { ok, live, configured: true, saved, skipped, records }`
**Output on FAILURE**:
  - `FAILURE(timeout | network | 4xx/5xx | >1MB | bad_shape)`: return `502`, zero DB mutations
  - `FAILURE(db_error)`: `ABORT_CLEANUP` (`rollbackIfActive(db)`), return `500`, zero partial writes
**Observable states**: Customer sees refreshed provider rows & skipped reasons; manual rows preserved; `users.sync_version` incremented on commit.

---

### ABORT_CLEANUP: Refresh Rollback & Binary Slot Release
**Triggered by**: Any SQLite error inside Step 3 or generator exception inside Step 2.
**Actions**:
1. Step 3: `rollbackIfActive(db)` -> leaves `stats` and `sync_version` completely unchanged.
2. Step 2: `.finally(() => { activeBinaryReports--; })` -> prevents semaphore leak.

---

## State Transitions
```
Binary render slot: [idle (0..1)] -> (GET .xlsx/.pptx) -> [active (+1)] -> (resolve/reject) -> [released (-1)]
stats row:          [absent] -> (POST /api/analytics/refresh) -> [source='api']
stats row:          [source='manual'] -> (POST /api/analytics/refresh) -> [unchanged, logged in skipped[]]
```

---

## Handoff Contracts

### Backend -> Analytics Provider (`ANALYTICS_API_URL`)
**Endpoint**: `GET ${ANALYTICS_API_URL}` (`Authorization: Bearer <key>`, `redirect: 'error'`)
**Success response**: `{ "platforms": [{ "platform": "string", "account?": "string", "date?": "YYYY-MM-DD", "followers": "int", "reach?": "int|null", "engagement?": "int|null", "posts_count?": "int|null" }] }`
**Failure response**: HTTP != 2xx or `{ "ok": false }` -> mapped to `502`
**Timeout**: `15000ms`, `1 MB` body cap

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| `activeBinaryReports` counter | Step 2 | `finally` | Decrement semaphore |
| SQLite transaction on `stats` | Step 3 | `catch` | `rollbackIfActive(db)` |

---

## Reality Checker Findings
| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-W25-1 | `GET /api/analytics/summary` checked raw `x.account` instead of `normalizeHandle(x.account)`, double-counting bare `"@"` platform totals alongside named accounts | High | Step 1 | Fixed in `backend/src/app.js` (and `app.js` `analyticsRollup`) |
| RC-W27-1 | `POST /api/analytics/refresh` used deferred `BEGIN` instead of `BEGIN IMMEDIATE`, risking immediate `SQLITE_BUSY` on write upgrade under WAL concurrency | Medium | Step 3 | Fixed in `backend/src/app.js` |

---

## Test Cases
| Test | Trigger | Expected behavior |
|---|---|---|
| TC-01: Bare `"@"` parity | Stats with `"@"` and `"@studio"` on Instagram | Summary totals equal `reportMetrics()` export totals (`0%` delta) |
| TC-02: Stale export snapshot | Modify `stats` after preview digest | `.md`/`.xlsx`/`.pptx` return `409 report_changed` |
| TC-03: Binary concurrency cap | 3 simultaneous `.xlsx`/`.pptx` requests | 3rd receives `503 report_busy` + `Retry-After: 2` |
| TC-04: Manual record protection | Refresh returns date matching existing `source='manual'` row | Manual row untouched, entry recorded in `skipped[]` |
| TC-05: Formula injection defense | Account named `=CMD|' /C calc'!A0` | Neutralized across CSV, MD, XLSX, PPTX |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | `ANALYTICS_API_URL` is operator-configured trusted HTTPS | Verified: `secretUrlOk(url)` + `ANALYTICS_OWNER_USER_ID` | Low |

## Open Questions
- None; multi-provider fan-out remains a separate future capability track.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Spec created for W-25/W-26/W-27; RC-W25-1 & RC-W27-1 fixed | Locked in `backend/test/model-qa.test.js` & `workflow-architect-fixes.test.js` |
