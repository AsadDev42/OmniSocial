# WORKFLOW: Public YouTube Comments Proxy & Manual Inbox Reader
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect (with Reality Checker pass)
**Status**: Approved
**Implements**: W-48 (`backend/src/youtube-comments.js`, `yt-comments.js`), W-71 (`app.js` Manual Inbox `#inbox`)

---

## Overview
Provides (1) an allowlist-gated, read-only public YouTube top-level comments reader (`GET /api/comments/youtube?video_id=...`) with strict public-privacy verification and API key isolation, and (2) the local-first Manual Inbox reader (`#inbox`) for recording comments/DMs, drafting/copying replies without auto-sending, and separating browser-only manual records from connected WhatsApp conversations.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Allowlisted Server User | Requests read-only public YouTube comments for configured video IDs |
| Browser Creator | Logs, filters, opens, and drafts manual inbox replies locally (`sm-inbox`) |
| Express API (`youtube-comments.js`) | Enforces env allowlist, rate limit, public-video check, 2 MiB response cap, 8s shared timeout |
| YouTube Data API v3 | Returns video privacy status and published top-level comment threads |

---

## Prerequisites
- W-48: `OMNI_YOUTUBE_COMMENTS_ENABLED=1`, valid `OMNI_YOUTUBE_COMMENTS_KEY`, numeric `OMNI_YOUTUBE_COMMENTS_USER_ID`, and comma-separated 11-char `OMNI_YOUTUBE_COMMENTS_VIDEO_IDS` (max 25).
- W-71: Browser user signed out (local planner) OR signed in as the verified owner of existing browser data (preventing cross-account exposure).

---

## Trigger
- W-48: `GET /api/comments/youtube?video_id=<11-char-id>` (from `#inbox` YouTube reader UI)
- W-71: Navigating to `#inbox`, selecting a message, saving a draft reply, marking status, or logging a new manual message

---

## Workflow Tree

### STEP 1 (W-48): Allowlist, Auth & Query Validation
**Actor**: Express API (`youtube-comments.js`)
**Action**:
1. Reject `HEAD` with `405 Allow: GET` so Express never consumes provider quota.
2. Verify `requireAuth`, feature enabled (`503`), `Number(req.userId) === enabled.userId` (`403`), exact single `video_id` matching `/^[A-Za-z0-9_-]{11}$/` (`400`), and `video_id` in `enabled.videos` (`404`), then apply per-user rate limiter.
**Timeout**: Synchronous (< 50ms)
**Output on SUCCESS**: Proceed to Step 2.
**Output on FAILURE**: `400` / `401` / `403` / `404` / `405` / `429` / `503` JSON `{ code, error }`, zero outbound API calls.

---

### STEP 2 (W-48): Public Video Verification & Comment Thread Fetch
**Actor**: Express API (`youtube-comments.js`)
**Action**:
1. Create shared `AbortSignal.timeout(8000)` spanning both YouTube Data API v3 requests.
2. `GET /youtube/v3/videos?id=<videoId>&part=status` with `X-Goog-Api-Key` header and `redirect: 'error'`, response streamed and capped at `2 MiB`. Verify `privacyStatus === 'public'` (`404` otherwise).
3. Re-run `requireAuth` (guarding mid-flight logout/revocation), then `GET /youtube/v3/commentThreads?videoId=...&maxResults=25&moderationStatus=published&textFormat=plainText` under the same `signal` and `2 MiB` cap.
4. Validate every comment item (`videoId` match, `COMMENT_ID` shape, duplicate-ID guard, length caps, valid `publishedAt`, non-negative `totalReplyCount`).
5. Re-run `requireAuth` and return sanitized payload `{ source, scope, video_id, video_url, fetched_at, more_available, comments }`.
**Timeout**: `8000ms` total budget across both calls
**Output on SUCCESS**: `200` sanitized top-level comment array (never echoes API key).
**Output on FAILURE**:
  - `FAILURE(commentsDisabled)`: `403 youtube_comments_disabled`
  - `FAILURE(quota_or_429)`: `429 youtube_comments_quota`
  - `FAILURE(timeout)`: `504 youtube_comments_timeout`
  - `FAILURE(upstream_or_malformed)`: `502 youtube_comments_upstream`

---

### STEP 3 (W-71): Manual Inbox Reader & Reply Draft Workflow
**Actor**: Browser SPA (`app.js` `#inbox` + `yt-comments.js`)
**Action**:
1. Verify browser ownership gate (never expose another user's local `sm-inbox` rows).
2. Selecting a message opens it in the reader WITHOUT silently marking it `read`; user explicitly chooses status (`new`, `read`, `replied`, `closed`), drafts a reply (preserved across re-renders), copies reply to clipboard, or records external send.
3. Persisting edits checks browser storage snapshot/quota and calls `recordBackupBaselineKey` so JSON backup remains aligned.
**Timeout**: Client-side synchronous / clipboard promise
**Output on SUCCESS**: Local `sm-inbox` updated cleanly; manual records remain visibly distinct from live WhatsApp threads.
**Output on FAILURE**: `FAILURE(storage_quota_or_corrupt)` -> inline error shown, unsaved reply text retained in form.

---

### ABORT_CLEANUP: Stream Cancel & Unsent Draft Preservation
**Triggered by**: Oversized/non-JSON YouTube response, timeout, or browser storage write error.
**Actions**:
1. `boundedJson()`: cancels stream reader (`reader.cancel()`) and releases lock in `finally`.
2. `#inbox`: preserves user's unsent reply textarea content when save fails or view refreshes.

---

## State Transitions
```
Manual Inbox item: [new] <-> [read] -> [replied] -> [closed] (all explicit user actions, never silent on select)
YouTube request:   [auth+allowlist] -> [videos.status=public] -> [commentThreads 25] -> [200 JSON]
```

---

## Handoff Contracts

### Backend -> YouTube Data API v3
**Endpoints**: `GET https://youtube.googleapis.com/youtube/v3/videos`, `GET https://youtube.googleapis.com/youtube/v3/commentThreads`
**Headers**: `{ "Accept": "application/json", "X-Goog-Api-Key": "<env key>" }`, `redirect: 'error'`
**Timeout**: `8000ms` shared across both calls, `2 MiB` cap per response

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| Fetch `ReadableStreamDefaultReader` | Step 2 | `boundedJson` `finally` | `reader.cancel()` + `reader.releaseLock()` |

---

## Reality Checker Findings
| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-W48-1 | `youtube-comments.js` enforces strict allowlist, `HEAD -> 405`, public-video re-check, post-await `requireAuth`, `2 MiB` cap, and `8000ms` shared timeout | Info (Verified) | Step 1–2 | Confirmed clean; locked in `backend/test/youtube-comments.test.js` |

---

## Test Cases
| Test | Trigger | Expected behavior |
|---|---|---|
| TC-01: Non-public video | Video ID on allowlist becomes unlisted/private | `404 youtube_video_unavailable`, `commentThreads` never called |
| TC-02: `HEAD` quota guard | `HEAD /api/comments/youtube?video_id=...` | `405 Allow: GET`, zero provider calls |
| TC-03: Timeout | Upstream hangs > 8s | `504 youtube_comments_timeout` |
| TC-04: Manual Inbox select | Click unread message in `#inbox` | Opens reader without silently flipping `new -> read`; preserves unsent reply |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | `X-Goog-Api-Key` is never serialized into error responses or logs | Verified: `youtube-comments.js:94-112` | High |

## Open Questions
- None.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Initial build-ready spec created for W-48 and W-71 | Verified against `youtube-comments.js`, `yt-comments.js`, `app.js` |
