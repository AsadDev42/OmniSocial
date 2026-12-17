## 1. Unified Tier-2 OAuth2/PKCE Vault Core
- [x] Define additive `OAUTH_VAULT_MIGRATION_SQL` (`workspace_oauth_apps`, `oauth_pkce_states`, `client_connect_tokens`, `mentions_cache`) in `backend/src/channels/oauth-vault.js`.
- [x] Implement AES-256-GCM workspace BYOK OAuth credential CRUD with priority resolution (workspace BYOK -> server `OMNI_OAUTH_<PROVIDER>_CLIENT_ID`/`_SECRET`) and strict secret redaction.
- [x] Implement RFC 7636 PKCE `S256` generation/verification, 15-minute TTL state issuance, and atomic single-use state consumption preventing CSRF and replay.
- [x] Implement atomic `saveProviderPages` (`PZ-038` `multiAdd`) with reconnect deduplication across `external_account_id` and normalized handles.
- [x] Implement 1-hour client shareable connect links (`PZ-039`), incremental scope diff & in-place provider migration (`PZ-041`), token auto-refresh, missing-release reconciliation (`PZ-042`), and cached `@mentions` lookup (`PZ-049`).

## 2. Express Router & API Contract
- [x] Implement `createOAuthChannelsRouter(db, deps)` in `backend/src/channels/oauth-routes.js` exposing all BYOK, PKCE connect, `multiAdd`, client link, scope-check, migration, refresh, missing-release, and `@mentions` routes with RBAC and `Cache-Control: no-store`.

## 3. OpenSpec & Verification
- [x] Author `proposal.md`, `tasks.md`, and `specs/oauth-channels/spec.md` under `openspec/changes/native-oauth-channels-plugs-analytics/`.
- [x] Run `node --test backend/test/phase4-oauth-vault.test.js` and verify 100% pass across all unit and HTTP integration scenarios.
- [x] Run `npm run spec --prefix tools/product-workflow -- validate native-oauth-channels-plugs-analytics --strict` and verify zero errors.

## 4. Integration Handoff (Deferred to Integrator)
- [ ] Fold `OAUTH_VAULT_MIGRATION_SQL` into next additive migration in `backend/src/db.js`.
- [ ] Mount `createOAuthChannelsRouter(db, deps)` in `backend/src/app.js` and wire Phase 4 Tier-2 channel adapters.
