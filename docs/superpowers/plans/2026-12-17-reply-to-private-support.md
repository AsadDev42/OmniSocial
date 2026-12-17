# Scoped private support replies

## User journey

The requester records a concern, opens the server-backed receipt, and sees staff availability honestly. Only an installation operator whose exact existing account ID is listed can reach the distinct staff inbox. An entitled operator chooses one request, reads its initial message, adds a private reply or closes the thread. A requester may reply while open or reopen a closed thread. Nobody gets mail, social messages, webhooks or an invented staffed promise.

## Contract and verification

- Add v40 only after the intake schema, retaining existing recorded status fields and ticket references.
- Declare installation staff separately from workspace roles. Check the authenticated account and ticket scope before each read/write.
- Store exact text-only events and a monotonic ticket revision. Scope retry keys to ticket and actor, and reject a different or stale action.
- Prove disabled-by-default behavior, exact allowlist and ordinary workspace admin exclusion, requester privacy, manual replies, close/reopen, retry, stale state and process restart.
- Leave tenant-wide product access, email, guest recovery, attachments, and automatic forwarding out.
