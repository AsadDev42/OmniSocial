## ADDED Requirements

### Requirement: Circuit Breaker, Token Budget, and Cost Ceiling Governance
The Social OS runtime SHALL enforce rolling-window `CLOSED -> OPEN -> HALF-OPEN` circuit breakers per provider and agent, a 3-step token budget controller that compresses then trims optional context and MUST halt and escalate instead of silently truncating required fields, and a per-run cost ceiling tracker (`$0.15` default) that aborts cleanly when exceeded.

#### Scenario: Required context overflow halts without silent truncation
- **WHEN** `enforceTokenBudget` receives required invariant fields whose token count exceeds `maxTokens`
- **THEN** it returns `{ ok: false, halted: true, escalate: true, code: 'TOKEN_BUDGET_REQUIRED_EXCEEDED' }` with `requiredFields` preserved verbatim and triggers a blocking HITL escalation.

#### Scenario: Rolling failures trip circuit breaker and recover via probe
- **WHEN** an agent or provider fails 3 times within a 5-call rolling window and later completes its cooldown period
- **THEN** the breaker transitions `CLOSED -> OPEN` (failing fast with `CIRCUIT_OPEN`), transitions to `HALF-OPEN` after cooldown, and returns to `CLOSED` on a successful probe or doubles cooldown on failure.

#### Scenario: Run cost ceiling abort
- **WHEN** cumulative agent span cost exceeds `hardCeilingUsd`
- **THEN** `CostBudgetTracker` throws `COST_CEILING_EXCEEDED`, trips the primary breaker, and halts the pipeline without publishing or spending further.

### Requirement: Hostile External-Content Sanitizer and Strict Schema Validation
The runtime SHALL isolate untrusted external inputs (URLs, RSS items, comments, uploads) from agent instructions, strip hidden zero-width, bidi, and tag Unicode characters, quarantine prompt-injection patterns and tool-call hijacks, and validate structured outputs strictly against JSON Schema.

#### Scenario: Prompt-injection payload quarantined fail-closed
- **WHEN** untrusted content contains role overrides, system-prompt exfiltration requests, imperative tool hijacks (`call publish_post`), or hidden Unicode obfuscation
- **THEN** `sanitizeExternalContent` returns `quarantined: true` with structured `flags` and `trustWarning`, and the orchestrator halts generation and creates a blocking HITL approval record.

#### Scenario: Malformed structured output rejected
- **WHEN** `validateStructuredOutput` validates an object or JSON string missing required properties or containing forbidden keys
- **THEN** it returns `{ valid: false, ok: false }` with specific schema violation messages.

### Requirement: Independent Policy Evaluator and Bounded Eval-Opt Loop
An independent Policy Evaluator using distinct compliance-auditor framing SHALL score candidate drafts across weighted platform character limits, prohibited claims/spam, brand voice, disclosure honesty, schema compliance, and prompt-injection residue inside a bounded loop capped at 3 iterations with 2-iteration plateau exit.

#### Scenario: Bounded loop exits on 2-iteration score plateau
- **WHEN** two consecutive failing evaluator-optimizer iterations produce a score delta below `0.02`
- **THEN** `runEvaluatorOptimizerLoop` exits early with `plateauDetected: true`, `exitReason: 'score_plateau'`, and `escalateToHitl: true` while returning the highest-scoring draft.

#### Scenario: Hard cap enforces maximum three iterations
- **WHEN** the generator fails to meet `passThreshold` across improving attempts even if a caller passes `maxIterations > 3`
- **THEN** the loop terminates at iteration 3 with `exitReason: 'max_iterations'` and routes the best draft to blocking HITL review.

### Requirement: Hierarchical Orchestrator, Least Privilege, Fallbacks, HITL, and Observability
The Social OS orchestrator SHALL enforce a runtime Least-Privilege Tool Access Matrix (`TOOL_SCOPE_DENIED`), track `<=200`-token Task Ledger summaries, detect fan-out contradictions, run a 4-level fallback chain returning structured degraded artifacts, insert blocking HITL gates (`default_reject`), and persist `agent_trace_spans`.

#### Scenario: Unauthorized tool invocation blocked at runtime
- **WHEN** a `creative_generator` or `sanitizer` role attempts to invoke a privileged tool such as `publish_post` or `decrypt_token_in_memory`
- **THEN** the scoped tool registry rejects the call with `code: 'TOOL_SCOPE_DENIED'` and logs the denied attempt.

#### Scenario: Contradiction or irreversible publish triggers blocking HITL with fail-closed timeout
- **WHEN** parallel branches produce conflicting claims (such as IG Reel vs text-only media) or a run requests irreversible publish or spend
- **THEN** the orchestrator persists a `pending` row in `hitl_approvals` with `timeout_default = 'default_reject'`, reasoning trace, alternatives, blast radius, and confidence, and NEVER auto-publishes.

#### Scenario: Exhausted fallback chain degrades cleanly without silent failure
- **WHEN** Primary LLM, Narrowed Fallback LLM, and Deterministic fallback all fail for an agent role
- **THEN** `executeWithFallbackChain` returns a structured Level-4 Human Review Queue degraded artifact (`fallbackLevel: 4`, `requiresHumanReview: true`) and records error spans in `agent_trace_spans`.
