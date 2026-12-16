# Independent manual Inbox implementation plan

**Goal:** Operators should find received DMs without opening the brand-sending workflow. Use the [owner blueprint](../../product/OWNER-FLOW-BLUEPRINT.md) and [OpenSpec contract](../../../openspec/changes/separate-manual-inbox/proposal.md).

**Architecture:** Keep the static shell and existing hash router. Use one Conversations inventory and unchanged sm-inbox storage. UI/UX Pro Max navigation guidance: predictable deep links, visible keyboard focus and touch-sized menu rows. No provider, database, approval, branding, Calendar or auth changes.

- [x] Reproduce the red first-visit check in scripts/qa_manual_inbox.py against the original route.
- [x] Move, do not clone, the manual form in index.html. Generate matching More and command entries in app.js. Keep separate live local counts. Preserve the two handoffs.
- [x] Adapt the same responsive card selectors in app.css and workspace.css. Reuse the pinned Lucide sprite and update the shell cache in sw.js.
- [x] Run scripts/qa_manual_inbox.py, scripts/qa_mobile_navigation.py, both Outreach checks and scripts/qa_approved_identity.py. Confirm history, locked state, filters, recorded status, drafts, reload and undo. Record manual-only evidence and remaining limits.

Follow-up: the pre-existing Outreach opt-out test and note-dialog pointer issue remain open, as documented in the product QA ledger.
