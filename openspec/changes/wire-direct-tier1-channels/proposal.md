## Why

OmniSocial already implements 10 zero-audit (`$0/mo`) direct publishing adapters in `backend/src/direct-publishers.js` (`Bluesky`, `Mastodon`, `Telegram Channel`, `Discord`, `WordPress`, `Dev.to`, `Hashnode`, `Listmonk`, `Slack`, and `Lemmy`) and dispatches them in `backend/src/scheduler.js`. However, the REST API allowlist (`PLATFORMS` in `backend/src/app.js` and `backend/src/connect-team.js`), MCP server (`backend/mcp-server.js`), and browser UI (`app.js`) still expose only 19 platforms and omit 6 of those 10 direct adapters (`WordPress`, `Dev.to`, `Hashnode`, `Listmonk`, `Slack`, `Lemmy`) plus the honest Tier-4 boundary (`Medium`). Users also lack a declarative channel catalog, a direct-connection management and test-probe surface, per-post `platform_meta` storage, `creation_method` attribution, and full IANA timezone support.

## What Changes

1. **Unified Declarative Channel Registry (`backend/src/channels/registry.js`)**:
   - Unify all 26 Phase-0 channels (preserving all 19 existing platform names identically, plus `WordPress`, `Dev.to`, `Hashnode`, `Listmonk`, `Slack`, `Lemmy`, and `Medium`).
   - Declare each channel's `id`, canonical `name`/`label`, honesty `tier` (`1|2|3|4`), `authMode` (`direct|oauth2|aggregator|manual`), `editorMode` (`plain|standard|markdown|html`), `maxChars`, `directSupported`, `directFields` (matching `direct-publishers.js` 1-to-1), and `platformMetaSchema` (JSON Schema).
   - Provide `getChannelSpec(id)`, `getCatalogPayload()`, and strict `validatePlatformMeta(platform, meta)` (plain JSON object `<= 16 KB`).

2. **Purely Additive SQLite Migration (`backend/src/db.js`)**:
   - Append a guarded additive migration bumping `PRAGMA user_version` (`30 -> 31`) that adds `platform_meta`, `creation_method`, `thread_items`, `alt_texts`, and `post_group_id` to `posts` via column-existence checks. All 25 existing tables remain untouched.

3. **Catalog, Direct Connection & Post Metadata APIs (`backend/src/connect-team.js`, `backend/src/app.js`)**:
   - Expose public read-only `GET /api/channels/catalog` returning `{ ok: true, version: 1, platforms }`.
   - Complete the workspace-scoped direct connection lifecycle (`GET /api/connections/direct`, `POST /api/connections/direct`, `DELETE /api/connections/direct/:id`, `POST /api/connections/direct/:id/test`) across all 10 Tier-1 direct adapters with `AES-256-GCM` encryption (`crypto-box.js`), SSRF URL/DNS validation, workspace RBAC (`viewer+` read, `admin+` write/test/disconnect), and complete secret redaction across responses and error details.
   - Expand `PLATFORMS` validation to all 26 channels and accept/persist validated `platform_meta` and `creation_method` (`ui|mcp|cli|api|rss|copilot|import|automation`, default `ui`) on post create/update/list routes while maintaining 100% backward compatibility with existing payloads and Personal sync.

4. **MCP Server Parity (`backend/mcp-server.js`)**:
   - Expand `PLATFORMS` and `PLATFORM_LIMITS` via `registry.js` (all 26 channels).
   - Tag MCP-created posts with `creation_method = 'mcp'` and accept optional validated `platform_meta` in `create_post`.
   - Add read-only `get_platform_schema` tool returning either one channel spec or the full 26-channel catalog.

5. **JS-Mounted Direct Connect UI & Full IANA Timezones (`channel-connect.js`, `app.js`, `index.html`, `sw.js`)**:
   - Mount the Tier-1 `$0` Direct Connect drawer/panel, dynamic `platform_meta` composer fields, full IANA timezone picker, and `creation_method` badges via modular `channel-connect.js` while keeping `index.html < 70,000` LF bytes, strict zero-CDN CSP, and the white-first `shadcn/ui` + Geist design tokens intact.

## What Remains Unchanged

- All 25 existing SQLite tables, existing OAuth/BulkPublish connection routes, `VERIFY_DELIVERY_PREFIX` non-duplication holds, channel pause/resume semantics, workspace 4-role RBAC ceilings, and client review link `review_binding` contracts remain untouched.
- Calendar Month/Week interiors, frozen brand assets (`brand/*`), `website/pricing.html`, offline-first local PWA behavior, and Constitution Art. I.4 (Voice & Audio ON HOLD) remain unchanged.
