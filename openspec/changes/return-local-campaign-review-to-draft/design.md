## Approach
Offer the reversible action only on a unique pending record. Change its stage using the same snapshot-checked save path. Restore the user's separate unfinished create form and move focus to the recalled draft's Edit button on success.

## Acceptance
Return, edit, resubmit and verify the same record after reload. Refused writes or competing local decisions must not be overwritten. Existing approved and paused rows do not offer this action.
