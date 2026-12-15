## Context
Today `posts.media` and the delivery fingerprint are scalar, and BulkPublish uploads a single URL. Older browsers and backups must not strip a future manifest. Ready is preparation, not confirmation of delivery.
## Decisions
1. Add an ordered, versioned `media_assets` contract alongside the legacy `media` field. A manifest item has a stable opaque ID, kind, display filename, and an authorized storage reference. Order comes from array position. Use revision checks for atomic reorder/replace and document byte/count budgets. Never represent a full manifest with its first item.
2. Store browser file bytes in IndexedDB, not localStorage or expiring blob URLs. Publish the post reference only after its manifest and bytes are recoverable; compensate failed saves and retain previous references. Use a versioned portable archive with metadata and file bytes for local backups. If an export cannot include media, let the user choose an explicitly metadata-only export; never import such a carousel as Ready.
3. Hosted media references resolve through workspace-scoped storage. Keep authorization on the server for upload/read/remove/promotion. Add nullable ordered-manifest storage to the API/database; leave the existing column readable, add no destructive migration, and attach server-side MIME/size validation. Short-lived signed links are generated when needed, not persisted as canonical references. Existing single-asset carousel drafts retain the item but need more media; legacy Ready carousel rows require review before any provider submission.
4. Keep legacy ordinary posts, CSV and scalar API behavior. Neither an old app nor a full-snapshot sync may erase newer manifests: negotiate support/revision before writes or reject a conflicting downgrade. A metadata-only CSV must label unavailable bytes and not claim that an imported carousel is complete. Recover from interrupted upload and reject inaccessible references without damaging the last saved manifest.
5. Capability is per exact account and route: manual, adapter-supported, or unsupported. The inspector previews each selected destination using its limits and capabilities. Manual handoff exposes every asset in order and never creates an automatic job. Automated delivery remains off for each unverified adapter/format combination. For supported adapters, preflight each item and use all items in correct order as one provider submission; if upload of any item fails, stop before submit. A missing response after submit remains unconfirmed and must not auto-retry.
## Risks / Trade-offs
Do not infer a MIME type or a provider limit from a filename. Upload overhead, stale links, and old clients can lead to silent loss; versioned references, bounded transfer and fail-closed compatibility address these independently. A deliberate whole-manifest write remains distinct from deletion or reordering of one member.


## Implemented persistence slice
`GET /api/posts/:id/carousel-references` and `PUT` use `{version: 1, revision, items}`.
Each item is `{id, name, kind, url}`; a save sends the entire ordered array with
the last loaded revision. A mismatch returns 409 without replacing the manifest.
Two to ten references are required, or an explicit empty array clears the manifest.
The API accepts stable credential-free HTTPS URLs with no query or fragment;
it never fetches them, verifies their bytes or MIME, or grants access at the origin.
This is team draft/review storage only. Legacy scalar post responses and the
Personal sync snapshot do not include these records. An older client cannot
move, replace destination or scalar media, delete, or promote a post while
nonempty references are attached. Clear the manifest explicitly first.
Publication is blocked; lifecycle management for private hosted assets, client UI,
backup/export of this data, and ordered provider delivery remain separate gates.

### Bounded hosted original slice (draft only)

The existing version 1 Team manifest accepts either a stable HTTPS slide or an
image slide with `original: {content_type, data_base64}`. It accepts PNG and
JPEG only, up to 512 KiB each and 2 MiB total decoded per draft; originals have
a 32 MiB logical workspace cap. The payload limit is 3 MB. New originals must fully decode as the claimed PNG/JPEG within 12 megapixels and 8,192 pixels per side. The server checks at most two upload requests at once, decodes slides sequentially outside any database write transaction, then rechecks authorization and revision before storage. Busy requests return 503 with Retry-After. Existing originals are not rewritten or retroactively scanned. This is not malware scanning. Upload and manifest
revision are one SQLite transaction. The response carries `original:
{content_type, size_bytes}` without bytes or a public URL. Clients can echo
this metadata to retain the saved bytes with the same existing slide ID in the
same post; use base64 to add or replace those bytes.

Authenticated workspace members can GET exact bytes at
`/api/posts/:id/carousel-references/:itemId/original` as a private, no-store
attachment. Browser previews use an authenticated fetch then a local object
URL; the endpoint does not mint a share token. Replacing or clearing removes
unreferenced bytes in the same transaction. Scalar endpoints, Personal Sync,
public share, and automated publishing do not receive originals. This release
slice does not add a portable Team backup, malware scanner, object storage,
video uploads, or provider publishing; test with synthetic data only.
