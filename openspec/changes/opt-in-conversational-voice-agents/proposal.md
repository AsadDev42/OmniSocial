## Why

Creators, workspace operators, and agency clients want optional voice-driven drafting, queue inspection, and client review feedback without compromising OmniSocial's Constitution Art. I.4 Hold (Voice & Audio OFF by default), zero-CDN strict CSP, `$0/mo` local-first core, or fail-closed Ed25519 zero-trust publishing boundaries.

## What Changes

1. **Opt-In Voice Bridge & Additive SQL (`backend/src/voice-bridge.js`)**:
   - Exports `VOICE_MIGRATION_SQL` (`voice_sessions` and `voice_hitl_proposals` tables) and `createVoiceRouter(db, deps)`.
   - Enforces the hard Constitution Art. I.4 gate (`OMNI_VOICE_ENABLED=0` default): `GET /api/voice/status` reports `enabled: false`, hold notice, workflows (`briefing_concierge`, `ops_copilot`, `client_approval`), and `$0` local fallback availability; all other `/api/voice/*` routes return `403 VOICE_MODULE_DISABLED`.
   - When `OMNI_VOICE_ENABLED=1`, `POST /api/voice/session` authenticates workspace members (owner/admin/editor/viewer, honoring live RBAC ceilings), proxies ElevenLabs signed URLs server-side (`ELEVENLABS_API_KEY` never leaves the server), binds `(conversation_id, workspace_id, user_id, agent_id, agent_role, share_token_hash, expires_at)` in `voice_sessions`, and provisions a tenant-scoped Ed25519 `voice_agent` identity.
   - `POST /api/voice/tools/:name` verifies `X-Omni-Voice-Secret` (timing-safe), enforces `conversation_id` workspace binding and expiry (denying cross-tenant replay with `403`), sanitizes untrusted arguments, hard-caps scopes to `['post.draft', 'post.review', 'queue.read', 'analytics.read']` via the Ed25519 Fail-Closed Trust Gate + SHA-256 `evidence_ledger`, and executes the 6 scoped tools (`list_due_posts`, `get_queue_issues`, `get_analytics_summary`, `create_draft_post` forced into `draft`, `propose_reschedule` creating `pending_hitl` proposals, and `record_client_review_feedback` bound strictly to `share_token_hash`).
   - `POST /api/voice/local-turn` provides a `$0/mo` local text and Web Speech fallback requiring zero paid API keys.

2. **Zero-CDN Same-Origin Client & Dormant Voice Lab Drawer (`vendor/voice/elevenlabs-client.js`, `voice-copilot.js`)**:
   - Same-origin WebSocket ConvAI client with read-only browser tool allowlist (`navigate_workspace`, `load_draft_in_composer`, `highlight_queue_post`) and local Web Speech API fallback.
   - `window.OmniVoiceCopilot` stays completely dormant unless `GET /api/voice/status` reports `enabled: true` or the user explicitly opens Local `$0` test mode; strictly CSP-clean (zero CDN embeds, inline styles, `.style.`, `on*=`, or `innerHTML`).

3. **Declarative ElevenLabs CLI IaC (`tools/voice-agents/*`)**:
   - Versioned `agents.json`, `tools.json`, `tests.json`, and 3 `agent_configs/*.json` configured with `eleven_flash_v2_5`, `gemini-2.5-flash` + `backup_llm_config`, focus/prompt-injection/content guardrails, PII `conversation_history_redaction`, `call_limits` (`agent_concurrency_limit: 5`, `daily_limit: 50`, `bursting_enabled: false`), and zero committed secrets.

## What Remains Unchanged

- `backend/src/app.js`, `backend/src/db.js`, `index.html`, `sw.js`, `brand/*`, and all existing Phase 0–2 modules, routes, and 25+ SQLite tables remain untouched.
- Constitution Art. I.4 default OFF posture (`OMNI_VOICE_ENABLED=0`), `Ready != Posted`, zero-CDN CSP, and hard zero-publish caps on voice principals remain enforced.
