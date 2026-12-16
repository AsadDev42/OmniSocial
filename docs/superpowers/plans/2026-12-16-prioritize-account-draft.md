# Prioritize an account draft

**Goal:** From Queue, a creator can move an urgent draft ahead of the other drafts for the selected account in one action, without rescheduling or publishing.

**Architecture:** The existing account filter, post menu, manual sort, and browser post order form one path. Only the order of local Personal drafts changes. Existing history, backup, Calendar, approval, server queue, and publishing state are untouched.

**Tech stack:** Existing HTML/CSS, browser JavaScript, localStorage, OpenSpec and Chromium through Playwright. No new dependency or migration.

**Spec:** [Prioritize an account draft](../../../openspec/changes/prioritize-account-draft/specs/account-draft-priority/spec.md).

## Steps

- [ ] Open Queue, select an exact account, then show its third draft's actions. Confirm the existing stepwise move controls have no direct way to put this draft ahead of its peers.
- [ ] In `app.js`, show **Move draft to front** inside the existing post menu. Scope it to the selected account and writable Personal drafts. Reuse the saved order, validate it before writing, and show Manual order after success.
- [ ] Add reversible Undo in the existing toast. Reject stale ownership, stale rows and failed storage writes. Keep the target reachable by keyboard after repaint.
- [ ] In `scripts/qa_queue_priority.py`, verify title and post fields, saved order, Undo, equal legacy ranks, stale and failed writes, exact handle/network/workspace isolation at phone and desktop widths. Use only synthetic records, and assert no app API writes or external requests.
