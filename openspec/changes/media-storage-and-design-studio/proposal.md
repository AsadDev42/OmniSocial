## Why

OmniSocial previously stored media only in browser IndexedDB/OPFS (`composer-media.js`) or `512 KiB` SQLite carousel BLOBs, preventing server-backed searchable asset management, 10 MB image / 1 GB video hosting, signed HTTPS media pulls for social APIs, video thumbnail extraction, and an in-app `$0` Design Studio (`PZ-079`, `PZ-080`, `PZ-082`–`PZ-087`).

## What Changes

1. **Pluggable Media Storage Layer (`backend/src/media-storage.js`, ADR-003)**:
   - Implement a uniform `MediaStorageDriver` interface (`put`, `getStream`, `signUrl`, `verifySignedUrl`, `delete`, `stat`) with a `$0` `local_disk` default driver (15-minute HMAC-SHA256 signed URLs) and a zero-SDK pure-Node AWS SigV4 `s3_r2` driver for Cloudflare R2 and S3-compatible object stores.
   - Enforce magic-byte validation (`PNG`, `JPEG`, `WebP`, `GIF`, `MP4`, `MOV`, `WebM`), spoofed extension/MIME rejection, `10 MB` image and `1 GB` video size limits, and SHA-256 checksums.

2. **Media Processing Pipeline, HTTP Range Streaming & Stock Proxy (`backend/src/media-processor.js`)**:
   - Provide safe `sharp` image EXIF stripping/normalization, optional local `ffmpeg`/`ffprobe` spawning via strict argument arrays (`shell: false`) with graceful fallback metadata when `ffmpeg` is absent, video thumbnail frame extraction, RFC 9110 HTTP `Range` (`206`/`416`) streaming, and an SSRF-guarded BYOK stock media proxy (`Unsplash`, `Pexels`, `Giphy`).

3. **Declarative Schema & Express Router (`backend/src/media-routes.js`)**:
   - Export `MEDIA_MIGRATION_SQL` (`media_assets` table, indexes, `updated_at` trigger) and `createMediaRouter(db, deps)` exposing workspace-scoped `GET/POST/PATCH/DELETE /api/media`, signed/Range `GET/HEAD /api/media/:id/blob`, `POST /api/media/:id/thumbnail`, `POST /api/media/:id/sign`, `GET /api/media/stock`, and `GET /api/media/storage-config`.

4. **Pure-Canvas Zero-CDN Media Studio (`media-studio.js`)**:
   - Mount a strict-CSP searchable media library, Pure-Canvas `$0` Design Editor (`1:1`, `4:5`, `9:16`, `16:9`), interactive video thumbnail scrubber, and BYOK stock media / Canva upload bridge into `#s-library` with zero edits to `index.html`.

## What Remains Unchanged

- Existing SQLite carousel tables (`post_carousel_references`, `post_carousel_originals`), browser IndexedDB/OPFS offline fallback (`composer-media.js`), `index.html` (`< 70,000` LF bytes), strict zero-CDN CSP, white-first `shadcn/ui` + Geist design tokens, frozen `brand/*` assets, and Constitution Art. I.4 (Voice & Audio ON HOLD) remain untouched.
