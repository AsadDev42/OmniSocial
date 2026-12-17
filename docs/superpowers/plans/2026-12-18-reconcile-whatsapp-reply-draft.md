# Reconcile an accepted WhatsApp reply with its own saved draft

An operator can submit a saved reply, handle another workspace, and come back later. Once a reliable receipt exists, the already accepted reply should not still be offered as a draft. Switching away must not let that receipt alter their current conversation.

1. Delay the reply in an isolated browser fixture. Confirm what happens when the operator moves away, the response arrives, and the source thread is reopened.
2. Match the existing validated receipt to the original conversation and scoped session draft. Reconcile only the unchanged version that was actually submitted. Compare with a deliberately resaved draft and a different template.
3. Verify the other workspace's text, selected thread, action state and notices in the same browser. A dry run, failure, or mismatched receipt keeps the manual draft. No provider calls, no deliberate sending and no new delivery claim.
4. Keep existing route, history, reply behavior and practice storage. Run focused browser and adjacent Inbox tests, strict OpenSpec and release checks.
