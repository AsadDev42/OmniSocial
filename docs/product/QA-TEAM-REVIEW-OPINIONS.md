# Team input before final approval

**Before:** an owner or admin could make one final Team decision, but peers could not record separate input on the exact saved draft.

**Now:** a compatible server advertises **Team input** in Queue. Another owner, admin, or editor can record one opinion per saved review revision; changing a selection replaces, not adds to, that member's opinion. The author can read totals, not add a vote on their own draft. A changed revision starts with no counted opinions. Only active permitted workspace membership is counted; no reviewer IDs are returned.

**What is not implemented:** Team input is advisory and leaves the post in Review. It never publishes or sets Ready, and it does not impose a required approval count, stages, client link changes or automatic notifications. The existing owner/admin final action is separate. Older backends do not expose the new Queue control, and publishing GitHub Pages does not upgrade the backend. A future mandatory quorum must enforce a shared rule in Queue, REST, client-link and applicable MCP decisions.

**Verification:** a new real API test covers same-draft votes by distinct members, repeat/replacement, duplicate membership records, author/viewer and wrong-workspace denial, stale revision, prior-member exclusion and existing final approval. A real loopback fresh-workspace browser test exercises editor submission, separate owner/admin input, reload, final admin approval and no publication queue entries. Inputs use fictional data. Hosted backend deployment and product-wide final QA are not claimed.
