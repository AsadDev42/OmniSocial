# Preserve the destination picked before writing

**Goal:** A first-time creator can pick the correct network and account, stop to gather their caption, and reopen the same selection. Repro: choose TikTok then its second fictional account from a new Personal composer; reload currently replaces both with Instagram.

**TDD order:** Add a browser red test with no provider access. Trace the actual select events, existing autosave and exact-account restore. Add only a validated optional Personal draft field set by explicit destination changes. Reuse conflict, edit stash, backup and discard handling. Run 320/390/1440 Chromium plus adjacent draft and Calendar tests.

**Keep intact:** Untouched presets, legitimate empty account, missing account labels, Team permissions/locks, Queue row creation (requires caption and explicit save), Calendar layout and return flow, approved logo and CSS. Cases: exact second account, removed account, independent edit, discard Cancel, confirmed discard and backup transfer. No hosted/provider claims.
