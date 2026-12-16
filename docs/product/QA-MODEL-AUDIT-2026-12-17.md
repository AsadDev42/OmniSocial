# Model QA Report — OmniSocial AI, Classification & Analytical Models

## Executive Summary

- **Models Audited**: 5 production/local decision & analytical pipelines across OmniSocial and its WhatsApp companion:
  - **M1**: WhatsApp AI Customer Assistant — RAG-lite Retrieval, Grounding & Hallucination Firewall (`whatsapp-tool/apps/api/src/ai/{grounding,assistant,providers}.ts`)
  - **M2**: WhatsApp Payment Screenshot OCR Verification & Matching Classifier (`whatsapp-tool/apps/api/src/ai/payments.service.ts`)
  - **M3**: Campaigns AI DM Safety Gate, Comment-to-DM Trigger Matcher, FAQ Intent Classifier, Lead Phone Extractor & Local Ollama Guard (`campaigns-ai.js`)
  - **M4**: Analytics Rollup, Growth, Engagement Rate & Prior-Period Comparison Engine (`backend/src/analytics-report.js`, `backend/src/app.js`, `app.js`)
  - **M5**: Competitor Playbook Gap Recommender & Tiered Channel Pricing / Best-Time Estimators (`competitors.js`, `backend/vendor/channel-price.js`, `app.js`)
- **Type**: Rule-based & Hybrid LLM Classification, Retrieval (RAG-lite), Financial Verification, and Deterministic Statistical Aggregation
- **QA Type**: Trigger-based Independent Full-Lifecycle Model QA Audit + Verified Remediation
- **Initial Opinion (Pre-Remediation)**: **Unsound** (High-severity hallucination firewall leaks, currency-mismatch & replay-screenshot financial acceptance, 80–100% false-positive rates in DM/competitor classifiers, and 25% sort-order rollup discrepancy)
- **Post-Remediation Opinion**: **Sound with Info Observation** (all 5 High and 4 Medium findings fixed and locked with regression tests; 1 Info upstream pricing quirk documented honestly without altering locked Buffer pricing tiers)

---

## Findings Summary

| # | Model | Finding | Severity | Domain | Before Evidence | After Remediation | Status |
|---|---|---|---|---|---|---|---|
| 1 | M1 | Hallucination firewall bypassed by suffix currencies (`5 PKR`, `5 USD`, `5$`), small percentages (`5% off`), magnitude shorthands (`2k`, `2.5k`), negative amounts (`-1500`), and order-ID embedded digits (`#8500ABCD` authorizing `PKR 8500`) | **High** | Calibration / Safety Firewall | Recall **30.0%**, Hallucination Leak Rate (FNR) **70.0%** (`7/10` leaked), F1 **46.2%** | Recall **100.0%**, FNR **0.0%** (`0/10` leaked), F1 **100.0%** (`grounding.ts`) | **Fixed** |
| 2 | M1 | Owner edits on `text_reply` and `photo_match` drafts never re-ran `validateGrounding` because re-evaluation only read `draft.transcript` (voice drafts only) | **High** | Monitoring & Governance | **100%** of edited text drafts kept stale `groundingFlags` (`["ungrounded_amount:9999"]` remained after correction) | Re-resolves inbound question via `inReplyToMessageId` + edited text and refreshes `groundingFlags` (`assistant.ts`) | **Fixed** |
| 3 | M1 | HTTP Vision & OCR JSON parsing crashed on trailing prose braces; OCR accepted negative/non-finite amounts (`-500`) and dropped numeric strings (`"1,700"`); Vision allowed `NaN` confidence (`"high"`) to corrupt sorting and win rank #1 | **High** | Data Quality & Model Construction | **0/4** provider robustness checks passed (`NaN` confidence beat `0.90`) | **4/4** passed: balanced-brace JSON parser, positive finite amount parsing, finite confidence clamping & product deduplication (`providers.ts`) | **Fixed** |
| 4 | M2 | Payment verification classifier ignored currency mismatches (`100 PKR` matched `100 USD` order), allowed replay of already-approved screenshots (`verdict: "match"`), chose suboptimal orders within tolerance (`diff=8` over `diff=1`), and misclassified non-positive OCR amounts as `no_match` instead of `uncertain` | **High** | Financial Classification & Calibration | **0/4** financial safety checks passed (278x currency risk; replay fraud accepted) | **4/4** passed: normalized currency compatibility check, closest-delta tie-breaking, approved-payment replay guard, non-positive -> `uncertain` (`payments.service.ts`) | **Fixed** |
| 5 | M3 | Campaigns AI DM FAQ matcher, Comment-to-DM trigger matcher, Lead phone extractor, Safety gate (`"no! thanks"`), and local Ollama output guard suffered severe false positives and safety gaps | **High** | Discrimination, Safety & Feature Engineering | Safety recall **90.0%**; FAQ precision **37.5%** (FPR **100%** on `"Facebook"`, `"basically"`, `"strategy"`); Trigger precision **55.6%** (FPR **80%**); Lead phone precision **44.4%** (FPR **83.3%** on ISO/dotted dates & budgets); **0** Ollama price guard | Safety F1 **100.0%**; FAQ F1 **100.0%** (FPR **0%**); Trigger F1 **100.0%** (FPR **0%**); Lead phone F1 **100.0%** (FPR **0%**); post-generation commercial claim guard active (`campaigns-ai.js`) | **Fixed** |
| 6 | M1 | RAG-lite retrieval missed Roman Urdu generic price queries (`qeemat`, `kitne ka hai`), plural forms (`dresses`), short size tokens (`XL`), explicit 4th-order lookups (`ORD-9944`), and suffered FAQ tag substring false positives (`barcode`->`cod`, `relationship`->`ship`) | **Medium** | Feature Engineering & Segmentation | Retrieval benchmark pass rate **37.5%** (`3/8`) | Pass rate **100.0%** (`8/8`): Roman Urdu query expansion, plural stemming, 2-char token retention, word-boundary tags, explicit order prioritization (`grounding.ts`) | **Fixed** |
| 7 | M4 | `reportMetrics(rows)` in backend analytics exports was not sort-invariant on same-date canonical account pairs (`studio` vs `@Studio`), producing a **25.0%** KPI rollup delta between `sort=new` and `sort=followers`; bare `"@"` / whitespace handles were not normalized before overlap checks; frontend `analyticsPriorPeriod` dropped legacy records lacking `.source` | **Medium** | Model Replication & Parity | Replication delta **25.0%** (exceeds 1% Model QA limit); legacy `source: undefined` failed `=== "manual"` | Replication delta **0.0%** via deterministic `id` tie-breaking + `normalizeHandle()` overlap filtering (`analytics-report.js`, `backend/src/app.js`); legacy `.source` normalized (`app.js`) | **Fixed** |
| 8 | M5 | Competitor Playbook `isPillarCovered()` used unguarded substring matching without stopwords, causing **100%** false coverage on generic captions (`"before"`, `"after"`, `"page"`, `"waterproof"`, `"publication"`); `sm-stats` same-date sort diverged from `app.js` Analytics | **Medium** | Feature Engineering & Parity | Pillar precision **33.3%**, FPR **100.0%** (`8/8` generic traps falsely marked covered) | Pillar precision **100.0%**, recall **100.0%**, F1 **100.0%**, FPR **0.0%**; same-date tie-break aligned (`b.idx - a.idx`) (`competitors.js`) | **Fixed** |
| 9 | M5 | Tiered `channelPrice('essentials', ...)` annual quote exceeds monthly × 12 starting at 99 channels (`$2,930/yr` vs `$2,928/yr`; `+$810/yr` at 200 channels) because tier 4 quotes `$20/yr` vs `$1/mo` | **Info** | Business Impact & Pricing Economics | Verified sweep `channels = 1..200` | Matches Buffer's documented published tier structure locked by `backend/test/buyer-readiness.test.js`; preserved intentionally without breaking contract | **Documented** |

---

## Detailed Analysis (10 Model QA Domains)

### 1. Documentation & Governance — Pass
- Verified model boundaries, human-in-the-loop gates (draft mode ON by default in `assistant.ts`, mandatory human payment approval gate in `payments.service.ts`, spend-cap local approval gate in `campaigns-ai.js`, voice/audio ON HOLD policy), and product handbook alignment (`AGENTS.md`, `docs/product/FEEDBACK.md`, `docs/product/PROGRESS.md`).
- Gap identified and remediated: No prior consolidated model inventory or quantitative AI/analytics QA ledger existed; this report and regression suites close that governance gap.

### 2. Data Reconstruction & Quality — Pass (after fixes)
- Audited raw input normalization across `grounding.ts`, `providers.ts`, `payments.service.ts`, `campaigns-ai.js`, `analytics-report.js`, `app.js`, and `competitors.js`.
- Remediated malformed JSON prose braces, string vs. numeric OCR amounts, non-positive OCR amounts, bare `"@"` handle edge cases, legacy undefined `.source` records, and same-day tie-breaking mismatches across browser and SQLite layers.

### 3. Target / Label Analysis — Pass (after fixes)
- Audited target class definitions:
  - M1: `flagged` (`groundingFlags.length > 0`) vs. `grounded` (`[]`)
  - M2: `match` / `no_match` / `uncertain`
  - M3: `blocked_optout` / `escalated` / `draft_ready` / `draft_fallback` and lead contact extraction (`email` / `phone`)
- Fixed mislabeled outcomes where invalid non-positive OCR amounts mapped to `no_match` instead of `uncertain`, where currency mismatches mapped to `match`, and where dates/budgets mapped to phone leads.

### 4. Segmentation & Cohort Assessment — Pass (after fixes)
- Evaluated language/cohort equity across English and Roman Urdu customer queries (`qeemat`, `kitne ka hai`), multi-order repeat customers (`>= 4` orders), multi-currency stores (`PKR` vs `USD`), and single- vs. multi-account analytics scopes.
- Eliminated the Roman Urdu retrieval gap so Pakistani WhatsApp buyers receive catalogue-grounded answers at the same recall rate as English queries.

### 5. Feature Analysis & Engineering — Pass (after fixes)
- Replaced brittle substring matching (`includes`) with word-boundary, plural-stemmed, and domain-stopword-aware tokenization across M1 (`grounding.ts`), M3 (`campaigns-ai.js`), and M5 (`competitors.js`).
- Eliminated alphanumeric identifier leakage (`#8500ABCD`) from the M1 allowed-numbers feature set.

### 6. Model Replication & Construction — Pass (after fixes)
- Replicated analytics rollups across `sort=new`, `sort=followers`, and `sort=reach` on identical multi-record SQLite populations (`studio` + `@Studio` on `2026-12-10`).
- Reduced replication delta from **25.0%** (`400` vs `500` followers) to **0.0%** (`400` vs `400`).
- Verified same-date tie-break parity between `app.js` Analytics and `competitors.js` Playbook.

### 7. Calibration & Financial Decision Testing — Pass (after fixes)
- Audited decision thresholds (`PHOTO_MATCH_THRESHOLD = 0.6`, `FUTURE_SKEW_MS = 5m`, `amountTolerance`, `paymentFreshnessMinutes`).
- Hardened M1 vision confidence normalization (`0..1` finite clamping, `%` string parsing, product deduplication) so invalid LLM outputs can never outrank valid calibrated scores.
- Hardened M2 tolerance matching to pick the strictly closest order delta (`min |order.total - amount|`), enforce currency parity, and downgrade duplicate/replay payment screenshots to `uncertain`.

### 8. Performance & Monitoring — Pass (after fixes)
- Verified zero-regression discrimination across all automated suites and added permanent regression tests:
  - `whatsapp-tool/apps/api/tests/ai.test.ts` (20 tests in `ai.test.ts`; **217/217** total companion Vitest tests passing, `0` TypeScript errors across `@wat/shared`, `@wat/api`, `@wat/web`).
  - `backend/test/model-qa.test.js` (3 dedicated Model QA test suites locked into `npm test --prefix backend`, passing **`585/585`** total backend Node tests with `0` failures).
- Note on ongoing monitoring: Live production LLM/OCR providers are not attached in local/CI runs; real-provider precision/recall and PSI drift should be tracked once live HTTP AI endpoints are enabled in staging.

### 9. Interpretability & Fairness — Pass (after fixes)
- Every deterministic classifier and firewall rule now produces explicit, human-inspectable evidence strings:
  - M1: explicit `ungrounded_amount:<value>` flags updated after owner edits.
  - M2: explicit `Currency mismatch`, `Ref: <id>`, and `Possible duplicate payment screenshot: matches previously approved verification <id>` notes in `verdictNote`.
  - M3: explicit fallback explanation when Ollama generates an unverified price/discount claim.
- Fairness verified across English and Roman Urdu cohorts (`100%` retrieval pass rate on both).

### 10. Business Impact & Communication — Pass
- **Quantified Risk Reduction**:
  - Eliminated 70% hallucination leak rate on shorthand/suffix/discount/negative/order-ID price attacks in automated WhatsApp replies.
  - Closed 278x cross-currency false-match exposure (`100 PKR` vs `100 USD`) and repeat-order screenshot replay exposure in payment verification.
  - Eliminated 80–100% false-positive rate in AI DM FAQ/trigger matching, lead phone capture, and competitor content gap detection.
  - Eliminated 25% sort-order KPI divergence in exported analytics reports.
- **Protected Surfaces Unchanged**: Design system tokens (`design-tokens.css`, `shadcn.css`), approved OmniSocial logo & favicons (`qa_approved_identity.py`: 13 frozen assets across 15 pages and 2 manifests), Calendar layout, public marketing website (`website/*`), SQLite schema, and voice/audio pause policy.

---

## Appendices

- **A. Permanent Regression Suites**:
  - `whatsapp-tool/apps/api/tests/ai.test.ts` (`Model QA regressions` describe block)
  - `backend/test/model-qa.test.js` (M3, M4, M5 end-to-end and unit regressions)
- **B. Runtime Environment**:
  - Node.js `v26.13.1`, Python `3.15.1`, Vitest `2.1.9`, TypeScript strict `--noEmit` across `@wat/shared`, `@wat/api`, `@wat/web`.
- **C. Verification Boundaries**:
  - All checks executed against deterministic fixtures, in-memory/SQLite databases, and VM/Node test harnesses. No live third-party LLM, Meta Cloud API, or hosted production database credentials were used.

---
**QA Analyst**: Antigravity Model QA Specialist (`agency-model-qa-specialist`)  
**QA Date**: 2026-12-17  
**Next Scheduled Review**: Upon connecting live HTTP AI/OCR providers in staging
