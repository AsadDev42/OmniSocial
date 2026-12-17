## 1. Schema Migration & Cryptographic Foundation
- [x] Author `openspec/changes/agentic-trust-mcp-api-ecosystem` proposal, tasks, `agentic-trust` spec, and `agentic-ecosystem` spec passing `--strict` validation.
- [x] Append guarded additive migration #33 (`PRAGMA user_version = 33`) in `backend/src/db.js` adding all 15 Phase 2 tables, `app_settings`, indexes, and SQLite immutability triggers on `evidence_ledger`.
- [x] Implement algorithm-agile pure-Node `backend/src/crypto-signer.js` (`Ed25519`, `ECDSA-P256`, `hybrid_pq_ready` registry, canonical JSON, SHA-256, AES-256-GCM persisted root signer).

## 2. Evidence Ledger, Trust Engine & Offline Verifier
- [x] Implement `backend/src/evidence-ledger.js` with atomic `BEGIN IMMEDIATE` hash-chained appends, full chain verification, compliance bundle export, and filtered listing.
- [x] Implement `backend/src/agent-trust.js` with Ed25519/ECDSA identity lifecycle, dual-key rotation, revocation propagation, 6-check multi-hop delegation verifier, tenant-isolated penalty trust scorer, trace spans, and fail-closed `<50ms` action gate.
- [x] Implement standalone zero-dependency offline CLI `backend/scripts/verify-evidence-chain.cjs` exiting `0` on intact bundles and `1` with exact `chain_seq` and `reason` on tamper or invalid signature.

## 3. Unified MCP, OAuth2 DCR, Public API v1, Webhooks, RSS, Shortlinks & Tooling
- [ ] Extract shared 26-tool English `backend/src/mcp-core.js` (stdio + Streamable HTTP `/api/mcp` + 4 strict-CSP `ui://` widgets) routed through `verifyAndGateAction`.
- [ ] Implement `backend/src/oauth-provider.js` (RFC 7591 DCR, PKCE, `/.well-known/*`, relays) and `backend/src/public-api-v1.js` (34 `/api/v1/*` endpoints, scoped `omni_live_` API keys, OpenAPI JSON, Trust REST routes).
- [ ] Implement SSRF-safe `webhooks-dispatcher.js` (HMAC-SHA256 + retries), `rss-poller.js` (RSS 2.0/Atom + `JobStore`), `shortlinks.js` (`/r/:slug` + BYOK adapters), `backend/cli.js`, `packages/{sdk,n8n-node,agent-skill}/`, `Dockerfile`, and `docker-compose.yml`.

## 4. Frontend Parity & Verification
- [ ] Mount `agents-hub.js`, `trust-audit.js`, and extended `automations-ui.js` (zero edits to `index.html`, zero-CDN CSP, `sw.js` `omnisocial-v41-r201`) and sync `campaigns-ai.js` `MCP_TOOLS` to all 26 tools.
- [ ] Run `backend/test/phase2-agentic-trust.test.js`, `backend/test/phase2-ecosystem-mcp-api.test.js`, full `npm test`, `qa_approved_identity.py`, `workflow-gate.mjs --fast`, and strict OpenSpec validation.
