## ADDED Requirements

### Requirement: Pluggable Media Storage Drivers and AWS SigV4 Support
The backend SHALL provide a pluggable `MediaStorageDriver` interface (`put`, `getStream`, `signUrl`, `verifySignedUrl`, `delete`, `stat`) defaulting to `$0` `local_disk` storage with 15-minute HMAC-SHA256 signed URLs and supporting a pure-Node AWS Signature Version 4 `s3_r2` driver for Cloudflare R2 and S3-compatible buckets with zero third-party SDK dependencies.

#### Scenario: Local disk issues and verifies 15-minute HMAC signed URLs
- **WHEN** a workspace member uploads a valid media asset using the `local_disk` driver
- **THEN** the blob is stored under the configured `mediaDir`, a 15-minute HMAC-SHA256 signed URL (`/api/media/:id/blob?exp=...&sig=...`) grants access before expiry, and expired or tampered URLs fail closed with HTTP `403`.

#### Scenario: Cloudflare R2 driver signs requests with pure-Node AWS SigV4
- **WHEN** the `s3_r2` driver executes `put`, `getStream`, `delete`, or `signUrl` against an R2/S3 endpoint
- **THEN** it computes a valid `AWS4-HMAC-SHA256` signature and presigned query parameters using `node:crypto` without leaking `secretAccessKey` in errors or public config.

### Requirement: Magic-Byte Validation and Media Size Limits
The backend SHALL inspect magic-byte headers on every uploaded file (`PNG`, `JPEG`, `WebP`, `GIF`, `MP4`, `MOV`, `WebM`), reject spoofed extensions or mismatched MIME types before persistence, compute SHA-256 checksums and dimensions, and enforce a `10 MB` limit for images and a `1 GB` limit for videos.

#### Scenario: Spoofed extension payload is rejected before storage
- **WHEN** a client uploads a file named `fake.png` containing `<html><script>alert(1)</script></html>`
- **THEN** the server rejects the upload with HTTP `415` (`INVALID_MAGIC_BYTES`) and writes zero rows or disk blobs.

#### Scenario: Oversized image upload fails with HTTP 413
- **WHEN** a client uploads a valid PNG or JPEG exceeding the configured image byte limit
- **THEN** the server rejects the request with HTTP `413` (`FILE_TOO_LARGE`) and reports `limit_bytes`.

### Requirement: Safe Media Normalization and HTTP Range Streaming
The backend SHALL normalize images via `sharp` (auto-orienting and stripping EXIF metadata when available), probe or extract video thumbnails via `ffmpeg`/`ffprobe` using strict argument arrays (`shell: false`) with graceful fallback metadata when `ffmpeg` is absent, and stream blobs with RFC 9110 HTTP `Range` (`206 Partial Content` and `416 Range Not Satisfiable`) support.

#### Scenario: Video blob supports HTTP Range partial content streaming
- **WHEN** a client requests `GET /api/media/:id/blob` with a valid signed URL and `Range: bytes=0-63`
- **THEN** the server responds with HTTP `206`, `Accept-Ranges: bytes`, accurate `Content-Range`, and the exact requested 64-byte slice, while out-of-bounds ranges return HTTP `416`.

#### Scenario: Missing ffmpeg binary falls back gracefully without crashing
- **WHEN** a video is uploaded or probed on a host without `ffmpeg`/`ffprobe` installed
- **THEN** upload succeeds with fallback video metadata and thumbnail extraction returns a structured `503` (`FFMPEG_UNAVAILABLE`) guidance response.

### Requirement: SSRF-Guarded BYOK Stock Media Proxy and Media CRUD API
The backend SHALL expose workspace-scoped CRUD routes (`GET/POST/PATCH/DELETE /api/media`, `POST /api/media/:id/thumbnail`, `GET /api/media/storage-config`) and an SSRF-guarded BYOK stock media proxy (`GET /api/media/stock`) pinned to official `Unsplash`, `Pexels`, and `Giphy` HTTPS hosts that blocks private/loopback targets and returns clean setup instructions when keys are unconfigured.

#### Scenario: Stock media proxy blocks SSRF target overrides and private DNS
- **WHEN** a request attempts to redirect stock media search to a loopback, RFC1918, link-local, or non-allowlisted host
- **THEN** the server rejects the request with HTTP `400` (`SSRF_BLOCKED`) and performs zero outbound network requests.

#### Scenario: Unconfigured BYOK stock provider returns graceful setup metadata
- **WHEN** an authenticated user searches `GET /api/media/stock?provider=unsplash&q=coffee` without `UNSPLASH_ACCESS_KEY` configured
- **THEN** the server responds with HTTP `200`, `configured: false`, an empty `items` array, and non-secret environment setup guidance.
