## Why

PUB-05: Swapping two times cannot insert one draft in another position while keeping the intervening posts in sequence. Repeated manual swaps risk a half-applied change.

## What Changes

- In the same Calendar feed inspector, pick a different time. Keep the two-draft swap. For non-adjacent choices, allow moving the selected draft to the target and rotating the other eligible drafts one slot. Show every changed time before confirmation.
- Keep the approved Calendar grid, branding, Queue manual order, other accounts, Team, synced posts, active edits and non-draft times unchanged.

## Impact

Only local Instagram planning in composer-media.js. One write to sm-posts, no new fields, migration, backend/auth/API changes, provider, background work, scheduling service or external send.
