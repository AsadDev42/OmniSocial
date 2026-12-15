## Why
Browser backup confirmation did not track changes to module records from a second tab, and a partial restore could rewrite unlisted core categories from stale state.

## What Changes
Name the included module categories, stop if stored data changes before confirmation, and persist only included core categories and their assignment dependency.

## Capabilities
- New: `backup-confirmation`

## Impact
Settings backup preview and local restore only. No remote writes, storage schema migration, credential access or Calendar change.
