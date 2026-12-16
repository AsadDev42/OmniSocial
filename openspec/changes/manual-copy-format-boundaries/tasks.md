## 1. Implementation and verification

- [x] Verify the original Compose/Queue copy omissions and misleading Mastodon Ready error.
- [x] Preserve applicable fields in the current local clipboard flow, with accessible review and failure recovery.
- [x] Verify actual Chromium clipboard and draft/Queue readback at narrow and desktop widths and the focused real SQLite API boundaries.
- [x] Keep app HTML, theme, send capability, authorization and scheduling limits unchanged.

## Evidence

- Baseline Chromium reproduced the missing YouTube title in the Copy for selected platforms bundle. Baseline SQLite kept the draft but described 500 as Mastodon's limit.
- Real local Chromium at 320, 390 and 1440 pixels: destination checkboxes, actual clipboard equality, invalid title refusal, simulated clipboard denial with focused/selectable recovery, unchanged Mastodon Ready guard, complete Mastodon caption/reply copy, and exact titled Queue batch after reload. No provider or API request in these browser checks.
- Focused Node tests: 30 passed (the actual loopback SQLite/API planning-limit test, SQLite title persistence and manual-only scheduler test, and adapter contract fixtures). Provider fixtures are not live posting proof. Actual per-server capabilities and hosted publishing remain unverified.
