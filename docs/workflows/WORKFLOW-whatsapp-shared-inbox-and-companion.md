# WORKFLOW: Shared WhatsApp Inbox Bridge & Companion API
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect
**Status**: Approved
**Implements**: W-42, W-43, W-44, W-45, W-46, W-53..W-62, W-70

---

## Overview
Maps the end-to-end two-service WhatsApp messaging architecture: OmniSocial frontend (`whatsapp-inbox.js`) -> OmniSocial backend proxy (`backend/src/whatsapp-inbox.js`) -> WhatsApp Companion API (`whatsapp-tool/apps/api/src/`) -> Meta WhatsApp Cloud API, Store backends, and AI Providers. Eliminates split-brain takeover mutations, in-flight AI takeover race conditions, PostgreSQL OCR timestamp crashes, Express 4 unhandled rejections, and missing HTTP timeouts.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Workspace Agent (`owner`/`admin`/`editor`) | Views threads, assigns teammates, toggles takeover, sends replies, writes internal whisper notes |
| OmniSocial Backend Bridge (`backend/src/whatsapp-inbox.js`) | Enforces workspace RBAC, stores local assignments/takeover/whisper notes, proxies to companion |
| WhatsApp Companion API (`whatsapp-tool/apps/api`) | Handles Meta webhooks, Cloud API/stub sends, AI assistant, OCR payment verification, conversational checkout, store sync |
| Meta WhatsApp Cloud API / AI Provider / Store Backend | External third-party APIs |

---

## Prerequisites
- Bound companion credentials (`OMNI_WHATSAPP_WORKSPACE_ID`, `OMNI_WHATSAPP_INSTALLATION_ID`, `OMNI_WHATSAPP_SERVICE_KEY`, HTTPS/loopback `OMNI_WHATSAPP_SERVICE_URL`).
- All Express 4 `async` routes wrapped (`asyncRoute` in OmniSocial backend; `forwardErrors` / `asyncHandler` in `whatsapp-tool`).
- All outbound HTTP clients (`CloudApiAdapter`, `HttpStoreBackend`, `HttpAiProviders`) enforce `AbortSignal` timeouts and SSRF/redirect safety.

---

## Workflow Tree

### STEP 1: Human Takeover / Resume (`POST /api/workspaces/:id/whatsapp/inbox/:convId/takeover`)
**Actor**: Workspace Editor+ -> Backend Bridge -> Companion `/internal/omni-inbox/conversations/:id/takeover`
**Action**:
1. Validates role, boolean `paused`, and **pre-checks `THREAD_META_LIMIT` (5,000 rows)** BEFORE calling the companion (preventing split-brain remote mutation followed by local `409`).
2. Sends `POST .../takeover` (`7s` timeout, `redirect: 'error'`). Cancels response body on early error returns; returns `502 whatsapp_takeover_unconfirmed` on non-2xx companion replies (honoring `whatsapp-inbox.test.js` fail-closed contract).
3. Inside `BEGIN IMMEDIATE` (with `rollbackIfActive`): re-checks `stillSignedIn` (`token_version`) and `canRead()`, re-checks `THREAD_META_LIMIT`, upserts `whatsapp_thread_meta`, writes `audit_log` (`whatsapp.takeover`), commits.

### STEP 2: Inbound Webhook -> AI Sales Assistant Takeover Guard (`whatsapp-tool`)
**Actor**: Meta Webhook -> `InboxService` -> `AssistantService`
**Action**:
1. `InboxService.handleInbound` deduplicates by `wamid` and upserts conversation; preserves `state: "handed_to_owner"` when `botMuted === true` and `state === "handed_to_owner"`.
2. If `!botMuted` and `ai.mode !== "off"`, `AssistantService` generates draft using `safeFetch`-hardened `AiProviders` (timeout + SSRF + redirect protection).
3. **Pre-Auto-Send Takeover Re-check**: Inside `maybeAutoSend()` / `deliverDraft()`, re-reads fresh conversation from DB. If `botMuted` became `true` while LLM/STT/TTS was generating, **aborts auto-send** (keeps draft `pending` for human owner review).
4. When delivering an AI auto-reply, passes `{ preserveBotMuted: true }` to `inbox.sendMessage` so an AI reply can NEVER flip `botMuted` back to `false`.

### STEP 3: Payment Screenshot OCR Verification (`payments.service.ts`)
**Actor**: Customer Image Webhook -> `PaymentsService` -> PostgreSQL
**Action**:
1. Downloads media via timeout-guarded `CloudApiAdapter` and runs Vision OCR via `safeFetch`-hardened `AiProviders`.
2. Parses `reading.transactionTime`; if `Date.parse(...)` is `NaN`, records the freshness warning and passes `transactionTimeDetected: undefined` (valid ISO string ONLY) to `paymentVerifications.save()` so PostgreSQL `TIMESTAMPTZ` never rejects with SQLSTATE `22007`.

### STEP 4: Store Routes, Checkout Confirmation & Catalog Sync (`whatsapp-tool`)
**Actor**: Customer / Owner / `OrderStatusSyncService`
**Action**:
1. All 19 routes in `store.routes.ts` are wrapped with `forwardErrors` (zero unhandled Express 4 rejections).
2. `CheckoutFlowService.handleConfirm` serializes per conversation via `KeyedLock` so rapid duplicate `"CONFIRM"` messages cannot create duplicate orders.
3. `HttpStoreBackend` and `CloudApiAdapter` enforce `AbortSignal.timeout(25000)` so `OrderStatusSyncService` cannot permanently wedge `this.running = true`.
4. `WhatsAppCatalogService.resync()` pins the active catalog credentials per run (aborting if catalog disconnects/changes mid-sync) and validates `next` pagination URLs stay on `https://graph.facebook.com/`.
5. `createRateLimiter` bounds its in-memory `Map` with max-size eviction to prevent unbounded memory growth.

### STEP 5: Frontend Live Thread Refresh (`whatsapp-inbox.js`)
**Actor**: Browser Agent
**Action**:
1. `showThread()` prefers fresh `data.meta.humanTakeover` returned by the thread endpoint over stale list-cached `row.botMuted`.
2. `submitReply()` always refreshes thread messages after a successful `POST .../reply` — only clearing the input box if the user has not started typing a new follow-up message.
3. All `localStorage` mutations (`persistSavedReplies`, `saveThreadMeta`, `saveLocalThreads`) return boolean success and show an honest storage error instead of false confirmation when writes fail.

---

## Handoff Contracts

### OmniSocial Backend -> Companion Internal Bridge
- **Endpoints**: `GET /internal/omni-inbox/conversations[/:id/messages]`, `POST .../reply`, `POST .../takeover`
- **Auth**: `Authorization: Bearer <OMNI_WHATSAPP_SERVICE_KEY>`, `X-Omni-Workspace-Id`, `X-Omni-Installation-Id`
- **Timeout**: `7000ms`, `redirect: 'error'`, max 2 MiB JSON body.
- **Template Reply Payload**: `{ body, mode: 'text'|'template', templateName?, languageCode?, parameters? }`.

---

## Reality Checker Findings
| # | Finding | Severity | Spec Section | Resolution |
|---|---|---|---|---|
| RC-1 | `store.routes.ts` had 11 unwrapped Express 4 async routes (7 bare + 4 rethrowing via `sendOrderError`) | Critical | Step 4 | Wrapped all 11 with `forwardErrors` + regression test |
| RC-2 | `backend/src/whatsapp-inbox.js` had `'use strict'` on line 2 (no-op), 5 unwrapped async handlers (explicit `throw` at L427), post-companion `THREAD_META_LIMIT` split-brain, body leaks, and missing audit/session checks | Critical / High / Medium | Step 1 | Fixed all in `backend/src/whatsapp-inbox.js` + regression tests |
| RC-3 | In-flight AI reply bypassed `botMuted` takeover toggled mid-generation and silently unmuted bot via `inbox.sendMessage` | High | Step 2 | Fixed in `assistant.ts` & `inbox.service.ts` + Vitest regression test |
| RC-4 | Unparseable OCR `transactionTime` passed raw string to Postgres `TIMESTAMPTZ` (SQLSTATE `22007` dropping payment proofs) | High | Step 3 | Sanitized to valid ISO / `undefined` in `payments.service.ts` + Vitest test |
| RC-5 | Live `AiProviders` in `runtime-settings.ts` & `app.ts` used bare `fetch` instead of `createSafeFetch` | High | Step 2 | Wired `createSafeFetch` into `applyAi`, `disconnectAi`, and boot |
| RC-6 | `CloudApiAdapter` & `HttpStoreBackend` lacked fetch timeouts, risking permanent `OrderStatusSyncService` wedge | High | Step 4 | Added `AbortSignal.timeout(25000)` |
| RC-7 | `CheckoutFlowService.handleConfirm` lacked per-conversation `KeyedLock`; `WhatsAppCatalogService.resync` lacked catalog-switch pin & pagination host check | Medium | Step 4 | Added `KeyedLock`, catalog-ID pin & strict Meta URL guard |
| RC-8 | `whatsapp-inbox.js` overwrote fresh `data.meta.humanTakeover` with stale `row.botMuted` and skipped transcript refresh if user started typing next reply | Medium | Step 5 | Fixed in `whatsapp-inbox.js` |
| RC-9 | `createRateLimiter` Map unbounded; `auth.routes.ts` / `inbox.routes.ts` threw `500` on non-string body fields | Medium / Low | Step 4 | Bounded Map + `typeof === 'string'` 400 validation |
| RC-10 | `POST /webhooks/whatsapp` ran AI/media pipeline synchronously before 200 ACK; `POST .../reply` lacked an idempotency key | High | Steps 1–2 / 5 | **Fixed** via end-to-end `Idempotency-Key` deduplication (frontend `replyRetries` -> `backend/src/whatsapp-inbox.js` -> Companion `omni-inbox.routes.ts` `KeyedLock` + bounded TTL cache + `409` conflict guard) and post-persistence async webhook hook dispatch (`InboxService.handleInbound({ deferHook })` + per-conversation `KeyedLock` + `drainPendingHooks()` on shutdown) + tests `WF-RC10`, `WF-RC10A`, `WF-RC10B` |

---

## Test Cases
| Test | Trigger | Expected Behavior |
|---|---|---|
| TC-01: Takeover mid-LLM generation | Owner sets `botMuted = true` while AI draft is generating | Draft remains `pending`, NOT auto-sent, `botMuted` remains `true` |
| TC-02: Unparseable OCR timestamp | Vision OCR returns `"Today 3pm"` | `transactionTimeDetected` is `undefined`, warning recorded, verification saved cleanly |
| TC-03: `store.routes.ts` unexpected error | DB error inside `GET /store/orders` or `POST /store/orders` | Routed to Express error handler (`500` JSON), zero unhandled rejection |
| TC-04: Concurrent `"CONFIRM"` checkout | Two parallel `"CONFIRM"` intents on same conversation | Serialized by `KeyedLock`; exactly 1 order created |
| TC-05: Pre-companion `THREAD_META_LIMIT` check | Workspace at 5,000 meta rows calls `POST .../takeover` on thread 5,001 | Returns `409` BEFORE calling companion (`fetchImpl` called 0 times) |
| TC-06: Non-string login/inbox body | `POST /auth/login` with `{ email: 123 }` | Returns `400`, not `500` |
| TC-07: Reply idempotency replay & conflict (`RC-10A`) | Sequential & concurrent retries on `POST .../reply` with same `Idempotency-Key`, plus same key with different text | Exactly 1 outbound send (`201` then `200 idempotentReplay:true`, identical message ID, no duplicate audit); mismatched payload returns `409` |
| TC-08: Fast-ACK non-blocking webhook (`RC-10B`) | `POST /webhooks/whatsapp` with slow AI/media hook in production / Cloud API / async mode | Inbound message persisted synchronously before immediate `200 { received: true, async: true }`; deferred hooks serialize per conversation via `KeyedLock`, re-check `botMuted`, and drain cleanly on shutdown |
