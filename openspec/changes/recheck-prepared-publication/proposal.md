## Why

The worker prepares a provider draft before final dispatch. If the owner meanwhile saves a new caption, schedule, or Draft status, the old snapshot must not be sent. The post update after a provider response cannot undo a send.

## Change

Re-read the exact saved Ready post and its current eligible connection under the existing final dispatch transaction. Release a claim that became stale without marking failure, publishing, or changing the newer posts. Keep the existing hold after handoff, receipt parsing, provider behavior, and UI contracts unchanged.
