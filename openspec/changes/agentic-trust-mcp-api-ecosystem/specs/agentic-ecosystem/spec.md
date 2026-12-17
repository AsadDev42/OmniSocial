## ADDED Requirements

### Requirement: Shared 26-Tool English MCP Core and MCP Apps Widgets
The backend SHALL extract a shared pure-Node MCP execution engine (`backend/src/mcp-core.js`) exposing 26 English-copy tools (preserving all 15 existing stdio tool names plus 11 Postiz-parity tools) over both local stdio (`backend/mcp-server.js`) and Streamable HTTP (`POST/GET /api/mcp`), plus 4 strict-CSP zero-CDN `ui://` MCP Apps widgets (`backend/src/mcp-widgets.js`). Every write tool MUST pass through `verifyAndGateAction()`.

#### Scenario: Streamable HTTP MCP write tool records trust gate evidence
- **WHEN** an authenticated MCP client invokes a write tool such as `create_post` or `create_short_link` via `POST /api/mcp`
- **THEN** the server enforces the fail-closed trust gate, commits a SHA-256 evidence record and trace span, and returns structured JSON without leaking credentials.

#### Scenario: MCP Apps widgets enforce zero-CDN strict CSP
- **WHEN** an MCP client reads `ui://omni/calendar`, `ui://omni/composer`, `ui://omni/analytics`, or `ui://omni/trust-ledger` via `resources/read`
- **THEN** the server returns self-contained HTML containing zero external CDN links and zero inline script event handlers.

### Requirement: OAuth2 Dynamic Client Registration, PKCE, and MCP Relays
The backend SHALL provide RFC 7591 Dynamic Client Registration (`POST /api/oauth/register`), RFC 8414/9728 discovery metadata (`/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource`), OAuth2 PKCE authorize/token/revoke routes, approved-app management (`/api/oauth/apps`), and workspace-scoped self-hosted MCP relay registration (`/api/mcp/relays`).

#### Scenario: Dynamic client registration and PKCE token exchange
- **WHEN** an external AI client registers via `POST /api/oauth/register` and completes an authorized PKCE flow at `/api/oauth/authorize` and `/api/oauth/token`
- **THEN** the server issues a hashed workspace-scoped access token bound to `oauth_tokens` and rejects invalid PKCE verifiers or revoked tokens.

### Requirement: Public REST API v1, Scoped API Keys, and Trust Routes
The backend SHALL expose scoped workspace API key management (`/api/api-keys`), Public REST API v1 (`/api/v1/*`) with OpenAPI manifest (`GET /api/v1/openapi.json`), per-key rate limits, and optional `X-Omni-Agent-Sig`/`X-Omni-Nonce` Ed25519 signing, alongside workspace RBAC Trust and Audit REST routes (`/api/trust/*`) for identities, delegations, evidence, and traces.

#### Scenario: Scoped Bearer API key enforces channel and scope allowlists
- **WHEN** a client calls `/api/v1/posts` with an `omni_live_...` API key restricted to `post.draft` on a single channel
- **THEN** draft creation on the allowed channel succeeds with a recorded trace span, while unauthorized scopes or disallowed channels fail closed with HTTP `403`.

### Requirement: SSRF-Safe Webhooks, Hourly RSS Poller, and Shortlinks
The backend SHALL provide SSRF-checked HMAC-SHA256 outbound webhooks (`webhooks-dispatcher.js`, `/api/webhooks`), an SSRF-checked zero-dependency RSS 2.0/Atom poller (`rss-poller.js`, `/api/rss-feeds`) deduplicated via `rss_seen_items` creating `draft`/`review` posts, and local `/r/:slug` plus BYOK shortlinks (`shortlinks.js`, `/api/short-links`) with privacy-hashed click counts.

#### Scenario: SSRF rejection on webhook and RSS targets
- **WHEN** a user configures a webhook or RSS feed pointing to loopback, private RFC1918, link-local, or non-HTTP(S) URLs
- **THEN** the backend rejects the request with HTTP `400` and performs zero outbound network requests.

#### Scenario: Shortlink redirect counts privacy-safe clicks
- **WHEN** a visitor requests `GET /r/:slug` for an active short link
- **THEN** the server responds with HTTP `302` to the validated `http:`/`https:` target, increments `clicks_count`, and stores only a hashed user agent without raw IP PII.

### Requirement: Zero-Dependency CLI, SDK, Automation Templates, and Docker
The repository SHALL ship a zero-dependency Node CLI (`backend/cli.js`), native-`fetch` Node SDK (`packages/sdk`), n8n/Make/Zapier connector templates (`packages/n8n-node`), portable agent skill (`packages/agent-skill/SKILL.md`), lean multi-stage `Dockerfile`, and `docker-compose.yml` for 1-command `$0` self-hosted deployment with persistent SQLite WAL storage.

#### Scenario: CLI and SDK interact cleanly with Public API v1
- **WHEN** a developer runs `backend/cli.js` commands or invokes `@omnisocial/sdk` against a local OmniSocial server using a scoped API key
- **THEN** channel discovery, draft creation, slot lookup, and trust status queries return structured JSON matching `/api/v1/*` contracts.
