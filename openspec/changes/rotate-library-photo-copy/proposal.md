## Why

MEDIA-01: saved photos can be reused but a sideways image cannot be corrected inside Library. Replacing the only copy would destroy the original and affect posts that reference it.

## What Changes

Offer Rotate photo on a locally saved static PNG or JPEG. Read the original, preview quarter-turns with ordinary buttons, and explicitly save a separate PNG copy at the original pixel resolution. The new card uses the same Download and Use in Compose actions as other saved images. Retain the source asset, metadata and any posts that use it.

## Impact

One existing Library action, native browser decoder and canvas, no extra route or dependency. Reuse existing IndexedDB/OPFS and Library metadata. No upload, backend, provider, logo, destructive migration, crop or bulk transform. Decline missing originals, animated files, unsupported formats, oversized images and storage failures before claiming a save.
