## Why

OmniSocial's local stdio MCP server (`backend/mcp-server.js`) and internal REST routes lack cryptographic agent identity, multi-hop delegation proofs, tamper-evident audit trails, and external developer connectivity (`PZ-056`–`PZ-058`, `PZ-089`–`PZ-099`, `PZ-102`, `PZ-126`). Without fail-closed verification and append-only evidence, autonomous agents risk unauthorized publishing, scope escalation, cross-tenant leakage, and unverifiable history.

## What Changes

1. **Purely Additive SQLite Migration #33 (`backend/src/db.js`)**:
   - Bump `PRAGMA user_version` (`32 -> 33`), adding `app_settings`, `agent_identities`, `agent_delegations`, `evidence_ledger` (protected by `BEFORE UPDATE` and `BEFORE DELETE` immutability triggers), `agent_trust_events`, `agent_trace_spans`, `api_keys`, `oauth_apps`, `oauth_tokens`, `oauth_self_hosted_relays`, `rss_feeds`, `rss_seen_items`, `webhooks`, `webhook_deliveries`, `short_links`, and `short_link_clicks`.

2. **Zero-Trust Agentic Identity, Delegation, Evidence Ledger & Fail-Closed Gate (`backend/src/crypto-signer.js`, `evidence-ledger.js`, `agent-trust.js`, `backend/scripts/verify-evidence-chain.cjs`)**:
   - Algorithm-agile pure-Node signing (`Ed25519`, `ECDSA-P256`, `hybrid_pq_ready` registry) with AES-256-GCM encrypted system root key (`crypto-box.js`).
   - Append-only SHA-256 hash-chained `evidence_ledger` with offline compliance bundle export and standalone zero-dependency verifier CLI.
   - Multi-hop delegation verification (monotonic scope/channel/expiry attenuation, live `workspace_members.role` ceiling, ancestor revocation propagation), tenant-isolated penalty trust scoring, and `<50ms` fail-closed action gating.

3. **Unified Agentic & Developer Ecosystem (`backend/src/mcp-core.js`, `mcp-widgets.js`, `oauth-provider.js`, `public-api-v1.js`, `webhooks-dispatcher.js`, `rss-poller.js`, `shortlinks.js`, `backend/cli.js`, `packages/*`, `Dockerfile`, `docker-compose.yml`)**:
   - Shared 26-tool English MCP core (stdio + Streamable HTTP `/api/mcp` + 4 strict-CSP `ui://` widgets), RFC 7591 OAuth2 DCR + PKCE + MCP relays, 34-endpoint `/api/v1/*` with scoped `omni_live_` API keys, Trust REST routes (`/api/trust/*`), SSRF-safe HMAC webhooks, hourly RSS poller, `/r/:slug` shortlinks, zero-dep CLI, SDK, n8n node, agent skill, and 1-command Docker.

4. **Frontend Hubs & Audit Console (`agents-hub.js`, `trust-audit.js`, `automations-ui.js`, `campaigns-ai.js`, `sw.js`)**:
   - JS-mounted AI Agents/MCP/CLI Hub, Trust & Evidence Ledger Console, RSS/Webhooks/Shortlinks panels, and 26-tool `MCP_TOOLS` parity under `omnisocial-v41-r201`.

## What Remains Unchanged

- All 32 prior migrations, 15 existing stdio MCP tool names, 4-role RBAC ceilings (`editor` never publishes/approves), `VERIFY_DELIVERY_PREFIX` holds, and `Ready != Posted` truth guarantees remain intact.
- `index.html` (`69,688 / 70,000` LF bytes, zero edits), strict zero-CDN CSP, white-first `shadcn/ui` + Geist tokens, Calendar Month/Week interiors, frozen brand assets, and Constitution Art. I.4 (Voice & Audio ON HOLD) remain untouched.
