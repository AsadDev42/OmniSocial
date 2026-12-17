## Why

OmniSocial's Tier-1 direct channels and legacy aggregator bridge (`BulkPublish`) do not provide native OAuth2/PKCE social channel onboarding, workspace-scoped BYOK OAuth app credentials, multi-page batch connection (`PZ-038`), passwordless 1-hour client connect links (`PZ-039`), incremental scope detection and in-place provider migration (`PZ-041`), missing-release reconciliation (`PZ-042`), or cached native `@mentions` lookup (`PZ-049`). Without a unified Tier-2 OAuth Vault, self-hosters and agencies cannot connect native Meta, LinkedIn, YouTube, TikTok, Pinterest, Reddit, Google Business Profile, and niche OAuth channels securely at `$0/mo`.

## What Changes

1. **Additive OAuth Vault Schema (`OAUTH_VAULT_MIGRATION_SQL` in `backend/src/channels/oauth-vault.js`)**:
   - Introduces four additive SQLite tables (`workspace_oauth_apps`, `oauth_pkce_states`, `client_connect_tokens`, `mentions_cache`) ready for the integrator to fold into `backend/src/db.js`.
   - Encrypts workspace BYOK `client_secret_enc`, `extra_config_enc`, and PKCE `code_verifier_enc` at rest with AES-256-GCM (`crypto-box.js`) and stores only SHA-256 hashes for `state` and client connect tokens.

2. **Unified Tier-2 OAuth2/PKCE Vault & Lifecycle Engine (`backend/src/channels/oauth-vault.js`)**:
   - Resolves provider credentials strictly in priority order: **(1)** workspace-level encrypted BYOK (`workspace_oauth_apps`) -> **(2)** server environment variables (`OMNI_OAUTH_<PROVIDER>_CLIENT_ID` / `_SECRET`).
   - Enforces RFC 7636 PKCE `S256` with 15-minute TTL and atomic single-use `state` consumption blocking CSRF and callback replay.
   - Implements atomic `saveProviderPages` (`multiAdd` with reconnect deduplication), 1-hour single/multi-use client connect links, `computeMissingScopes` + `migrateProviderInPlace` (e.g., `tiktok -> tiktok-business` preserving connection ID and post history), AES-256-GCM token auto-refresh with secret redaction, missing-release fetching/binding, and TTL-cached `@mentions`.

3. **Express OAuth Channels Router (`backend/src/channels/oauth-routes.js`)**:
   - Exports `createOAuthChannelsRouter(db, deps)` covering:
     - `GET/POST/DELETE /api/oauth-apps/byok` (`viewer` read / `admin` write; never returns secrets; `403` for lower roles, `400` on invalid URI/provider).
     - `POST /api/oauth/connect/:provider/start`, `GET /api/oauth/connect/:provider/callback`, `POST /api/oauth/connect/:provider/pages` (`admin` or client connect token; `409` on replayed state, `410` on expired state).
     - `GET/POST/DELETE /api/integrations/connect-link` (`admin`) and public `GET/POST /api/integrations/connect/:token` (`404`/`409`/`410` on invalid/exhausted/expired tokens; zero login required for clients).
     - `GET /api/connections/:id/scope-check` (`viewer`), `POST /api/connections/:id/migrate` (`admin`), `POST /api/connections/:id/refresh` (`admin`).
     - `GET /api/posts/:id/missing` (`viewer`), `PUT /api/posts/:id/release-id` (`editor`), `GET /api/channels/:id/mentions` (`viewer`).

4. **Standalone Verification Suite (`backend/test/phase4-oauth-vault.test.js`)**:
   - Self-contained SQLite + Express + mocked `fetchImpl` tests validating every security, tenant-isolation, deduplication, expiry, migration, and reconciliation contract.

## What Remains Unchanged

- Existing `backend/src/app.js`, `backend/src/db.js`, `backend/src/channels/registry.js`, `backend/src/connect-team.js`, `backend/src/oauth-provider.js`, `index.html`, `sw.js`, and all frozen brand assets remain untouched by this standalone slice.
- Existing 33 SQLite migrations, Tier-1 direct channels, Tier-3 `BulkPublish` bridge, Tier-4 honest manual boundaries (`Facebook Group`, `Skool`, `Medium`, default `X`), `Ready != Posted` publishing truth, and Constitution Art. I.4 (Voice ON HOLD) remain unchanged.
