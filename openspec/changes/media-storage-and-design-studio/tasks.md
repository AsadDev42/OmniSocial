## 1. Pluggable Storage & Magic-Byte Security (ADR-003)
- [x] Author `openspec/changes/media-storage-and-design-studio` proposal, tasks, and `media-studio` spec passing strict validation.
- [x] Implement `backend/src/media-storage.js` with magic-byte sniffing (`PNG`, `JPEG`, `WebP`, `GIF`, `MP4`, `MOV`, `WebM`), spoofed extension rejection, 10 MB image / 1 GB video limits, `LocalDiskMediaDriver` (15m HMAC-SHA256 signed URLs), and pure-Node AWS SigV4 `S3R2MediaDriver`.

## 2. Media Processing, Range Streaming & Stock Proxy
- [x] Implement `backend/src/media-processor.js` with `sharp` image EXIF stripping/normalization, safe `spawn(..., { shell: false })` `ffmpeg`/`ffprobe` video probing and thumbnail extraction with graceful fallback, RFC 9110 HTTP `Range` (`206`/`416`) streaming, and SSRF-guarded BYOK stock search (`Unsplash`, `Pexels`, `Giphy`).

## 3. Declarative Migration SQL & Media Express Router
- [x] Implement `backend/src/media-routes.js` exporting `MEDIA_MIGRATION_SQL` (`media_assets`), `ensureMediaSchema`, and `createMediaRouter(db, deps)` covering CRUD, signed/Range blob delivery, thumbnail upload/extraction, stock search, and storage-config diagnostics.

## 4. Verification & Integration Readiness
- [x] Author self-contained `backend/test/phase3-media-storage.test.js` testing magic-byte spoofing, size limits, 15m HMAC expiry/tamper, pure-Node AWS SigV4 calculation and mocked R2 put/get/delete, HTTP `Range` 206/416 streaming, stock SSRF blocking and BYOK search, ffmpeg fallback, and full CRUD.
- [ ] Integrator fold-in: append `MEDIA_MIGRATION_SQL` into `backend/src/db.js`, mount `createMediaRouter` in `backend/src/app.js`, and register `media-studio.js` in `channel-connect.js` and `sw.js`.
