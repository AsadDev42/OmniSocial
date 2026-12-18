## Why
Editing or confirming a deletion from a previously loaded Sites tab can overwrite a newer collection saved in another tab.

## What Changes
Compare the editor's loaded state before persisting any project mutation. Keep typed edits visible on a rejected write and explain recovery. Confirm delete only for the original selected project and version. Make campaign destination listing read-only with respect to the editor.

## Capabilities
### New Capabilities
- `stale-site-edits`: Preserve newer local Sites changes.

## Impact
Browser-local Sites storage and status feedback. No API, public publishing, styling or data format change.
