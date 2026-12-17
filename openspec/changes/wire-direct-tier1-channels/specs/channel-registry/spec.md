## ADDED Requirements

### Requirement: Unified 26-Channel Declarative Registry
The backend SHALL expose a declarative channel registry (`backend/src/channels/registry.js`) unifying all 26 Phase-0 channels (19 existing canonical channels, 6 Tier-1 `$0` direct channels, and `Medium`). Every entry MUST declare `id`, `label`, `tier` (`1|2|3|4`), `authMode`, `editorMode`, `maxChars`, `directSupported`, `directFields`, and `platformMetaSchema`.

#### Scenario: Static catalog retrieval
- **WHEN** a client requests `GET /api/channels/catalog`
- **THEN** the server responds with HTTP `200`, `{ ok: true, version: 1, platforms: [...] }` containing all 26 channel specs (preserving the 19 existing names plus `WordPress`, `Dev.to`, `Hashnode`, `Listmonk`, `Slack`, `Lemmy`, and `Medium`), with 10 Tier-1 channels marked `directSupported: true` and zero secrets.

#### Scenario: Honest Tier-4 boundary declaration
- **WHEN** a client inspects `Facebook Group`, `X (Twitter)`, or `Medium` in the registry or attempts to connect them via `POST /api/connections/direct`
- **THEN** the registry marks them `tier: 4` and `directSupported: false`, and `POST /api/connections/direct` rejects them with HTTP `400` without making external network calls.

### Requirement: Encrypted Tier-1 Direct Connection Lifecycle and Verification
The backend SHALL support `GET /api/connections/direct`, `POST /api/connections/direct`, `DELETE /api/connections/direct/:id`, and `POST /api/connections/direct/:id/test` for all 10 Tier-1 direct adapters. Credentials MUST pass SSRF validation before persistence, be encrypted at rest with `AES-256-GCM`, and NEVER be returned raw in any response or error.

#### Scenario: Workspace RBAC and secret redaction on direct connections
- **WHEN** a workspace `admin` or `owner` connects, lists, tests, or disconnects any of the 10 Tier-1 direct adapters (`bluesky`, `mastodon`, `telegram`, `discord`, `wordpress`, `devto`, `hashnode`, `listmonk`, `slack`, `lemmy`)
- **THEN** secrets are stored encrypted in `social_connections.access_token_enc`, redacted from all responses and upstream error messages, and wiped on disconnect (`DELETE /api/connections/direct/:id`), while `viewer` and `editor` roles are rejected with HTTP `403` on write/test/disconnect operations.

#### Scenario: SSRF rejection on direct endpoints
- **WHEN** a caller supplies a private, loopback, metadata, non-HTTPS, or invalid-origin URL (such as `http://127.0.0.1`, `https://169.254.169.254`, or a non-official Discord/Slack webhook origin)
- **THEN** the server rejects the request with HTTP `400` and makes zero outbound network requests.

### Requirement: Additive Post Metadata and Creation Method Attribution
The database migration SHALL add `platform_meta`, `creation_method`, `thread_items`, `alt_texts`, and `post_group_id` to `posts` via guarded additive `ALTER TABLE` statements without dropping existing tables. Post APIs and MCP tools MUST validate `platform_meta` (JSON object `<= 16 KB`) against the channel schema and persist `creation_method` (default `ui` on REST, `mcp` on MCP).

#### Scenario: MCP schema discovery and post creation
- **WHEN** an MCP client calls `get_platform_schema` (with or without a `platform` argument) and `create_post` for any of the 26 channels with optional `platform_meta`
- **THEN** `get_platform_schema` returns the channel specification (or full 26-channel catalog) as a read-only tool, and `create_post` persists the validated `platform_meta` with `creation_method = 'mcp'` (accepting `ui|mcp|cli|api|rss|copilot|import|automation` across API layers).
