# Recheck the post before final dispatch

**Goal:** The owner can change or cancel a Ready draft before handoff without the old contents being sent.

**Boundary:** Intercept provider transport locally. Exercise real normal post edits and the worker's existing dispatch transaction. Change only pre-dispatch readiness/version binding, not status, permission APIs, provider contracts, or ambiguous receipt recovery.

1. [x] Test approved drafts changed to Draft, edited and rescheduled while preparing the provider draft. Check the independent confirmed/unconfirmed/retry cases.
2. [x] Read the exact current post before each provider step and again within the existing last reversible transaction. A moved post skips and releases the unsubmitted claim.
3. [x] Rerun API and BulkPublish scheduler neighbors. Record the local scope and no provider access.
