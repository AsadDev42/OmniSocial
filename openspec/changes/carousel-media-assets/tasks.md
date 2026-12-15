## 1. Contract and migration
- [x] Add a draft/review-only, workspace-scoped HTTPS reference manifest endpoint with ordered items, optimistic revisions, additive migration, and legacy scalar/snapshot preservation. Test no outbound fetch, re-open, stale writes, and team role boundaries. This does not verify referenced bytes or authorize publication.
- [ ] Add additive manifest storage and schema validation with account-bound capabilities. Preserve legacy scalar CRUD and backups; test idempotent migration and stale-client rejection.
- [ ] Add authorized hosted storage and atomic manifest revisions. Verify cross-workspace denial, quota/incomplete writes, missing signed links, and old snapshots without manifest support.

- [x] Extend the draft manifest to atomically save and reopen bounded private PNG/JPEG originals on SQLite. Verify exact bytes after restart with authenticated sessions, role denial, stale revision, removal, and no legacy/share projection. This is not a backup/export or provider release.

- [x] Decode new hosted PNG/JPEG originals within explicit pixel and dimension bounds before committing. Verify corrupt and oversized images are rejected without changing the manifest; valid PNG and JPEG bytes remain exact.

## 2. Local workflows
- [ ] Wire Compose add/reorder/remove, accessible list controls and destination preview. Persist browser bytes in IndexedDB; show storage mode, byte caps and partial-write recovery.
- [ ] From Overview at 390/1440 px: open Compose, select Carousel and an exact synthetic account, attach 3 files, reorder 3→1, preview, save, reload, reopen from Queue and Calendar; compare identifiers and ordered bytes. Exercise keyboard reorder, failed storage and 2nd-device hosted reopen.
- [ ] Verify backup/export → clean-browser import preserves bytes/order, while metadata-only import, old scalar backups and old CSV cannot create Ready carousels. Test removal/undo, repeated drafts and second-destination copy.

## 3. Handoff and release gates
- [x] Block legacy scalar carousels before automatic provider calls, including scheduled work and retry. Confirm rejected attempts leave saved caption, scalar media and status intact; this does not enable hosted carousel manifests or automated delivery.
- [ ] Verify unsupported destinations are explained before Ready, manual download exports all assets in order, and manual action never starts an adapter job.
- [ ] Add a default-deny adapter capability matrix, atomic ordered upload-to-submit contract, failed-middle-asset and unknown-submission fixtures, exact-account routing and stale/revoked-reference tests.
- [ ] Keep each real provider combination unverified until explicitly authorized staged testing returns provider evidence. Do not treat mock, manual or local QA as publication proof.

- [x] Verify Queue-based Team PNG/JPEG original upload, reorder, stale-session save refusal, reload, and exact-byte download as a Viewer in an independent browser. The optional hosted backend is not deployed by this change.
- [x] Preview one selected or saved private original in the existing Team Queue dialog. Reordering keeps the preview with its slide, and saved preview uses the authorized download route without automatically fetching external reference links.
- [x] New Team Carousel drafts go from Compose directly to that draft’s existing Queue media dialog. Offer no second uploader in Compose; explain the shared-versus-local media boundary before save. Verify the correct post after a conflicting Queue filter, reopen after reload, and preserve Personal multi-slide and ordinary Team-post review.
- [x] Team Carousel review supports slide inspection and feedback, not Ready or automatic publishing. Do not offer Approve for this format; keep Request changes available for authorized reviewers.
- [x] Disclose the private slide boundary in the Team Carousel share confirmation, generated-link dialog, and signed-out client review. Do not include the manifest, filenames, bytes, or slide URLs in the client payload. Client decisions remain feedback-only for these links.
- [x] Preserve an independent Personal Carousel while opening a queued post in Edit. After Cancel or Save, restore caption and slide order without overwriting the queued post's assets. At 390px and 1440px verify exact original bytes for the selected restored slide and check that another reload still shows both slides.
- [x] Explain in Settings that the Personal JSON backup excludes Team posts and original device files, and point to the existing Queue action for individual Team Carousel originals. Do not imply a portable full-resolution backup, or add a parallel downloader.
- [x] Export and restore a private, per-post Team Carousel backup with ordered original PNG/JPEG bytes and saved reference URLs. Confirm scope, validate checksums and caps, stage without writing, then use the existing authorized and revision-checked save. Verify exact restored bytes in an independent browser; do not claim SQLite-wide backup, sharing, or live delivery.
