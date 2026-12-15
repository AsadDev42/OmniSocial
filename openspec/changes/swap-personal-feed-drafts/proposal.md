## Why

PUB-05: An operator can inspect an Instagram feed but cannot change the order without editing two posts separately, risking a collision or half a reschedule. [Later's planner](https://help.later.com/en/articles/14683585) validates the job, not a claim of parity.

## What changes

Add one explicit time swap to Calendar → 3×3 preview → inspector after choosing a Personal Instagram account. Preview stays read-only until confirmation. Swap only two saved local drafts with different, unique upcoming times in the same time zone. Cancel, stale edits, unsupported rows and failed writes leave both unchanged. Offer guarded Undo.

## Impact

Only composer-media.js, one isolated browser check and this spec. No new API, role, database field, background task, delivery claim, Calendar layout, Queue sorting rule or provider. No drag-to-send. No second grid.
