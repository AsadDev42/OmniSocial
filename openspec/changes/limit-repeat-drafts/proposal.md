## Why
A draft can keep repeating after a campaign ends. The only controls today are switching repeats off on a source post or deleting already-created drafts.

## What changes
- Compose offers an optional, inclusive last date for generated repeat drafts when a repeat interval is selected.
- Browser publication recording, explicit repeat creation and the SQLite worker use the same rule. Drafts already made are not modified, and no posting time, status or provider action is added.
- Historical records keep their existing unlimited cadence. Capability-aware Personal sync rejects older clients before removing an existing end date.

## Capabilities
### New Capabilities
- repeat-expiry: End a repeat series on an exact local calendar date.

### Modified Capabilities
