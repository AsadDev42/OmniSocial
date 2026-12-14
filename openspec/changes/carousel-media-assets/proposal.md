## Why
Compose offers Carousel but stores one scalar attachment. The user cannot prepare, reopen, transfer, or safely publish a multi-item post.
## What Changes
Introduce an ordered, versioned media manifest for new carousels without changing the existing scalar contract for ordinary posts. Separate browser-local files, hosted assets, and provider delivery capabilities. Show precise per-destination limitations before Ready.
## Capabilities
### New Capabilities
- `carousel-media-assets`: Attach, reorder, preview, persist and safely hand off multiple assets.
## Impact
Compose, Queue, Calendar, role-gated approval, API validation, workspace sync, import/export, database migration, upload authorization, scheduler, and delivery adapter contracts. This change record is design only; no functionality is shipped by it.
