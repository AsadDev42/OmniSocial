## Why

The scheduled reply itself is bound to the original Nostr root, but every reply currently defaults to the root. A later due item can be sent after the earlier one fails or still needs verification. A worker restart after a network submission may also look like a safe retry.

## What Changes

- Require the exact accepted predecessor receipt for every non-first delayed reply.
- Wait without charging an attempt while the prior job is pending, leased or awaiting verification; show manual continuation if the preceding item has no recoverable receipt.
- Persist a verification marker before outbound delayed reply dispatch, so restart/reclaim does not retry an uncertain delivery.
- Keep unsupported destinations manual and do not open additional provider routes.

## Capabilities

### New Capabilities
- `delayed-thread-order`: Ordered verified replies within the existing Nostr delayed thread workflow.

## Impact

Scheduler and existing SQLite job store only. No new storage table, credentials, UI navigation, provider platform, automatic outreach or actual delivery test.
