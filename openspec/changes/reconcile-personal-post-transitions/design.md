## Storage ownership
Match an existing Personal source by its exact local row ID and expected server ID. Compare normalized source fields to detect changes. For a server record entering Personal, match an already-cached server ID without overwriting a newer copy. Read current rows and assignments, apply only targeted changes, and recheck raw values immediately before each write. On failure, roll back a completed assignment write only if it still matches this operation. These are optimistic checks, not an atomic cross-tab lock.

## Workflow
Check the outgoing Personal source before a request. When a confirmed server response cannot be cached, preserve the form and newer storage. A retained retry updates the browser copy only, not the server again. A refresh conflict keeps the stored Personal copy intact. Team-only writes remain outside these keys.
