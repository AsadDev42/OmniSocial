## Design
Reuse the review panel, field-error styling, and existing Save action. Render a persistent alert beside the action without marking the caption invalid. An interrupted multi-record write needs storage restoration and a safe reload after copying edits, rather than a blind retry. Keep the existing stale-write check. Clear the alert when the Composer save or edit lifecycle resets.
