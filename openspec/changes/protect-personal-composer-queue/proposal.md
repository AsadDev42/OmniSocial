## Why
Two tabs editing different Personal cross-post destinations can both report successful saves, while the second tab writes its old copy of the entire queue and silently undoes the first edit.

## What Changes
- Recheck the stored Personal queue after any pending dialogs, before applying a local Compose save.
- Refuse stale or unverifiable saves with recovery instructions in the existing Composer alert. Retain typed captions, variants, media, and the active edit in the open form.
- Cover reload, edit retry and actual CSV/JSON downloads. Preserve existing CSV-specific checks.

## Impact
Local Compose and Queue only. No API, permissions, storage keys, provider, Team workflow, layout, or branding changes.
