## Why
A tab can save an old Analytics array and silently erase a record added in another tab. That same old view can be exported to a client.

## What Changes
Check the saved Analytics version before writing or exporting. Preserve unsaved form values. Refuse stale edits, deletes, undos, and reports; direct the operator to copy unsaved values and reload.

## Boundaries
No automatic merge, provider writes, theme or layout changes.
