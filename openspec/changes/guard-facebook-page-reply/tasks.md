## 1. Staging backend
- [x] Validate exact workspace, Page, actor, thread, text and request identifier.
- [x] Persist one atomic attempt before dispatch; never schedule or retry ambiguous handoffs.
- [x] Exercise default-off, eligible, unauthorized, concurrent, ambiguous and revoked cases on local HTTP.

## 2. Connected reader
- [x] Show one reply action only when the exact Facebook thread response advertises support.
- [x] Verify explicit acceptance and retained unconfirmed text in the signed-in browser with the local API; confirm other modes remain read-only.
