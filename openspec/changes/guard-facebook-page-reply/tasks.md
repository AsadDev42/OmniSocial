## 1. Staging backend
- [x] Validate exact workspace, Page, actor, thread, text and request identifier.
- [x] Persist one atomic attempt before dispatch; never schedule or retry ambiguous handoffs.
- [x] Exercise default-off, eligible, unauthorized, concurrent, ambiguous and revoked cases on local HTTP.
