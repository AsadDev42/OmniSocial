## 1. Opt-In Voice Bridge & Trust Gate Enforcement
- [x] Implement `backend/src/voice-bridge.js` exporting `VOICE_MIGRATION_SQL` (`voice_sessions`, `voice_hitl_proposals`) and `createVoiceRouter(db, deps)`.
- [x] Enforce default `OMNI_VOICE_ENABLED=0` returning `403 VOICE_MODULE_DISABLED` on all `/api/voice/*` endpoints except `GET /api/voice/status`.
- [x] Implement `POST /api/voice/session` signed-URL proxy keeping `ELEVENLABS_API_KEY` server-side and binding `conversation_id` to `(workspace_id, user_id, agent_id, agent_role, share_token_hash, expires_at)`.
- [x] Implement `POST /api/voice/tools/:name` with timing-safe `X-Omni-Voice-Secret`, cross-tenant replay deny, argument sanitization, Ed25519 Fail-Closed Trust Gate hard-capped to `['post.draft', 'post.review', 'queue.read', 'analytics.read']`, SHA-256 `evidence_ledger` commits, and all 6 scoped tools.
- [x] Implement `POST /api/voice/local-turn` for `$0/mo` local text/Web-Speech fallback with zero paid keys.

## 2. Same-Origin Client, Dormant Drawer & Declarative ElevenLabs IaC
- [x] Implement zero-CDN CSP-clean `vendor/voice/elevenlabs-client.js` (WebSocket ConvAI client, read-only client tool allowlist, and Web Speech API `$0` fallback).
- [x] Implement dormant opt-in `voice-copilot.js` (`window.OmniVoiceCopilot`) strictly CSP-clean with zero inline styles, `.style.`, `on*=`, or `innerHTML`.
- [x] Author declarative ElevenLabs CLI IaC in `tools/voice-agents/` (`agents.json`, `tools.json`, `tests.json`, `agent_configs/{briefing-concierge,ops-copilot,client-approval}.json`) with zero committed secrets.

## 3. Verification & Spec Compliance
- [x] Run `node --test backend/test/phase7-voice-agents.test.js` covering default 403 gate, signed-URL key isolation, cross-tenant replay deny, zero-publish cap, all 6 scoped tools, `$0` local fallback, IaC config validation, and strict CSP static scan (8/8 passing).
- [x] Run `npm run spec --prefix tools/product-workflow -- validate opt-in-conversational-voice-agents --strict` (valid, 0 errors/warnings).
- [ ] Known gap: Wiring `createVoiceRouter` into `backend/src/app.js`, applying `VOICE_MIGRATION_SQL` in `backend/src/db.js`, and registering `voice-copilot.js` in `sw.js` remain deferred until owner explicitly lifts the Art. I.4 Hold.
