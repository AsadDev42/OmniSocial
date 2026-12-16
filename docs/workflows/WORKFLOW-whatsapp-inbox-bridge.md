# WORKFLOW: OmniSocial <-> WhatsApp Companion Inbox, Webhook, AI, Payments & Store Sync
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: OmniSocial WhatsApp Bridge (`whatsapp-inbox.js`, `backend/src/whatsapp-inbox.js`), Companion Bridge (`omni-inbox.routes.ts`), Inbound Webhook & Takeover (`inbox.service.ts`, `assistant.ts`, `payments.service.ts`), Store Checkout & Order Sync (`checkout.flow.ts`, `order-status-sync.ts`, `store.routes.ts`), WebSocket Server (`ws.server.ts`)

---

## Overview
Defines the end-to-end messaging, takeover, AI drafting/payment verification, checkout, order-sync, and bridge contracts across OmniSocial's browser inbox, Express backend proxy, and the standalone TypeScript/PostgreSQL WhatsApp companion service.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| WhatsApp Customer | Sends inbound text/image/audio messages via Meta Cloud API webhook |
| OmniSocial Teammate (`owner`/`admin`/`editor`) | Reads threads, adds internal notes, assigns threads, toggles human takeover, sends text/template replies |
| OmniSocial Backend (`backend/src/whatsapp-inbox.js`) | Enforces workspace RBAC, stores local assignments/team notes, proxies bound companion calls |
| WhatsApp Companion (`whatsapp-tool/apps/api`) | Processes webhooks, manages `bot_muted` hard-stop, runs checkout/AI/payments, syncs store orders, fans out WS events |
| Meta Cloud API / Store Backend / AI Provider | External delivery, catalogue/order sync, and LLM/OCR/STT/TTS endpoints |

---

## Prerequisites
- Bound workspace env vars match on both services (`OMNI_WHATSAPP_WORKSPACE_ID`, `OMNI_WHATSAPP_INSTALLATION_ID`, `OMNI_WHATSAPP_SERVICE_URL`, `OMNI_WHATSAPP_SERVICE_KEY`).
- PostgreSQL migrations `0001`–`0004` applied on companion; SQLite migrations applied on OmniSocial backend.

---

## Trigger
1. Inbound webhook: `POST /webhooks/whatsapp` (HMAC-verified)
2. Operator inbox actions: `GET/POST/DELETE /api/workspaces/:id/whatsapp/inbox/*` -> `/internal/omni-inbox/*`
3. Background store sync: 60s interval + `GET /store/orders` (`runIfStale(45_000)`)
4. Owner dashboard: `/inbox/*`, `/store/*`, `/ai/*`, `/settings/*`, `WS /ws`

---

## Workflow Tree

### STEP 1: Inbound Webhook Processing & `botMuted` Hard-Stop
**Actor**: Companion (`whatsapp.routes.ts` -> `inbox.service.ts` -> `checkout.flow.ts` / `assistant.ts` / `payments.service.ts`)
**Action**:
  1. Verifies Meta signature (or rejects unsigned payloads in production when running unconfigured stub adapter unless explicitly allowed in test/dev).
  2. Upserts contact/conversation and deduplicates message by `wamid` PK. Guards `event.timestamp` bounds before `new Date(...).toISOString()`.
  3. Preserves `state = "handed_to_owner"` when `conversation.botMuted === true` (never overwrites to `"awaiting_owner"` during takeover).
  4. Only runs Checkout / AI / Payments hooks when `!conversation.botMuted`.
  5. Inside `AssistantService.maybeAutoSend` / `deliverDraft`: re-checks `conversation.botMuted` right before sending AND passes `{ preserveBotMuted: true }` so automated/checkout/order messages NEVER silently unmute a human-taken-over chat.
  6. Inside `PaymentsService.recordVerification`: validates `Date.parse(reading.transactionTime)` before persisting `transactionTimeDetected` (passes `null` for non-ISO OCR text so PostgreSQL `TIMESTAMPTZ` never crashes and drops the alert).
**Timeout**: 15s on all outbound Meta/AI/Store HTTP calls (`AbortSignal.timeout`).
**Output on FAILURE**:
  - `FAILURE(order_error_in_checkout)`: `checkout.flow.ts` catches `OrderError` (e.g., `out_of_stock`), replies clearly to the customer, and resets/keeps actionable state instead of hanging silently.
  - `FAILURE(invalid_ocr_time)`: Stores `transactionTimeDetected = null`, `fresh = false`, alerts owner safely.

---

### STEP 2: Human Takeover Handoff (`POST .../takeover`)
**Actor**: Frontend (`whatsapp-inbox.js`) -> Backend (`backend/src/whatsapp-inbox.js`) -> Companion (`omni-inbox.routes.ts` -> `inbox.service.ts`)
**Action**:
  1. Frontend captures active workspace/epoch/mode before `await beFetch` and discards stale responses if workspace, route, or local mode changed.
  2. Backend checks workspace role, `THREAD_META_LIMIT` (5,000 for new rows), and `stillSignedIn` **BEFORE** mutating companion state (preventing split-brain where companion flips `botMuted` and backend then returns `409`).
  3. Backend calls `POST /internal/omni-inbox/conversations/:id/takeover` (`7s` timeout). Maps companion `404` -> `404 whatsapp_not_found` (not `502`), cancels unread error bodies, re-checks `stillSignedIn` + `canRead()`, and commits `whatsapp_thread_meta`.
  4. Companion `setBotMuted(id, false)` clears `state: "handed_to_owner"` -> `"open"`.
**Timeout**: 7s backend -> companion

---

### STEP 3: Text & Template Reply Handoff (`POST .../reply`)
**Actor**: Frontend -> Backend -> Companion -> Meta Cloud API / Stub Adapter
**Action**:
  1. Backend validates `mode === 'template'` requires non-empty `templateName` (preventing `400` from companion turning into misleading `502`), passes through valid template payload, and checks `stillSignedIn` after upstream response.
  2. Companion `StubWhatsAppAdapter` generates collision-free per-instance IDs (`stub-msg-<hex>-<counter>`) so restarts/disconnects never collide on `messages.id` PK across conversations, and bounds `this.sent` ring buffer.
  3. Frontend `submitReply()` clears `replyText`, resets `tplSel.value` (for template replies too — fixing `!tplSel.value` bug!), clears `sm-wa-server-drafts`, and ALWAYS refreshes the thread (`await showThread(row, false)`) on confirmed `201` even if operator typed while in flight.
**Timeout**: 7s backend -> companion; 15s companion -> Meta Graph API.

---

### STEP 4: Store Order Status Sync & Express Route Safety (`store.routes.ts`, `order-status-sync.ts`)
**Actor**: Companion Store Service
**Action**:
  1. All 11 `async` route handlers in `store.routes.ts` are wrapped in `asyncHandler` so rejections flow to Express error middleware instead of hanging sockets.
  2. `OrderStatusSyncService.run()` re-reads each order from the repository immediately before saving a remote status update so a concurrent `markPaid()` (`paymentStatus = "paid"`) is NEVER reverted to `"unpaid"` and concurrent history entries are preserved. Updates `lastRunAt` only after a successful pass.
  3. `orders.markPaid()` refuses marking a `cancelled` order as `"paid"`.

---

### STEP 5: Media Proxy, Safe-Fetch SSRF & WebSocket Security
**Actor**: Companion Security Boundary (`inbox.routes.ts`, `cloud-api.adapter.ts`, `safe-fetch.ts`, `ws.server.ts`, `dashboard.ts`)
**Action**:
  1. `inbox.routes.ts` / `cloud-api.adapter.ts`: validates `mediaId` format (`/^[A-Za-z0-9._-]{1,128}$/`) and encodes path segment so Graph API traversal is impossible.
  2. `safe-fetch.ts`: blocks IPv4-compatible/translated/NAT64/site-local IPv6 private ranges (`::7f00:1`, `::ffff:0:*`, `64:ff9b::*`, `fec0::/10`), and refuses replaying `POST` request bodies across cross-origin redirects.
  3. `ws.server.ts`: NEVER echoes `wat.auth.<jwt>` back in the `Sec-WebSocket-Protocol` HTTP 101 response header; terminates sockets cleanly on shutdown.
  4. `dashboard.ts`: adds `"/internal"` to `API_PREFIXES` so unmatched `/internal/*` requests return `404` instead of `200 index.html`.
  5. `auth.routes.ts` & `inbox.routes.ts`: validate `typeof === "string"` before calling `.trim()` (returns `400` instead of `500`).

---

### ABORT_CLEANUP: Companion Error & Shutdown Handling
**Triggered by**: Upstream timeout, DB error, or `SIGTERM`
**Actions**:
  1. Cancel unread HTTP error streams on all adapters/proxy calls.
  2. Reject unhandled async errors cleanly via `asyncHandler`.
  3. Terminate WS sockets before closing HTTP server and DB pool.

---

## State Transitions
```
Conversation:  [open (muted=false)] -> (inbound) -> [awaiting_owner (muted=false)]
               [any] -> (takeover / AI handover) -> [handed_to_owner (muted=true)]
               [handed_to_owner (muted=true)] -> (inbound) -> [handed_to_owner (muted=true)] (preserved!)
               [handed_to_owner (muted=true)] -> (AI/order send) -> [handed_to_owner (muted=true)] (never self-unmutes!)
               [handed_to_owner (muted=true)] -> (explicit unmute) -> [open (muted=false)]
Order Payment: [unpaid] -> (markPaid) -> [paid] (monotonic: OrderStatusSync never reverts paid -> unpaid)
```

---

## Handoff Contracts

### OmniSocial Backend -> Companion Internal Bridge
**Endpoints**:
- `GET /internal/omni-inbox/conversations`
- `GET /internal/omni-inbox/conversations/:id/messages`
- `POST /internal/omni-inbox/conversations/:id/reply`
- `POST /internal/omni-inbox/conversations/:id/takeover`
**Headers**: `Authorization: Bearer <OMNI_WHATSAPP_SERVICE_KEY>`, `X-Omni-Workspace-Id`, `X-Omni-Installation-Id`
**Timeout**: 7s (backend), 15s (companion -> Meta Graph API)
**Error Mapping**: Companion `404` -> Backend `404 whatsapp_not_found`; Companion `400` -> Backend `400`; Upstream failure -> `502` with unconfirmed warning.

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| `StubWhatsAppAdapter.sent` | Step 3 (stub sends) | Ring buffer cap (500) | FIFO eviction |
| `whatsapp_thread_meta` | Step 2 / Assign | Workspace delete | `DELETE WHERE workspace_id = ?` |
| Unread HTTP response bodies | Step 2 / 3 | Error returns | `body.cancel().catch(() => {})` |

---

## Reality Checker Findings

| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-W1 | `inbox.service.ts:69-82,144-149`, `assistant.ts:535-607`, `order-actions.ts:108`, `app.ts:150` silently unmuted `botMuted` on automated sends & overwrote `handed_to_owner` on inbound | Critical | Step 1 | Fixed: re-check `botMuted` before auto-send, pass `preserveBotMuted: true` from automated senders, preserve `handed_to_owner` when muted, reset to `open` on unmute |
| RC-W2 | `payments.service.ts:193` passed non-ISO OCR `transactionTime` into Postgres `TIMESTAMPTZ`, crashing & dropping payment alerts | Critical | Step 1 | Fixed: only persist `transactionTimeDetected` when `Number.isFinite(Date.parse(...))`, else `null` |
| RC-W3 | `stub.adapter.ts:33,47` reset `stub-msg-1` counter across restarts/disconnects, causing Postgres PK collision across conversations & unbounded `sent` leak | High | Step 3 | Fixed: per-instance random hex prefix (`stub-msg-<hex>-<n>`) + 500-item ring buffer cap |
| RC-W4 | `store.routes.ts:87-380` had 11 unwrapped `async` route handlers in Express 4 | High | Step 4 | Fixed: wrapped all 11 handlers with `asyncHandler` |
| RC-W5 | `order-status-sync.ts:63-112` clobbered concurrent `markPaid()` back to `"unpaid"` and updated `lastRunAt` before `try` | High | Step 4 | Fixed: re-read latest order before applying sync, preserve monotonic `paid` & history, update `lastRunAt` on success |
| RC-W6 | `cloud-api.adapter.ts`, `ai/providers.ts`, `store.backend.ts` lacked HTTP timeouts & error body cancellation | High | Step 1 / 3 / 4 | Fixed: added `AbortSignal.timeout(15_000)` and response body cancellation on non-2xx |
| RC-W7 | `inbox.routes.ts:99` + `cloud-api.adapter.ts:187` allowed `mediaId` Graph API path traversal; `safe-fetch.ts:52-67,193-228` missed IPv6 private forms & replayed POST body across cross-origin redirects; `ws.server.ts:97-103` echoed JWT in `Sec-WebSocket-Protocol` | High | Step 5 | Fixed: strict `mediaId` regex + `encodeURIComponent`, closed IPv6 SSRF ranges, blocked cross-origin POST redirect body replay, refused echoing `wat.auth.*` protocol |
| RC-W8 | `whatsapp-inbox.js:1626` `!tplSel.value` prevented ALL template replies from clearing input/template/draft or refreshing thread | High | Step 3 | Fixed: clear input/template/draft when unchanged from submitted values and ALWAYS refresh thread after confirmed 201 |
| RC-W9 | `backend/src/whatsapp-inbox.js:1-2,140,261-314,327-356` had inactive `'use strict'`, split-brain takeover before `THREAD_META_LIMIT`, unmapped `404` -> `502`, missing `stillSignedIn` re-checks, missing `templateName` validation, uncancelled streams | High | Step 2 / 3 | Fixed: strict mode line 1, pre-check limit before companion call, map `404` -> `404`, validate `templateName` for templates, re-check `stillSignedIn`, cancel error bodies |
| RC-W10 | `checkout.flow.ts:387-398` uncaught `OrderError` hung customer; `auth.routes.ts`/`inbox.routes.ts` `.trim()` 500 on non-string; `dashboard.ts` served SPA on `/internal/*`; `whatsapp-inbox.js:1283` `takeoverBtn` missing epoch/workspace/localMode guard | Medium | Step 1 / 2 / 5 | Fixed: catch `OrderError` in checkout with customer reply, validate string types, exclude `/internal` from SPA catch-all, guard `takeoverBtn` against stale workspace/epoch/mode |

---

## Test Cases

| Test | Trigger | Expected behavior |
|---|---|---|
| TC-W01: `botMuted` survives inbound + automated send | Mute conversation -> inbound message + order/AI send | `botMuted` stays `true`, `state` stays `handed_to_owner`; explicit unmute resets to `open` |
| TC-W02: Non-ISO OCR payment timestamp | OCR returns `"Yesterday 3pm"` | Verification saved with `transactionTimeDetected: null, fresh: false`, owner alerted |
| TC-W03: Two `StubWhatsAppAdapter` instances never collide | Create two fresh stub adapters and send messages | Distinct `stub-msg-*` IDs; zero Postgres PK collisions |
| TC-W04: `OrderStatusSyncService` preserves concurrent `markPaid` | `markPaid` runs while `getOrderStates` is in flight returning `UNPAID` | `paymentStatus` remains `"paid"` and both history entries survive |
| TC-W05: `mediaId` traversal, IPv6 SSRF, WS token echo | `GET /inbox/media/..%2Fme`, `safeFetch("http://[::127.0.0.1]/")`, WS `wat.auth.<jwt>` | Media rejected `400`, IPv6 SSRF rejected, WS never echoes `wat.auth.*` |
| TC-W06: Backend WhatsApp bridge takeover limit, 404, template validation | Hit 5,000 limit or 404 on takeover; send `mode:"template"` without `templateName` | Companion never mutated on limit `409`; `404` propagated; missing `templateName` returns `400` |
| TC-W07: Frontend template reply refresh | Confirm 201 on template reply in `whatsapp-inbox.js` | Clears `replyText`, resets `tplSel`, clears draft, refreshes thread |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | `StubWhatsAppAdapter.verifySignature()` returns `true` in non-prod/test suites (`inbox-flow.test.ts`, `hardening.test.ts`) | Verified: `whatsapp-tool/apps/api/tests/` | Breaking test webhook harness if disabled in dev/test |

## Open Questions
- Should `InMemoryQueue` in `whatsapp-tool/apps/api/src/index.ts` be wired asynchronously for Meta webhooks when deployed behind a multi-second AI provider? Tracked for next hosted-deployment phase (requires verifying webhook 200-ack behavior against `inbox-flow.test.ts`).

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Audit identified RC-W1 through RC-W10 across companion & bridge | Spec approved; fixes implemented and verified with Vitest + Node tests |
