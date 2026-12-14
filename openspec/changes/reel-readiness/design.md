## Context
Compose and the backend share the same minimal media rule. Browser-only files are unavailable to the backend.
## Decisions
Accept recognized video MIME for local drafts/queue, and HTTP(S) direct-video-style paths (MP4, MOV, WebM, M4V) for Ready. Recognize extensions with queries; do not fetch preview URLs to sniff contents. This is preflight, not a guarantee of delivery or format compatibility. Do not change historical Posted records. Scheduler reports a failed item rather than delegating unpublishable legacy records.
## Risks / Trade-offs
Extensionless URLs cannot establish video format in this slice. The fix stops missing or obviously wrong media but cannot verify remote bytes; providers retain final authority.
