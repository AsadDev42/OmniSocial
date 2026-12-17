## ADDED Requirements

### Requirement: Constitution Art. I.4 Default-Off Voice Gate
The voice bridge (`backend/src/voice-bridge.js`) SHALL keep voice features disabled by default (`OMNI_VOICE_ENABLED=0`). While disabled, every `/api/voice/*` endpoint MUST fail closed with HTTP `403` and `code: "VOICE_MODULE_DISABLED"`, except `GET /api/voice/status`, which MUST return HTTP `200` reporting `enabled: false`, the Art. I.4 hold notice, available workflows, and `$0/mo` local fallback availability.

#### Scenario: Disabled voice module blocks operational routes while status reports hold
- **WHEN** `OMNI_VOICE_ENABLED` is unset or `0` and a client calls `GET /api/voice/status`, `POST /api/voice/session`, `POST /api/voice/tools/list_due_posts`, or `POST /api/voice/local-turn`
- **THEN** `GET /api/voice/status` returns `200` with `enabled: false` and `hold_notice`, and all other `/api/voice/*` endpoints return `403` with `code: "VOICE_MODULE_DISABLED"`.

### Requirement: Server-Side Signed-URL Proxy and Session Binding
When `OMNI_VOICE_ENABLED=1`, `POST /api/voice/session` SHALL authenticate the workspace member, fetch an ephemeral ElevenLabs signed WebSocket URL server-side keeping `ELEVENLABS_API_KEY` off client responses, persist `(conversation_id, workspace_id, user_id, agent_id, agent_role, share_token_hash, expires_at)` in `voice_sessions`, and provision a tenant-scoped Ed25519 `voice_agent` identity.

#### Scenario: Signed URL issued without leaking server API key
- **WHEN** an authenticated workspace member requests a `briefing_concierge` session with `OMNI_VOICE_ENABLED=1`
- **THEN** the server calls ElevenLabs `get-signed-url` with server-side `xi-api-key`, binds the `conversation_id` in `voice_sessions`, and returns the signed URL and session token with zero `ELEVENLABS_API_KEY` leakage.

### Requirement: Cross-Tenant Replay Prevention and Hard Zero-Publish Scope Cap
`POST /api/voice/tools/:name` SHALL verify timing-safe `X-Omni-Voice-Secret`, validate unexpired `conversation_id` tenant binding, sanitize untrusted arguments, and enforce the Ed25519 Fail-Closed Trust Gate hard-capped to `['post.draft', 'post.review', 'queue.read', 'analytics.read']`. Any cross-tenant replay or attempt to invoke `post.publish`, `post.ready`, `ads.spend`, or `outreach.send` MUST return `403` and commit a signed `DENY` record in `evidence_ledger`.

#### Scenario: Cross-tenant conversation replay is denied fail closed
- **WHEN** a webhook call replays Workspace A's `conversation_id` while targeting Workspace B or a Workspace B post
- **THEN** the server returns `403`, performs zero mutations, records a `scope_escalation` trust event, and appends a signed `DENY` entry to `evidence_ledger`.

#### Scenario: Elevated publish and spend scopes are hard-blocked
- **WHEN** a voice webhook attempts `post.publish`, `post.ready`, `ads.spend`, or `outreach.send`
- **THEN** the Ed25519 Trust Gate returns `authorized: false` (`voice_agent_publish_forbidden`), commits a signed `DENY` record to `evidence_ledger`, and returns HTTP `403`.

### Requirement: Blocking HITL Scoped Voice Tools and Zero-Cost Local Fallback
Voice tools SHALL execute strictly inside Blocking HITL: `create_draft_post` MUST force `status: "draft"` with SHA-256 `evidence_ledger` intent and outcome records, `propose_reschedule` MUST create a `pending_hitl` proposal without auto-publishing, `record_client_review_feedback` MUST stay bound to `share_token_hash` without promoting post status, and `POST /api/voice/local-turn` MUST provide a `$0/mo` local fallback without paid keys.

#### Scenario: Draft creation forces draft status even on elevation request
- **WHEN** a valid webhook calls `create_draft_post` passing `status: "ready"` or `status: "posted"`
- **THEN** the post is inserted strictly with `status: "draft"`, `creation_method: "voice"`, and valid SHA-256 hash-chained `evidence_ledger` records.

#### Scenario: Client review voice feedback stays bound to share token and never publishes
- **WHEN** a `client_approval` session calls `record_client_review_feedback` with `decision: "approve"`
- **THEN** feedback is saved in `share_comments` only if `share_token_hash` matches, and `posts.status` is never promoted to `ready` or `posted`.

### Requirement: Zero-CDN Strict-CSP Voice Client and Dormant Drawer
`vendor/voice/elevenlabs-client.js` and `voice-copilot.js` SHALL remain dormant by default, restrict browser client tools to `navigate_workspace`, `load_draft_in_composer`, and `highlight_queue_post`, and contain zero third-party CDN URLs, inline styles, `.style.` writes, `on*=` handlers, or `innerHTML`.

#### Scenario: Static CSP scan and client tool allowlist pass
- **WHEN** automated tests scan `vendor/voice/elevenlabs-client.js` and `voice-copilot.js` and dispatch both allowed and mutating browser client tools
- **THEN** zero CDN or CSP violations exist, allowed UI tools execute cleanly, and unauthorized browser tools are blocked fail-closed.

### Requirement: Declarative ElevenLabs IaC Guardrails and Spend Caps
Declarative configs in `tools/voice-agents/` SHALL configure `eleven_flash_v2_5`, `gemini-2.5-flash` with `backup_llm_config`, focus and prompt-injection guardrails, blocking content moderation, PII `conversation_history_redaction`, and `call_limits` (`agent_concurrency_limit: 5`, `daily_limit: 50`, `bursting_enabled: false`) with zero committed secrets.

#### Scenario: Declarative IaC validation passes with zero secrets
- **WHEN** automated tests parse `agents.json`, `tools.json`, `tests.json`, and all three `agent_configs/*.json` files
- **THEN** all required TTS, LLM, guardrail, PII redaction, and call-limit fields verify and zero hardcoded secrets appear in any file.
