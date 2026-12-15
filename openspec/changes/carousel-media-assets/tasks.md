## 1. Contract and migration
- [x] Add a draft/review-only, workspace-scoped HTTPS reference manifest endpoint with ordered items, optimistic revisions, additive migration, and legacy scalar/snapshot preservation. Test no outbound fetch, re-open, stale writes, and team role boundaries. This does not verify referenced bytes or authorize publication.
- [ ] Add additive manifest storage and schema validation with account-bound capabilities. Preserve legacy scalar CRUD and backups; test idempotent migration and stale-client rejection.
- [ ] Add authorized hosted storage and atomic manifest revisions. Verify cross-workspace denial, quota/incomplete writes, missing signed links, and old snapshots without manifest support.

## 2. Local workflows
- [ ] Wire Compose add/reorder/remove, accessible list controls and destination preview. Persist browser bytes in IndexedDB; show storage mode, byte caps and partial-write recovery.
- [ ] From Overview at 390/1440 px: open Compose, select Carousel and an exact synthetic account, attach 3 files, reorder 3→1, preview, save, reload, reopen from Queue and Calendar; compare identifiers and ordered bytes. Exercise keyboard reorder, failed storage and 2nd-device hosted reopen.
- [ ] Verify backup/export → clean-browser import preserves bytes/order, while metadata-only import, old scalar backups and old CSV cannot create Ready carousels. Test removal/undo, repeated drafts and second-destination copy.

## 3. Handoff and release gates
- [x] Block legacy scalar carousels before automatic provider calls, including scheduled work and retry. Confirm rejected attempts leave saved caption, scalar media and status intact; this does not enable hosted carousel manifests or automated delivery.
- [ ] Verify unsupported destinations are explained before Ready, manual download exports all assets in order, and manual action never starts an adapter job.
- [ ] Add a default-deny adapter capability matrix, atomic ordered upload-to-submit contract, failed-middle-asset and unknown-submission fixtures, exact-account routing and stale/revoked-reference tests.
- [ ] Keep each real provider combination unverified until explicitly authorized staged testing returns provider evidence. Do not treat mock, manual or local QA as publication proof.
