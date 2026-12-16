## Context

A creator wants the first draft later in a series, or the last draft earlier, without shifting the dates reserved for another brand. Keep the existing account and tile inspector and native controls; do not require drag gestures.

## Decisions

One destination, one review button. For three or more affected drafts a labelled mode selector offers either a two-time swap or an insert. Use the existing safe confirmation dialog to list exact slots in one time zone. Skip edits in progress, Team, synced, other brands, past, duplicate or ambiguous times, Stories and unsaved rows. Approved posts stay fixed. Existing history records survive.

## Risks and rollback

Use the current Personal account and post snapshots. Recompute eligibility around confirmation, persist all date/time/history updates once before changing memory and require unchanged state for Undo. Browser storage has no multi-process transaction guarantee. No migration or destructive rollback: removing this control leaves valid dated drafts readable. Neither scheduled delivery nor live Instagram is involved.
