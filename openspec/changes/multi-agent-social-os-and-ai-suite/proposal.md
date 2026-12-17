## Why

OmniSocial's `AGENTS.md` defines five marketing agent teams (Market Research, Growth Planner, Creative Studio, Meta Ads, Outreach), and Postiz parity (`PZ-071`–`PZ-078`, `PZ-081`) requires an in-app AI Copilot, Research-to-Post Generator, Thread Splitter, URL Article Extractor, BYOK AI media/clipping workflows, and external creative connectors. Wiring multiple LLM agents without distributed-systems governance causes silent truncation, prompt-injection cascades, runaway spend, infinite evaluation loops, and unapproved publishing. Phase 5 introduces a bounded, observable, fail-closed **Multi-Agent Social OS Core Runtime** paired with a `$0` local-first Ollama + opt-in BYOK AI Creation Suite and mandatory Eval-Driven Development gate.

## What Changes

1. **Multi-Agent Social OS Core Runtime (`backend/src/agents/{circuit-breaker,sanitizer,evaluator,orchestrator}.js`)**:
   - **Resilience & Budget Governance (`circuit-breaker.js`):** Rolling-window `CLOSED → OPEN → HALF-OPEN` circuit breakers, 3-step token budget governance (compress optional → trim optional with warnings → halt & escalate without silently truncating required invariants), and per-run `CostBudgetTracker` (`$0.15` default ceiling, `$0.00` local Ollama mode).
   - **Hostile External-Content Firewall (`sanitizer.js`):** Isolates untrusted URLs, RSS items, comments, and uploads from instructions; strips hidden zero-width/bidi/tag Unicode and active markup; quarantines role overrides, prompt exfiltration, and tool-call hijacks; enforces strict JSON Schema validation.
   - **Independent Policy Evaluator & Bounded Loop (`evaluator.js`):** Distinct compliance-auditor framing validating weighted X/platform character limits, prohibited claims/spam, brand voice/anti-slop, disclosure/honesty (`Ready != Posted`, unknown metrics stay `—`), schema/meta compliance, and injection residue inside a hard max-3-iteration + 2-iteration plateau-exit loop.
   - **Hierarchical Orchestrator (`orchestrator.js`):** Exports `SOCIAL_OS_MIGRATION_SQL` (`agent_pipeline_runs`, `agent_artifacts`, `copilot_threads`, `copilot_messages`, `hitl_approvals`, plus `agent_trace_spans`), enforces the runtime Least-Privilege Tool Access Matrix (`TOOL_SCOPE_DENIED`), maintains `<=200`-token Task Ledger summaries, runs a Contradiction Detector across parallel fan-out branches, executes a 4-level fallback chain (Primary → Narrowed Fallback → Deterministic Rule/Template → Human Review Queue), persists Blocking HITL Approval Gates (`timeout_default = 'default_reject'`), and emits structured `agent_trace_spans`.

2. **AI Creation Suite & Copilot UI (`backend/src/agents/{llm-providers,copilot,video-clipper,ai-routes}.js`, `copilot-ui.js`)**:
   - Unified local `$0` Ollama + BYOK cloud LLM router, persistent Copilot threads, Research-to-Post, Thread Splitter, SSRF-safe URL Extractor, BYOK AI Image/Video/Slideshow/YouTube-to-Shorts Clipper, BYOK HeyGen/Reel.Farm/HubSpot connectors, and strict-CSP JS-mounted Copilot drawer.
   - Affected API routes: `/api/copilot/threads*`, `/api/ai/{research-to-post,split-thread,extract-url,generate-image,generate-video,generate-slideshow,clip-youtube,connectors/:provider/invoke,runs*}`, and `/api/hitl/approvals*` (workspace-authenticated users; viewer read-only, editor+ draft/review, admin/owner HITL approve/reject; fail-closed `403`/`400` on policy or missing BYOK key).

3. **Mandatory Eval-Driven Development Gate (`backend/test/evals/social-os-evals.test.js`, `baseline-scores.json`)**:
   - Deterministic `>=20` functional, `>=20` adversarial prompt-injection (`100%` quarantine), `100` schema compliance, and `>=20` chaos/failure-recovery evals checked against recorded baseline scores.

## What Remains Unchanged

- Existing 25+ SQLite tables, `posts` lifecycle (`Ready != Posted`), `scheduler.js` deterministic Channel Publisher, Ed25519 Trust Gate and immutable `evidence_ledger`, `index.html` (`< 70,000` B) byte budget, strict zero-CDN CSP, white-first `shadcn/ui` + Geist tokens, frozen `brand/*` assets, `website/pricing.html`, and Constitution Art. I.4 Voice AI Hold (`OMNI_VOICE_ENABLED=0` default) remain completely unchanged.
