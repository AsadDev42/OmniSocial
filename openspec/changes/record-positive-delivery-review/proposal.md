## Why

An owner can record that a held post did not publish, but the Queue provides no way to record a publication they independently verified. The current generic hold flag is insufficient for offering the positive action.

## What changes

- Advertise positive eligibility only on the exact attempt's read response, when its private handoff receipt matches the current Ready revision.
- Offer the decision in exact Queue delivery review, bound to the specific account and attempt. The operator explicitly confirms their independent check, not a send, retry or provider verification.
- Re-read the exact attempt on rejection or unknown write result. Preserve existing permission checks, negative handling, scheduler, Personal drafts and outward integrations.
