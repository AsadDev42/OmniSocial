## Why

After an authorized reviewer replaces Team carousel media, the exact save already invalidates prior guest links and Team review versions. Their own Queue still held the old version and rejected the very next review note even though the reviewer had just saved and checked the replacement.

## What Changes

- Return an authorized review receipt for the prior and committed manifest revisions from the same transaction, and update only the initiating Queue card if its exact prior review version still matches.
- Do not automatically reload into unseen content, retry a rejected decision, transfer guest feedback, approve carousels for publishing, or change the approved design.
