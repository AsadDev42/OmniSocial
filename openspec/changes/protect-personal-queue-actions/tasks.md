## 1. Verify and fix
- [x] Reproduced lost sibling captions through stale Queue confirmation and stale Undo on main before the fix, with an unintended repeat draft in the confirmation case.
- [x] Guarded individual and selected Personal Queue status, deletion, and Undo changes; no storage format, Calendar UI, Team API, or provider changes.
- [x] Chromium at 390 and 1440: 15 scenarios at each width, including stale status/Undo, deleted targets, denied storage reads, successful same-tab Undo, and reload/retry that preserves the new caption.
- [x] Adjacent Chromium checks: Queue identity/reload at 390/1440, Queue dates and Compose conflict/Calendar/CSV/JSON at 320/390/1440. No provider or API requests in the new two-tab test.
