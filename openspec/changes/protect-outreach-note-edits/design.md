## Decision
Before each successive prompt and the final write, compare the initial exact saved list, in-memory view, browser owner/session and do-not-contact state. Do not merge on ambiguous conflicts. Save by constructing a new array with only the reviewed row's four note fields replaced; update the in-memory state only after local storage accepts it. For the same browser session, use the standard dialog to display unsaved text read-only, with no extra persistent draft or clipboard activity. An owner change clears that text instead.

## Non-goals
No provider delivery, no opening stops, no changes to daily due dates, action navigation, backend roles or workspace operations.
