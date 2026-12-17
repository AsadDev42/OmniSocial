## ADDED Requirements

### Requirement: Workspace BYOK OAuth Credential Vault and Priority Resolution
The OAuth vault SHALL resolve provider credentials in strict priority order: workspace-level AES-256-GCM encrypted rows in `workspace_oauth_apps` first, then server environment variables (`OMNI_OAUTH_<PROVIDER>_CLIENT_ID` and `_SECRET`). BYOK API responses MUST isolate tenants by `workspace_id` and NEVER expose plaintext or encrypted secrets.

#### Scenario: Workspace BYOK overrides server environment and stays redacted
- **WHEN** workspace A stores BYOK credentials for `instagram` via `POST /api/oauth-apps/byok` while server env vars are also configured
- **THEN** `resolveOAuthCredentials` returns workspace A's decrypted BYOK pair, workspace B still resolves server env credentials, and `GET`/`POST /api/oauth-apps/byok` responses omit `client_secret` and `client_secret_enc`.

#### Scenario: Deleting workspace BYOK falls back cleanly to server env
- **WHEN** an admin deletes the workspace BYOK record via `DELETE /api/oauth-apps/byok`
- **THEN** the row is removed and subsequent OAuth flows fall back to `OMNI_OAUTH_<PROVIDER>_CLIENT_ID` / `_SECRET` without breaking connected channels.

### Requirement: OAuth2 PKCE S256 and Single-Use Anti-Replay State
The vault SHALL generate RFC 7636 PKCE `S256` pairs for every OAuth start flow, encrypt `code_verifier` at rest, store only the SHA-256 hash of `state` in `oauth_pkce_states` with a 15-minute TTL, and consume `state` atomically on callback to block CSRF and replay attacks.

#### Scenario: Valid callback exchanges authorization code with PKCE verifier
- **WHEN** `GET /api/oauth/connect/:provider/callback` receives a valid unexpired `state` and `code`
- **THEN** the vault verifies `S256(code_verifier) == code_challenge`, sends `code_verifier` to the provider token endpoint, encrypts returned tokens with AES-256-GCM, and marks `state` consumed.

#### Scenario: Replayed or expired state is rejected fail-closed
- **WHEN** a callback submits an already-consumed `state` or a `state` older than 15 minutes
- **THEN** the vault rejects the request with `409 STATE_REPLAYED` or `410 STATE_EXPIRED` before calling any upstream token endpoint.

### Requirement: Atomic Multi-Page Batch Connection with Reconnect Deduplication
The vault SHALL provide `saveProviderPages` and `POST /api/oauth/connect/:provider/pages` (`PZ-038`) to persist multiple selected pages or locations atomically inside a SQLite savepoint, updating matching existing connections in place by `external_account_id` or normalized handle without duplicating rows or consuming extra channel slots.

#### Scenario: Re-selecting an existing page updates in place while adding new pages
- **WHEN** a workspace submits three Facebook Pages including one already connected page and a duplicate item in the same batch
- **THEN** the existing page keeps its original `social_connections.id`, duplicates in the batch collapse, new pages are created atomically, and zero tokens appear in the response.

#### Scenario: Plan channel limit failure rolls back entire batch
- **WHEN** a `multiAdd` batch requests more net new channels than `maxChannels` allows
- **THEN** the savepoint rolls back atomically with `403 CHANNEL_LIMIT_EXCEEDED` and zero partial rows are persisted.

### Requirement: One-Hour Client Shareable Connect Links
The vault SHALL provide `createClientConnectLink`, `redeemClientConnectLink`, `POST /api/integrations/connect-link`, and public `GET /api/integrations/connect/:token` (`PZ-039`) issuing hashed single-use or multi-use onboarding tokens strictly capped at a 1-hour TTL so clients authorize channels without workspace login.

#### Scenario: Client redeems valid link without authentication
- **WHEN** an unauthenticated agency client opens `GET /api/integrations/connect/:token?start=1` before the 1-hour expiry
- **THEN** the vault increments `use_count` atomically, initiates a PKCE OAuth flow bound to the agency workspace and optional `customer_id`, and rejects a second redemption on a single-use link with `409 LINK_EXHAUSTED`.

#### Scenario: Expired client connect link is denied
- **WHEN** a client accesses a link past its 1-hour `expires_at` timestamp
- **THEN** the endpoint returns `410 LINK_EXPIRED` and starts no OAuth state.

### Requirement: Incremental Scope Detection and In-Place Provider Migration
The vault SHALL expose `computeMissingScopes`, `GET /api/connections/:id/scope-check`, `migrateProviderInPlace`, and `POST /api/connections/:id/migrate` (`PZ-041`) to detect missing scopes and human-readable `missingFeatures` with `reconnectSuggested` flags, and to migrate compatible providers such as `tiktok` to `tiktok-business` while preserving connection ID and post history.

#### Scenario: Missing scopes flag affected features without breaking publishing
- **WHEN** a connected `instagram` channel lacks `instagram_manage_comments` and `instagram_manage_insights`
- **THEN** `GET /api/connections/:id/scope-check` returns `reconnect_suggested: true`, lists the exact `missing_scopes` and `missing_features`, and preserves `status: 'connected'`.

#### Scenario: In-place TikTok to TikTok Business migration preserves ID and history
- **WHEN** an admin invokes `POST /api/connections/:id/migrate` with `target_provider: 'tiktok-business'` on an existing `tiktok` connection
- **THEN** the same `social_connections.id` row updates to `provider = 'tiktok-business'`, records migration history in `extra_settings`, and preserves all linked posts; incompatible cross-platform migrations return `400`.

### Requirement: Missing-Release Reconciliation, Token Refresh, and Cached Mentions
The vault SHALL support AES-256-GCM token auto-refresh with secret redaction, missing-release reconciliation via `GET /api/posts/:id/missing` and `PUT /api/posts/:id/release-id` (`PZ-042`), and TTL-cached `@mentions` lookup via `GET /api/channels/:id/mentions` backed by `mentions_cache` (`PZ-049`).

#### Scenario: Reconciling a missing TikTok release ID binds external analytics ID
- **WHEN** a posted TikTok item has `release_id = 'missing'`, an editor queries `GET /api/posts/:id/missing`, and binds a returned video ID via `PUT /api/posts/:id/release-id`
- **THEN** `posts.release_id` updates to the verified external ID, `release_url` persists in `platform_meta`, and `"missing"` is rejected as a target value.

#### Scenario: Native mentions lookup serves cached hits on repeat queries
- **WHEN** a workspace member calls `GET /api/channels/:id/mentions?q=acme` twice within the cache TTL
- **THEN** the first call queries the adapter and populates `mentions_cache`, and the second call returns `cached: true` without issuing an upstream fetch.
