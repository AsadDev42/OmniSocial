## Why
Temporary network failures should not look like expired client review links.
## What Changes
- Add a retry action for temporary read failures.
- Keep successful decision confirmation if a subsequent read fails.
## Capabilities
### New Capabilities
- `client-review`: Client review recovery states.
### Modified Capabilities
None.
## Impact
Review dialog only. No changes to links, roles, or publishing behavior.
