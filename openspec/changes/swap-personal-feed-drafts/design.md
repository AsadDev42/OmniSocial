## Design and scope

Keep the account/workspace selector and inspector. A labelled native choice, accessible button and existing confirm dialog show exactly which drafts and slots change. Escape cancels. Reuse existing form tokens, focus styles, storage error feedback and Undo. Skip edits in progress, pending, Team, synced, past or ambiguous times, Stories and unsaved rows. An unmatched draft explains the next step. No emoji, animation, new dependencies or theme changes.

## Persistence and rollback

Use the authoritative Personal sm-posts list. Re-check identity, stored snapshot, timestamps and permissions around confirmation. Persist both date/time/history updates in one store.set before changing in-memory data; retain unrelated rows, captions, manual order, media and roles. Undo only against an unchanged result. Local storage does not guarantee concurrent transactions across processes. No migration; previous versions can read the same dates. Rollback removes the control, not the operator's chosen schedule.
