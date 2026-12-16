## 1. Calendar to Queue

- [x] 1.1 Trace PUB-05, Calendar, protected branding, local storage, pair swaps. Use Superpowers writing plans and UI/UX Pro Max keyboard/non-drag, focus and native controls guidance.
- [ ] 1.2 Extend scripts/qa_personal_feed_swap.py with insertion in both directions, rollback and reload. Verify failure on the prior pair-only UI.
- [x] 1.3 Adapt the inspector and its existing guarded single write in composer-media.js. Keep the Calendar shell and manual Queue order.
- [ ] 1.4 Run syntax, strict spec, swap and Calendar preview regressions and record evidence and limits.

## 2. Evidence

Syntax and strict OpenSpec passed locally. A deterministic Node fixture exercised the actual draft-range and save handlers with synthetic records, a stand-in clock, DOM and storage. It checked both directions, two-time swap selection, exclusions, cancel, write refusal, confirmed rotation, Undo and stale Undo refusal. This is not browser or service verification. The expanded Playwright check is included; initial Chromium attempts stalled before a result on both baseline and candidate. Keep browser acceptance pending until a complete run. No live feed, Team scheduler, API or publishing claim.
