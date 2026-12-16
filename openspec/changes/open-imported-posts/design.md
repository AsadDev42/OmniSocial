# Design

Hold IDs in memory for this review only. Reuse editPost and section history for permission checks, deleted posts, unsaved edits and Back. No storage or API changes.

Before opening a result and before saving its edits, compare the persisted Personal queue with the tab’s current view and check that the exact record is still a Personal draft. Unverifiable or changed storage refuses the action. A stale queue cannot start or confirm a new import. Review pages are in-memory; reload uses Queue.
