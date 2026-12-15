## 1. Citation journey

- [x] 1.1 Exercise the missing manual observation control through Competitors.
- [x] 1.2 Add paired validation, safe rendering and recoverable persistence in the existing add and edit forms.
- [x] 1.3 Verify Playbook, comparison, CSV, backup, legacy rows and scope/handoff regressions.

## 2. Local verification against 0a61e68

- Before implementation, the new browser test failed to locate Public source URL after opening More → Competitors. The profile field was not the cited post.
- After implementation, `python3 scripts/qa_competitor_evidence.py` passed 3 Chromium widths (320, 390, 1440). Checks: actual sidebar or More navigation, link/date validation and focus, blocked storage on add and edit, successful retry, reload, exact prior observation date after metrics changed, CSV plus exported and restored JSON, old records, unsafe/missing citations, starter exclusion and the 200-record boundary (1440 only). No off-origin requests. Visual review grouped link and date on one row on desktop and stacked labels at 320.
- Neighbors: `python3 scripts/qa_competitor_account_scope.py` passed 2 widths and `python3 scripts/qa_competitor_handoff.py` passed 8 scenario/width combinations. Set CHROMIUM_PATH if using a local Chromium executable. `node --test backend/test/platform-modules.test.js` passed 6/6. Strict OpenSpec change validation and JS syntax passed.
- Limits: one optional manual citation per competitor, not a time series. Browser-only; not a shared Team database record or automatic verification. No provider requests, real-account data, live deployment or cross-browser certification.
