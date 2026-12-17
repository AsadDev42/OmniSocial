## Why

Compose asks users to choose a platform and account before writing. On r292, choosing a non-default TikTok account and reloading before entering a caption reopened Instagram instead. An untouched preset and an intentional choice both looked empty to the Personal autosave.

## What changes

Treat an explicitly changed Personal Compose destination as a recoverable working draft, even before its caption. Use existing autosave, restore, discard and conflict UI. Keep the exact saved handle when it later becomes unavailable; never replace it with a similar account. Save destination-only intent through existing Personal backup.

## Impact

Personal Compose UI and its existing browser and JSON backup draft records only. No Queue post is written by changing, recovering, or discarding a destination. Team gates, auth, API, database, provider actions, CSS, Calendar, and branding are unchanged.
