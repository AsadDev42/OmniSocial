## Why
A reload or another tab can start its ID counter at the same millisecond as an existing locally saved draft. A repeated ID makes two different rows indistinguishable.

## What Changes
- Skip existing valid local IDs when assigning a new numeric ID; protect valid records during import repair.
- Keep browser-only identity distinct from server IDs and the existing save-conflict check.

## Capabilities
### New Capabilities
- `personal-queue`: browser draft identity across reload and restore.

### Modified Capabilities

## Impact
Browser-local state and test fixtures only. No database migration or provider behavior. Not a cross-tab transaction lock.
