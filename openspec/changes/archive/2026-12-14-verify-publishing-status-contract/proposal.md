## Why
Status drift across the app, API, and database is easy to miss. A user can end up choosing a status that another layer rejects or interprets differently.

## What Changes
- Add an executable guard for the existing publishing status values in Compose, API input validation, and SQLite.
- Preserve the UI explanation that Ready is not evidence of publication.
- Do not change the runtime, database schema, outbound delivery, or existing permissions.

## Capabilities

### New Capabilities
- `publishing-status`: Executable contract for status alignment and the Ready wording boundary.

### Modified Capabilities
- None.

## Impact
Development tests and documentation only. No production dependency or migration.
