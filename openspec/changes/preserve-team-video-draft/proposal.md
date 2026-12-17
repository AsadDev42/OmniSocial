## Why

A workspace video can upload successfully and preview in Media Studio, yet its draft stops working later. The existing Studio → Compose handoff saves a delivery URL in `posts.media`; the disk driver signs that URL for 15 minutes. Real local-browser playback/byte read-back and URL expiry are separate checks. The video remains in the private library; the draft no longer knows how to fetch it.

## What Changes

- Allow one already uploaded, private Team Studio video on a matching Team Reel draft; save its stable asset reference atomically with the draft, not an expiring link.
- Recheck exact Team access when a signed-in member opens the draft to review it. Display a clear missing/reselect state when the object is unavailable. Do not fall back to a bearer link.
- Treat the attached video as private Team planning only. It does not enable Ready, public links, repeat drafts, outbound transfers or publishing. Detach explicitly before changing that scope.
- Preserve public media URLs, existing Personal attachment flows, hosted Carousel originals, approved brand/Calendar and media upload/storage configuration.

## Capabilities

### New Capabilities
- `team-video-draft`: Reopen a private Team draft with the same Studio video after preview URL expiry.

## Impact

The planned implementation touches Studio handoff, Compose/Queue display, Team post persistence, authenticated asset lookup and readiness/share guards. Current work is the acceptance spec and synthetic fixture only. No API, product files, hosting, storage credentials, provider setup or data changes are included here.
