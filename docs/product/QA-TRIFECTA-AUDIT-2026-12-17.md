# OmniSocial 3-Pillar Independent Audit & Remediation Report (`omnisocial-v41-r198`)

**Date**: 2026-12-17  
**Baseline Audited**: `dde03cb` (`origin/main`, `omnisocial-v41-r197`)  
**Reviewers**: GIS QA Engineer (`agency-gis-qa-engineer`), Model QA Specialist (`agency-model-qa-specialist`), Workflow Architect (`agency-workflow-architect`)  
**Overall Verdict**: **PASS** (after fixing all Critical, High, Major, and Medium defects found across all 3 pillars and locking every invariant with automated disk-verified regression tests)

---

## Pillar 1 — GIS QA Engineer (`agency-gis-qa-engineer`)

**Status**: **PASS** (0 Critical, 0 open Major, 0 open Minor)

### Findings & Remediations
| ID | Severity | Domain | Finding (Pre-Fix Evidence) | Remediation & Post-Fix Proof | Status |
|---|---|---|---|---|---|
| GIS-01 | **Major** | Schema Completeness & ER Topology | `backend/src/db.js` runs `PRAGMA user_version = 30` (30 migrations, 25 persistent tables), but `database-er.drawio` omitted 4 columns added in migrations 25–29 (`posts.youtube_title`, `posts.recycle_until`, `share_links.review_binding`, `share_links.review_scope`) and `technical-architecture.drawio` omitted `v30` and the 10 wired direct publishers. | Added all 4 columns to `database-er.drawio` (shifting `bio_links` + waypoint to `y=560`/`573` for zero overlap), synced `technical-architecture.drawio` (`sw.js r198`, `v30`, `10 Direct + BulkPublish MCP`), and verified all 3 `.drawio` diagrams: `database-er.drawio` (`70` vertices, `25` edges), `technical-architecture.drawio` (`14` vertices, `8` edges), `user-flows.drawio` (`19` vertices, `16` edges) — `0` duplicate IDs, `0` dangling edges, `0` vertex overlaps, `0` child overflows. | **Fixed & Verified** |
| GIS-02 | **Major** | Temporal CRS Validity | `resolveDirectConnection()` in `backend/src/scheduler.js` did not validate calendar-date existence on `token_expires_at`, allowing impossible dates such as `2026-02-30` to roll over to `2026-03-02T23:59:59Z` in JS `Date`. | Added exact UTC calendar round-trip guard matching `publishGuard()` so impossible calendar expiry dates fail closed (`guard.ok === false`). | **Fixed & Verified** |
| GIS-03 | **Minor** | Spatial / SVG / Metadata Integrity | Verified `0` geographic GIS datasets (`Permissions-Policy: geolocation=()` active), `website/platform-icons.svg` (`17/17` referenced symbols present, `0` broken `<use>` refs), `sitemap.xml` (`13/13` files exist with git-synced `<lastmod>`), and `sw.js` (`87/87` cached paths exist on disk). | Locked ER v30 column parity, 25-box zero-overlap geometry check, 17-symbol SVG check, and direct-connection impossible-date CRS test permanently in `backend/test/gis-qa-integrity.test.js`. | **Verified** |

---

## Pillar 2 — Model QA Specialist (`agency-model-qa-specialist`, Pass #2 Adversarial Audit)

**Status**: **PASS (Sound)** — 5 High-severity gaps discovered beyond the initial `091c837` audit and fully remediated across M1, M2, M3, and M4.

### Findings & Quantified Impact
| ID | Model | Severity | Finding (Pre-Fix Evidence) | After Remediation | Status |
|---|---|---|---|---|---|
| MQA-01 | M1 (`grounding.ts`) | **High** | Hallucination firewall used `(?<![A-Za-z0-9])` / `(?![A-Za-z0-9])`, returning `0` flags (**100% leak rate**) on attached currencies (`Rs1500`, `PKR2500`, `1500PKR`, `500Rs`, `5USD`, `5percent`), Pakistani magnitude words (`2 hazar`, `1.5 lakh`), and Urdu/Arabic-Indic numerals (`۵۰۰۰`). | Added 1:1 Unicode numeral normalization (`۰-۹`/`٠-٩`/`０-９`), attached currency/percent extraction, and Pakistani/Urdu magnitude multipliers (`hazar`/`lakh`/`crore`/`ہزار`/`لاکھ`/`کروڑ`/`روپے`/`فیصد`) while keeping alphanumeric codes (`SKU1234`, `#8500ABCD`) and small non-currency counts (`2 to 4 working days`) clean: **100% catch rate (`0%` leak)**. | **Fixed & Verified** |
| MQA-02 | M1 (`providers.ts`) | **High** | `parsePositiveAmount()` dropped standard Pakistani bank/Easypaisa/JazzCash `"/-"` amounts (`"Rs. 1,700/-"`, `"PKR 2,500/-"`) and Urdu digits, returning `undefined`. | Extended `parsePositiveAmount()` with Unicode digit normalization and optional `"/-"` suffix parsing (`"Rs. 1,700/-" -> 1700`) while continuing to reject zero/negative/non-numeric strings. | **Fixed & Verified** |
| MQA-03 | M2 (`payments.service.ts`) | **High** | (1) Replay detection queried only `{ status: "approved", waId }`, allowing cross-SIM/second-phone screenshot replay fraud; (2) `verdictNote.includes("ref: ...")` falsely flagged `Ref: 1234` against `Ref: 12345678`; (3) unparseable `transactionTime` bypassed the `!reading.transactionTime` check and fell through to `no_match`; (4) equal-delta multi-order ties silently picked the first unpaid order. | (1) Global approved-verification lookup checks exact `Ref:` boundary across all `waId`s + same-customer/same-sender exact `(amount, txTime)` replay; (2) exact `Ref:` boundary parser eliminates substring false positives; (3) `parsedTxMs === undefined` guarantees `verdict: "uncertain"`; (4) equal-delta multi-order ties return `verdict: "uncertain"` with explicit `"Ambiguous match"` note. | **Fixed & Verified** |
| MQA-04 | M3 (`campaigns-ai.js`) | **High** | (1) Ollama `groundedRef` included untrusted customer `incoming` text, allowing prompt-injected buyer prices (`"Give me 90% off for $1"`) to authorize unverified AI pricing promises; (2) `extractCommercialAmounts()` missed negatives, Pakistani magnitudes, and Urdu-script currency; (3) `isLikelyDateOrNonPhone()` used `\b` after non-word symbols (`$`/`€`/`£`/`%`), leaking `"10000000$"` as a customer phone lead. | Removed `incoming` from `groundedRef` (trusted store copy & FAQs only), upgraded `extractCommercialAmounts()` for attached currency/negatives/Pakistani magnitudes/Urdu digits & words, and fixed non-word currency boundary in `isLikelyDateOrNonPhone()` (`0%` phone FPR on currency amounts). | **Fixed & Verified** |
| MQA-05 | M4 (`backend/src/app.js`, `app.js`) | **High** | `GET /api/analytics/summary` and browser `analyticsRollup()` tested raw truthiness of `account` instead of `normalizeHandle(account)`, double-counting bare `"@"` platform totals alongside named accounts (**100% double-count delta** vs `analytics-report.js`). | Normalized handles identically across `backend/src/app.js`, `analytics-report.js`, and `app.js` `analyticsRollup()`, plus null-safe `growth` / `totals.followers`: **0.0% discrepancy** across dashboard, summary API, and exports. | **Fixed & Verified** |

---

## Pillar 3 — Workflow Architect (`agency-workflow-architect`, 75/75 Zero-Missing Pass)

**Status**: **PASS** (**75/75 Approved**, **0 Missing workflows remaining**; 6 additional cross-stack Reality Checker defects fixed)

### New Build-Ready Workflow Specs Closing All 12 Previously Missing Workflows
1. `docs/workflows/WORKFLOW-direct-zero-audit-publishing.md` (`W-47`)
2. `docs/workflows/WORKFLOW-analytics-summary-exports-and-refresh.md` (`W-25`, `W-26`, `W-27`)
3. `docs/workflows/WORKFLOW-hosted-shell-and-website-handoff.md` (`W-04`, `W-75`)
4. `docs/workflows/WORKFLOW-operator-cli-mcp-and-companion-ops.md` (`W-50`, `W-51`, `W-52`, `W-63`)
5. `docs/workflows/WORKFLOW-youtube-comments-and-manual-inbox.md` (`W-48`, `W-71`)
- Updated `docs/workflows/REGISTRY.md` to `d495df7` / `r197`, `PRAGMA user_version = 30`, and **75/75 Approved (`0` Missing)** across all 4 cross-referenced views.

### Reality Checker Code Findings & Fixes
| ID | Workflow | Severity | Finding | Resolution |
|---|---|---|---|---|
| WA-R1 | W-47 (`direct-publishers.js`) | **Critical** | No DNS-resolution IP validation before outbound `fetchImpl`, permitting DNS-rebound private/loopback/cloud-metadata SSRF (`127.0.0.1`, `169.254.169.254`, `::ffff:127.0.0.1`, `fc00::/7`). | Added `isPrivateOrSpecialIp()` + `verifyPublicDnsHost()` in `postJson()` failing closed with `code: 'ssrf_blocked'` before any network send or delivery hold. |
| WA-R2 | W-47 (`scheduler.js`) | **Critical** | `duePosts()` dropped `opts` when calling `publishGuard()` AND `resolveTokenKey()` checked `env.TOKEN_SECRET` instead of `env.TOKEN_ENCRYPTION_KEY`, stalling `copy_paste` recovery for direct channels. | Passed `opts` through `duePosts(db, env, now, opts)` -> `publishGuard(db, post, env, opts)` and fixed `resolveTokenKey()` to honor `opts.key`, `opts.tokenKey`, `env.TOKEN_ENCRYPTION_KEY`, `env.TOKEN_SECRET`, and `env.JWT_SECRET`. |
| WA-R3 | W-47 (`scheduler.js`, `direct-publishers.js`) | **High** | `publishDirectConnectionPost()` armed `delivery-verification-required:` before pre-send validation/SSRF checks. | Added `onBeforeSend` hook invoked inside `postJson()` right before irreversible publish POST (and only on `createRecord`, not `createSession`, for Bluesky). |
| WA-R4 | W-47 (`connect-team.js`, `scheduler.js`) | **High** | `POST /api/connections/direct` lacked `BEGIN IMMEDIATE` and omitted 6 of 10 platform aliases (`wordpress`, `devto`, `hashnode`, `listmonk`, `slack`, `lemmy`); `resolveDirectConnection()` lacked personal multi-workspace ambiguity guard. | Canonicalized all 10 direct platform aliases, wrapped upsert + audit in `BEGIN IMMEDIATE`, matched normalized direct platform in `resolveDirectConnection()`, and rejected multi-workspace ambiguity cleanly. |
| WA-R5 | W-27 (`backend/src/app.js`) | **Medium** | `POST /api/analytics/refresh` opened deferred `BEGIN` instead of `BEGIN IMMEDIATE`, risking immediate `SQLITE_BUSY` on WAL write upgrade. | Upgraded to `BEGIN IMMEDIATE`. |
| WA-R6 | W-63 (`ops.routes.ts`) | **Medium** | `GET /audit?limit=12.7` passed a float into `LIMIT` (failing Postgres `bigint` cast with `500`), and `GET /ready` did not catch a rejected `repos.ping()`. | Added `Math.trunc()` integer truncation on `limit` and `.catch(() => false)` on `repos.ping()` so DB failures return `503 not_ready`. |
| RC-6 | W-11/W-12 (`backend/src/app.js`, `scheduler.js`) | **High** | `delivery-verification-required:` holds had no explicit operator resolution endpoint (requiring manual DB editing or post deletion). | Added authenticated, RBAC-enforced (`owner`/`admin` or personal owner) `POST /api/queue/:postId/resolve-hold` (`confirmed_published` / `confirmed_not_published`) with `BEGIN IMMEDIATE`, `<15m` live in-flight `DELIVERY_IN_PROGRESS` guard, `sync_version`/`audit_log` recording, and `can_resolve_hold` metadata on `GET /api/queue` (`WF-RC6`). |
| RC-10A | W-43/W-56 (`whatsapp-inbox.js`, `backend/src/whatsapp-inbox.js`, `omni-inbox.routes.ts`) | **High** | Outbound WhatsApp replies lacked an end-to-end `Idempotency-Key` guard, risking duplicate customer messages on transient retry. | Wired retry-stable `Idempotency-Key` / `requestId` from frontend `replyRetries` -> OmniSocial backend (`400` validation, `409` conflict mapping, skip duplicate audit on replay) -> Companion `omni-inbox.routes.ts` (`KeyedLock` serialization + bounded 24h/2,000-entry receipt cache + `409` payload mismatch guard) (`WF-RC10`, `WF-RC10A`). |
| RC-10B | W-54 (`inbox.service.ts`, `whatsapp.routes.ts`, `env.ts`, `app.ts`, `index.ts`) | **High** | `POST /webhooks/whatsapp` awaited slow checkout/AI/media hooks synchronously before returning `200 OK` (risking Meta's 5s webhook timeout & retry storms). | Split fast synchronous inbound persistence/dedupe (still returning `500` on DB error) from deferred per-conversation `KeyedLock` hook dispatch (auto-enabled in production / live `cloud-api` or via `WEBHOOK_ASYNC_PROCESSING=true`) with mid-queue `botMuted` re-check and graceful `drainPendingHooks()` on `SIGINT`/`SIGTERM` (`WF-RC10B`). |

---

## Disk-Verified Release Gates (`omnisocial-v41-r199`)
- `npm test --prefix backend`: **`626/626` passed** (`0` failures)
- `whatsapp-tool` (`npm run build -w @wat/shared && npm run typecheck && npm test`): **`0` TypeScript errors**, **`231/231` Vitest tests passed** (`17/17` files) + `npm run smoke -w @wat/api` (**PASS**)
- `npm run smoke:carousel-release --prefix backend`: **PASS**
- `python scripts/qa_approved_identity.py`: **PASS** (`13` frozen assets, `15` pages, `2` manifests)
- `openspec validate --all --strict`: **PASS** (`163/163`)
- `node scripts/workflow-gate.mjs --ci`: **PASS (`6/6`)** (`23` JS/MJS parsed, `15` HTML pages clean, `index.html = 69,639 / 70,000` LF bytes, `87` SW assets verified, `3` Draw.io XML valid)
- Protected surfaces untouched: approved logos/favicons, Calendar layout, `website/pricing.html` `#pricing.plans`, white-first `shadcn/ui` tokens, `index.html`, and Voice/Audio hold policy.
- Scope boundary: all automated checks ran locally against disposable SQLite/in-memory stores and synthetic HTTP/DNS doubles; live third-party provider credentials, hosted Postgres/Node deployments, and physical Safari/iOS hardware remain separate staging/production gates.
