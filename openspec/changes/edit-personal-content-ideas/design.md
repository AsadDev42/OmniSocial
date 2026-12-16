## Journey and design

A creator opens a saved card and edits it in a labelled native dialog. The other Add idea form, search and board stay in place. Existing neutral dialog, focus, touch and field tokens apply. The title receives focus; Cancel and Escape restore the card button. If a rename removes the search match, keep the query and focus search. The stage selector on the card remains the place to move an idea; the editor has no duplicate stage control.

## Persistence and recovery

Read and validate the same record shape as Personal backup. Recheck the selected row before saving; retain unrelated data read at save time. A changed/deleted row, duplicate idea, account or storage change, malformed data, or failed write does not silently replace saved data. Validation and failure keep the entered text available. The new note is used by future handoffs only, never written to existing posts. Browser localStorage does not promise a transaction across tabs; the checked snapshot is a conflict guard, not multi-user sync. Rollback is removing the edit control; no data migration is needed.
