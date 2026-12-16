## Why

A small original took 8.58 seconds to attach in a real Chromium session. While the browser saved it, Compose showed no progress and allowed Add to queue to save the earlier attachment or none at all.

## What Changes

Show an accessible Saving attachment status during device selection, drop or carousel intake. Keep the last attachment visible; continue autosaving the caption. Re-enable explicit post save only after the selected files have finished or the error clearly says nothing changed. Retain the original on a failed replacement and permit a retry.

## Impact

Only existing Composer controls, browser-local originals and draft references are involved. Same IndexedDB/OPFS keys and file formats; no migration. No change to library uploads, Team Carousel, publishing providers, navigation, design theme or identity.
