# Commit Contacts CSV imports safely

1. Use Contacts → Import CSV with a test batch containing a merge and a new record. Reproduce the false success on write denial and a corrupt local list being overwritten.
2. Capture and validate existing Contacts data before staging rows. Reject a pre-existing over-capacity list instead of truncating it. Check if the saved bytes changed, then write the resulting list once. Announce the failure next to the import controls and let the same file be chosen again.
3. Exercise quota/security/read errors, a change between read and commit, retry, scoped merge and reload on mobile and desktop. Check normal row skipping at capacity and transparent failure above capacity. Leave record formats, CSV export, Sync, provider routes, design system and logo unchanged.
