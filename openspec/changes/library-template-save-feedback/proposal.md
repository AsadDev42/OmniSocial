## Why
Library template use could claim success even when Compose could not save the caption.

## What Changes
Restore the previous caption on a failed draft write and explain how to retry. Identify changes to queued-post edits as not saved until the user saves the edit.

## Impact
Browser-only template use. No media, provider, backend or storage schema changes.
