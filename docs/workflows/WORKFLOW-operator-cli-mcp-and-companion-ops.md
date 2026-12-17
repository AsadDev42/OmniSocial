# WORKFLOW: Operator CLIs, Local MCP Server, Smoke Rehearsal & Companion Ops
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect (with Reality Checker pass)
**Status**: Approved
**Implements**: W-50 (`backend/scripts/snapshot-sqlite.cjs`), W-51 (`backend/mcp-server.js`), W-52 (`npm run smoke:carousel-release`), W-63 (`whatsapp-tool/apps/api/src/ops/ops.routes.ts`)

---

## Overview
Defines the operational, verification, and local AI-agent tooling workflows: atomic WAL-safe SQLite snapshotting (W-50), local stdio JSON-RPC 2.0 MCP tool dispatch (W-51), production-entry carousel release smoke rehearsal (W-52), and WhatsApp Companion readiness/audit/metrics monitoring endpoints (W-63).

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Server Operator / CI | Runs SQLite snapshot CLI and carousel release smoke rehearsal |
| Local AI Assistant / MCP Client | Invokes 14 tools over stdio JSON-RPC 2.0 against local SQLite |
| Uptime Monitor / Load Balancer | Polls public `GET /ready` (and `GET /health`) on WhatsApp Companion |
| Companion Owner | Queries authenticated `GET /audit` and `GET /metrics` |

---

## Prerequisites
- W-50: Existing OmniSocial SQLite file (`PRAGMA user_version` in `1..30`) and non-existent `--out` path.
- W-51: Existing user matching `OMNI_USER_ID` (positive integer `1..1e9`) unless `OMNI_CREATE_USER=1` is explicitly passed for bootstrap.
- W-52: Clean local Node runtime; runs exclusively against a disposable temporary SQLite file with `OMNI_SCHEDULER_MODE=off`.
- W-63: Companion API booted; valid owner JWT for `/audit` and `/metrics`.

---

## Trigger
- W-50: `node backend/scripts/snapshot-sqlite.cjs --source <path> --out <new-path>`
- W-51: `node backend/mcp-server.js` (JSON-RPC 2.0 lines on `stdin`)
- W-52: `npm run smoke:carousel-release --prefix backend`
- W-63: `GET /ready`, `GET /audit?limit=&actor=&action=`, `GET /metrics`

---

## Workflow Tree

### STEP 1 (W-50): Durable SQLite WAL Snapshot
**Actor**: `snapshot(source, output)` (`backend/scripts/snapshot-sqlite.cjs`)
**Action**:
1. Validate explicit `--source` and `--out` flags (reject `:memory:`, unknown flags, or existing `dest` via `lstatSync`).
2. Open source DB read-only (`allowExtension: false`, `busy_timeout=5000`), verify `users`/`posts` tables and `1 <= user_version <= MIGRATIONS.length`.
3. Create private staging dir (`.omni-snapshot-*`) in target parent and execute `VACUUM INTO ?` (captures committed WAL safely without modifying source).
4. Reopen staging copy read-only, verify matching `user_version` and `PRAGMA quick_check === 'ok'`.
5. `chmod 0o600`, `fsyncSync`, and atomically `fs.linkSync(temporary, dest)` (fails if destination raced into existence without overwriting).
**Timeout**: SQLite `busy_timeout = 5000ms`
**Output on SUCCESS**: `{ version, bytes }` logged, exit `0`.
**Output on FAILURE**: `ABORT_CLEANUP` deletes `.omni-snapshot-*` staging dir, leaves source & any existing destination untouched, exit `1`.

---

### STEP 2 (W-51): Local MCP Stdio JSON-RPC Dispatch
**Actor**: `backend/mcp-server.js`
**Action**:
1. Validate `OMNI_USER_ID` strictly (`^\d+$`, `1..1e9`); refuse implicit user creation unless `OMNI_CREATE_USER=1` (atomic `SAVEPOINT` creates user + personal workspace).
2. Read JSON-RPC 2.0 requests (`initialize`, `tools/list`, `tools/call`) for 14 registered tools (`list_posts`, `create_post`, `update_post_status`, `delete_post`, `list_accounts`, `list_outreach`, `add_outreach`, `analytics_summary`, `list_workspaces`, `list_connections`, `list_team_members`, `list_inbox`, `update_post_result`, `publish_queue`).
3. Enforce identical invariants as HTTP API: `postClock.problem()` DST guard, `WhatsApp Business` feed block, `automatedDeliveryIssue()`, `pendingDelivery()` lock, `hasCarouselReferences()` guard, workspace RBAC roles, and zero token exposure in `list_connections`.
**Timeout**: Per-command SQLite `busy_timeout = 5000ms`
**Output on SUCCESS**: JSON-RPC response on `stdout` (`isError: false`).
**Output on FAILURE**: Structured JSON-RPC error or tool `isError: true` message without crashing stdio loop.

---

### STEP 3 (W-52): Carousel Release Smoke Rehearsal
**Actor**: `backend/scripts/smoke-carousel-release.js`
**Action**: Boots actual `server.js` against an isolated disposable DB with `OMNI_SCHEDULER_MODE=off`, rehearses registration/workspace/carousel reference + original upload/snapshot-sqlite backup/restore, and tears down cleanly.
**Timeout**: Bounded script timeout
**Output on SUCCESS**: Exit `0` with verified summary; zero production files/DB touched.

---

### STEP 4 (W-63): Companion Ops Readiness, Audit & Metrics
**Actor**: `whatsapp-tool/apps/api/src/ops/ops.routes.ts`
**Action**:
- `GET /ready` (public): Execute `await repos.ping().catch(() => false)` and return `200 status:'ready'` or `503 status:'not_ready'` with provider engine names only (never tokens/URLs/keys).
- `GET /audit` (owner JWT required): Truncate `limit` to integer `[1, 500]` (`Math.trunc`) so Postgres `LIMIT $n` never receives a float; filter by optional `actor` and `action` prefix.
- `GET /metrics` (owner JWT required): Aggregate conversation counts (`handedToOwner`, `botMuted`), per-conversation message status counts, order/unpaid counts, and pending AI drafts/payments.
**Timeout**: Database query timeout
**Output on SUCCESS**: `200` JSON (`ReadinessResponse`, `{ entries }`, `MetricsResponse`)
**Output on FAILURE**:
  - `FAILURE(db_down_on_ready)`: `503 { status: 'not_ready', checks: { database: 'error', ... } }`
  - `FAILURE(unauthenticated_audit_metrics)`: `401` before DB access

---

### ABORT_CLEANUP: Staging Cleanup
**Triggered by**: Any failure in W-50 `snapshot()` or W-52 smoke script.
**Actions**:
1. Close `copy` and `src` SQLite handles in nested `finally` blocks.
2. `fs.rmSync(staging, { recursive: true, force: true })` so zero temporary files remain.

---

## State Transitions
```
W-50 Snapshot: [staging created] -> (VACUUM INTO + quick_check ok) -> [0600 + fsync + linkSync] -> [staging deleted]
W-63 /ready:   [db ping ok] -> [200 ready] | [db ping false / throws] -> [503 not_ready]
```

---

## Handoff Contracts

### MCP Client <-> `backend/mcp-server.js`
**Transport**: `stdin` / `stdout` newline-delimited JSON-RPC 2.0
**Payload**: `{ "jsonrpc": "2.0", "id": "number|string", "method": "tools/call", "params": { "name": "string", "arguments": "object" } }`
**Failure response**: `{ "jsonrpc": "2.0", "id": "...", "result": { "isError": true, "content": [{ "type": "text", "text": "..." }] } }`

### Monitor -> Companion `GET /ready`
**Success response**: `200` `{ "status": "ready", "mode": "live|stub", "checks": { "database": "ok|memory", "whatsappEngine": "...", "aiMode": "...", "storeBackend": "..." } }`
**Failure response**: `503` `{ "status": "not_ready", "checks": { "database": "error", ... } }`

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| `.omni-snapshot-*` staging directory | Step 1 (W-50) | `finally` | `fs.rmSync(..., { recursive: true, force: true })` |
| Disposable smoke SQLite DB + child server | Step 3 (W-52) | Script `finally` | Process kill + temp dir unlink |

---

## Reality Checker Findings
| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-W63-1 | `GET /audit?limit=12.7` passed non-integer float into repository `LIMIT` (failing Postgres `bigint` cast with 500) | Medium | Step 4 | Fixed with `Math.trunc()` in `ops.routes.ts` |
| RC-W63-2 | `GET /ready` did not catch a rejected `repos.ping()` promise, returning unhandled `500` instead of `503 not_ready` | Medium | Step 4 | Fixed with `repos.ping().catch(() => false)` in `ops.routes.ts` |

---

## Test Cases
| Test | Trigger | Expected behavior |
|---|---|---|
| TC-01: WAL snapshot integrity | `snapshot(src, dest)` on WAL-active DB | `dest` passes `PRAGMA quick_check`, mode `0600`, staging dir removed |
| TC-02: Existing destination refusal | `snapshot(src, existingFile)` | Throws error without overwriting `existingFile` |
| TC-03: MCP write guard parity | `create_post` with DST-skipped time or `WhatsApp Business` | Rejected cleanly, zero DB row inserted |
| TC-04: Companion `/audit` float limit | `GET /audit?limit=12.7` | Truncated to integer `12`, returns `200` |
| TC-05: Companion `/ready` DB throw | `repos.ping()` rejects | Returns `503` with `status: "not_ready"` and `database: "error"` |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | `fs.linkSync` works within the same filesystem parent dir | Verified: staging created in `path.dirname(dest)` (`snapshot-sqlite.cjs:28`) | Low |

## Open Questions
- None.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Initial build-ready spec created for W-50, W-51, W-52, W-63; RC-W63-1 & RC-W63-2 fixed | Locked in `whatsapp-tool/apps/api/tests/workflow-architect-fixes.test.ts` |
