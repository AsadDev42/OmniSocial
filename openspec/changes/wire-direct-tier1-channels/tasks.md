## 1. OpenSpec & Declarative Registry
- [x] Author `openspec/changes/wire-direct-tier1-channels` proposal, tasks, and `channel-registry` spec.
- [x] Implement `backend/src/channels/registry.js` unifying all 26 Phase-0 channels (19 existing + 6 Tier-1 direct + Medium) with `directFields`, `platformMetaSchema`, and `validatePlatformMeta()`.

## 2. Additive Database Migration
- [x] Append guarded additive migration #31 in `backend/src/db.js` adding `platform_meta`, `creation_method`, `thread_items`, `alt_texts`, and `post_group_id` to `posts` without dropping or renaming any existing table.

## 3. Catalog, Direct Connections & Posts API
- [x] Expose `GET /api/channels/catalog` with CORS preflight support.
- [x] Complete `GET /api/connections/direct`, `POST /api/connections/direct`, `DELETE /api/connections/direct/:id`, and `POST /api/connections/direct/:id/test` for all 10 Tier-1 direct adapters with AES-256-GCM encryption, SSRF guards, RBAC, and secret redaction.
- [x] Expand `PLATFORMS` to all 26 channels in `backend/src/app.js` and `backend/src/connect-team.js`, and persist validated `platform_meta` and `creation_method` on posts while preserving backward compatibility.

## 4. MCP Server Integration
- [x] Wire `registry.js` (26 platforms) into `backend/mcp-server.js`, set `creation_method = 'mcp'` on `create_post`, support optional `platform_meta`, and expose read-only `get_platform_schema`.

## 5. Frontend Direct Connect & Timezones (Frontend Slice)
- [x] Mount `channel-connect.js` for 10 Tier-1 direct channels, dynamic `platform_meta` fields, full IANA timezones, and `creation_method` badges while staying under the `70,000` B `index.html` cap and strict zero-CDN CSP.

## 6. Verification
- [x] Add `backend/test/phase0-direct-channels.test.js` covering registry completeness, catalog route, direct connection CRUD + mocked test probes + SSRF + secret redaction across all 10 Tier-1 adapters, post `platform_meta`/`creation_method`, and MCP `get_platform_schema` + 26-platform support.
- [x] Run full `npm test` in `backend/` and verify all existing and Phase 0 tests pass.
