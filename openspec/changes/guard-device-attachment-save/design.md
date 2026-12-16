## Flow

Choose device files → inline live status → validate/store the new originals without replacing prior media → store the existing Personal draft reference shape → show the result → save separately to Queue. The save action and direct handler share the guard. Text fields and their autosave stay usable. Failed writes retain previous attachments and typed work. The old asset is never deleted to make room for its replacement. Multiple files are prepared as one set so partial completion does not masquerade as a saved selection. The selected draft, workspace and media version are checked before committing.

## Boundaries

Use the current File API, OPFS and IndexedDB fallback. Storage may fail, and a long operation is not a promise that it will succeed. On the new draft path keep references in the existing draft store. Editing a queued post still updates the post only through its usual explicit save. Existing Team acceptance rules remain in force; no upload to any provider. This change does not add cross-tab storage transactions. Reverting the UI restores the old controls without migrating any data.
