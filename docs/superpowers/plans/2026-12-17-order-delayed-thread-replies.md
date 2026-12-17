# Delayed thread replies: ordered parent and restart-safe hold

**User journey:** Plan a thread; automatic delayed replies are limited to the existing Nostr route. Once the root is confirmed, each delay starts in the already configured schedule, but a due step cannot skip a failed or unclear previous reply. When a step can't be completed, show the preserved draft text and explain manual continuation without labeling any unseen reply successful.

**Constraints:** No new provider calls, tokens, provider capability, public claims, migration, UI or tenant boundary changes.

1. Run the synthetic root/three-reply test against old main and record wrong parent and out-of-order dispatch. Test legacy scheduled keys and missing receipt.
2. Connect the scheduler to the immediately preceding job by exact scope and canonical identity; defer waiting items without spending retries.
3. Persist a marker before submission and prove restart lease recovery holds uncertain jobs. Reuse the existing `verify_hold` state rather than pretending to verify delivery.
4. Re-check the real worker entry with synthetic transport, exact root+parent relay tags, valid first reply, ordinary scheduling, unsupported transport, retry and manual states. Record hosted provider verification separately.

[OpenSpec change](../../../openspec/changes/order-delayed-thread-replies/proposal.md).
