## Why

Personal backups already exclude device files and do not transfer the unsaved Composer's complete Carousel slide set. The restore confirmation warns for files on queued posts or in Library, but it omitted that warning when the only device files were on the Composer draft.

## What Changes

- Explain the exact available media in a backed-up Composer draft at download, before replacing any local content, and after restoring it.
- Keep the existing confirmation, preserved draft text/schedule, attachment recovery and no-dispatch behavior.
- Preserve the backup format, media copying rules, access/ownership rules, and existing backend behavior.

## Capabilities

### New Capabilities
- `composer-backup-media`: Give accurate media expectations for Personal backup and restore.

## Impact

Personal backup feedback in the existing Settings controls. No schema, API, hosting, storage format, branding or upload changes.
