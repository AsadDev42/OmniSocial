## 1. Phase 5 Core Runtime & Resilience
- [x] Author `openspec/changes/multi-agent-social-os-and-ai-suite/` (`proposal.md`, `tasks.md`, `specs/social-os/spec.md`) and validate strictly.
- [x] Implement `backend/src/agents/circuit-breaker.js` with `createCircuitBreaker` (`CLOSED -> OPEN -> HALF-OPEN`), 3-step `enforceTokenBudget` (halt-and-escalate without silently truncating required fields), and `CostBudgetTracker` (`$0.15` hard ceiling abort).
- [x] Implement `backend/src/agents/sanitizer.js` with hostile external-content injection firewall (role overrides, prompt exfiltration, tool hijacks, hidden zero-width/bidi/tag Unicode, base64/HTML comment smuggling) and strict `validateStructuredOutput`.
- [x] Implement `backend/src/agents/evaluator.js` with independent policy/brand/limit/disclosure/schema/injection evaluator (`evaluateCandidate`) and bounded `runEvaluatorOptimizerLoop` (hard max 3 iterations + 2-iteration score plateau escalation).
- [x] Implement `backend/src/agents/orchestrator.js` exporting `SOCIAL_OS_MIGRATION_SQL`, runtime Least-Privilege Tool Access Matrix (`TOOL_SCOPE_DENIED`), `<=200`-token Task Ledger, Contradiction Detector, 4-level fallback chain, Blocking HITL Gate Engine (`default_reject`), and `agent_trace_spans` structured observability.

## 2. AI Creation Suite & Copilot Frontend
- [ ] Implement `backend/src/agents/{llm-providers,copilot,video-clipper,ai-routes}.js` integrating local `$0` Ollama + BYOK providers, Copilot threads, Research-to-Post, Thread Splitter, SSRF-safe URL Extractor, AI media/clipper, and BYOK creative connectors.
- [ ] Mount strict-CSP `copilot-ui.js` drawer and HITL reasoning cards using existing `shadcn.css` primitives with zero `index.html` growth.

## 3. Database & Express Wiring (Integrator Slice)
- [ ] Append `SOCIAL_OS_MIGRATION_SQL` as an additive migration in `backend/src/db.js` and mount `createAiSocialOsRouter` in `backend/src/app.js`.
- [ ] Register `copilot-ui.js` in `sw.js` and `channel-connect.js` module loader.

## 4. Mandatory Eval Gate & Verification
- [ ] Implement `backend/test/evals/social-os-evals.test.js` and `backend/test/evals/baseline-scores.json` (`>=20` functional, `>=20` adversarial injection at 100%, `100` schema samples, `>=20` chaos/recovery cases, regression gate).
- [x] Run `node --check` on all 4 core runtime modules and in-memory smoke verification across circuit breakers, token/cost governance, sanitizer, evaluator loop, least-privilege enforcement, contradiction detection, 4-level fallback, and SQLite persistence.
- [x] Run `npm run spec --prefix tools/product-workflow -- validate multi-agent-social-os-and-ai-suite --strict`.
