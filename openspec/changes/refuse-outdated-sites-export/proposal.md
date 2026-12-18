## Why
An older Sites tab can still download its obsolete draft or page order after another tab saves, as long as the selected IDs have not changed.

## What Changes
Check the already-saved collection before an HTML or ZIP download. If it changed but the selected IDs still exist, preserve the editor and ask the user to reload. Retain the existing exact recovery for a selected project/page that was removed.

## Capabilities
### New Capabilities
- `current-sites-export`: Do not export obsolete local drafts.

## Impact
Browser download guards only. No hosting, provider, external transmission, design or recovery-format change.
