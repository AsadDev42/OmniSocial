---
name: omnisocial-agent
description: Operate OmniSocial safely over MCP (stdio or Streamable HTTP), omni CLI, or Public REST API v1 — drafting, scheduling, inspecting platform schemas, managing RSS/shortlinks, and auditing Ed25519 trust & SHA-256 evidence chains.
---

# OmniSocial Agent Skill

Use this skill when interacting with an OmniSocial workspace via MCP (`backend/mcp-server.js` or `POST /api/mcp`), the `omni` CLI (`backend/cli.js`), or `@omnisocial/sdk` (`/api/v1/*`).

## Mandatory Agent Guardrails (Non-Negotiable)

1. **Inspect Schemas Before Writing:** Always call `get_platform_schema` (or `GET /api/v1/channels/:platform/schema`) before drafting platform-specific metadata or long captions so `maxChars`, `editorMode`, and `platform_meta` conform on the first try.
2. **Draft-First & HITL Safety (`Ready != Posted`):** Default every newly generated post to `status: "draft"` or `status: "review"`. Confirm workspace ID, target `@handle`, date, time, and IANA timezone with the operator before promoting any post to `ready`. Never record `posted` unless publication is already externally verified.
3. **Zero Fabricated Metrics:** When reporting analytics from `analytics_summary` or `get_posting_streak`, keep unknown or missing values strictly as `—`. Never extrapolate or estimate reach, impressions, or engagement.
4. **Zero-Trust & Scope Discipline:** Every write action is gated by the Fail-Closed Ed25519 Trust Gate and recorded in the immutable SHA-256 `evidence_ledger`. Respect workspace RBAC ceilings (editors cannot self-approve `ready`/`posted`), never attempt personal LinkedIn automation, never bypass brand outreach opt-outs, and never expose API keys, OAuth tokens, or private keys in prompts or outputs.

## Recommended Workflow

1. Discover active channels and workspaces:
   - MCP: `list_workspaces` → `list_connections` → `get_platform_schema`
   - CLI: `node backend/cli.js channels:list`
2. Find the next open publishing slot:
   - MCP: `find_next_slot`
   - CLI: `node backend/cli.js slots:next --channel Bluesky --timezone UTC`
3. Create a draft or review post:
   - MCP: `create_post` (`status: "draft"` or `"review"`)
   - CLI: `node backend/cli.js posts:create --platform Bluesky --text "..." --status draft`
4. Verify zero-trust standing and evidence chain integrity:
   - MCP: `get_agent_trust_status`
   - CLI: `node backend/cli.js trust:status` / `node backend/cli.js trust:verify-evidence`

## Available MCP App UI Widgets (`resources/read`)

- `ui://omni/calendar` — Publishing calendar & status rollup
- `ui://omni/composer` — Supported channel tiers, limits & channel sets
- `ui://omni/analytics` — Verified account metrics & shortlink clicks
- `ui://omni/trust-ledger` — Active Ed25519 agents, penalty trust scores & SHA-256 evidence ledger
