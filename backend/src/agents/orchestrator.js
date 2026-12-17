'use strict';

// Phase 5 Multi-Agent Social OS Core Runtime — Hierarchical Orchestrator + Fan-Out/Fan-In
// + Bounded Evaluator-Optimizer Loop + Least-Privilege Tool Access Matrix + Task Ledger
// + Contradiction Detector + 4-Level Fallback Chain + Blocking HITL Gate Engine
// + Structured Trace Span Observability.

const crypto = require('node:crypto');
const { canonicalJson, sha256Hex } = require('../crypto-signer');
const { getChannelSpec, normalizeChannelId } = require('../channels/registry');
const {
  createCircuitBreaker,
  enforceTokenBudget,
  CostBudgetTracker,
  estimateTokens,
} = require('./circuit-breaker');
const {
  extractSanitizedBrief,
  sanitizeExternalContent,
  validateStructuredOutput,
} = require('./sanitizer');
const {
  evaluateCandidate,
  runEvaluatorOptimizerLoop,
  HARD_MAX_ITERATIONS,
  DEFAULT_PASS_THRESHOLD,
} = require('./evaluator');

// Additive Phase 5 SQLite migration SQL — ready for integrator inclusion in backend/src/db.js
// and safe for standalone isolated test databases (idempotent CREATE TABLE IF NOT EXISTS).
const SOCIAL_OS_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS agent_trace_spans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trace_id TEXT NOT NULL,
  span_id TEXT NOT NULL UNIQUE,
  parent_span_id TEXT,
  workspace_id INTEGER,
  agent_id TEXT NOT NULL,
  step TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  total_cost_usd REAL NOT NULL DEFAULT 0.0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  input_hash TEXT NOT NULL DEFAULT '',
  confidence REAL,
  tools_called_json TEXT NOT NULL DEFAULT '[]',
  errors_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'ok',
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  completed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_ws ON agent_trace_spans(workspace_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_trace ON agent_trace_spans(trace_id, id);
CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_agent ON agent_trace_spans(agent_id, id DESC);

CREATE TABLE IF NOT EXISTS agent_pipeline_runs (
  id TEXT PRIMARY KEY,
  trace_id TEXT NOT NULL UNIQUE,
  workspace_id INTEGER,
  user_id INTEGER,
  request_id TEXT NOT NULL DEFAULT '',
  pipeline_type TEXT NOT NULL DEFAULT 'social_os',
  status TEXT NOT NULL DEFAULT 'running'
    CHECK (status IN ('running','completed','awaiting_hitl','degraded','halted','failed','quarantined')),
  input_hash TEXT NOT NULL DEFAULT '',
  state_json TEXT NOT NULL DEFAULT '{}',
  task_ledger_json TEXT NOT NULL DEFAULT '[]',
  contradictions_json TEXT NOT NULL DEFAULT '[]',
  degraded_branches_json TEXT NOT NULL DEFAULT '[]',
  fallback_level INTEGER NOT NULL DEFAULT 1,
  total_input_tokens INTEGER NOT NULL DEFAULT 0,
  total_output_tokens INTEGER NOT NULL DEFAULT 0,
  total_cost_usd REAL NOT NULL DEFAULT 0.0,
  total_latency_ms INTEGER NOT NULL DEFAULT 0,
  final_confidence REAL,
  final_score REAL,
  hitl_approval_id TEXT,
  error TEXT NOT NULL DEFAULT '',
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  completed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_agent_pipeline_runs_ws ON agent_pipeline_runs(workspace_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_pipeline_runs_status ON agent_pipeline_runs(workspace_id, status);

CREATE TABLE IF NOT EXISTS agent_artifacts (
  id TEXT PRIMARY KEY,
  trace_id TEXT NOT NULL,
  workspace_id INTEGER,
  agent_role TEXT NOT NULL,
  artifact_type TEXT NOT NULL,
  summary_200t TEXT NOT NULL DEFAULT '',
  content_json TEXT NOT NULL DEFAULT '{}',
  content_hash TEXT NOT NULL DEFAULT '',
  confidence REAL,
  fallback_level INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_agent_artifacts_trace ON agent_artifacts(trace_id, created_at);
CREATE INDEX IF NOT EXISTS idx_agent_artifacts_ws ON agent_artifacts(workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS copilot_threads (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER,
  user_id INTEGER,
  title TEXT NOT NULL DEFAULT 'New Copilot Thread',
  channel_scope TEXT NOT NULL DEFAULT '[]',
  provider TEXT NOT NULL DEFAULT 'ollama',
  model TEXT NOT NULL DEFAULT 'ollama/llama3.2',
  context_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_copilot_threads_ws ON copilot_threads(workspace_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_copilot_threads_user ON copilot_threads(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS copilot_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES copilot_threads(id) ON DELETE CASCADE,
  workspace_id INTEGER,
  role TEXT NOT NULL CHECK (role IN ('user','assistant','system','tool')),
  content TEXT NOT NULL DEFAULT '',
  trace_id TEXT,
  provider TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  degraded INTEGER NOT NULL DEFAULT 0 CHECK (degraded IN (0, 1)),
  pipeline_stages_json TEXT NOT NULL DEFAULT '[]',
  drafts_json TEXT NOT NULL DEFAULT '[]',
  hitl_approval_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_copilot_messages_thread ON copilot_messages(thread_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_copilot_messages_trace ON copilot_messages(trace_id);

CREATE TABLE IF NOT EXISTS hitl_approvals (
  id TEXT PRIMARY KEY,
  trace_id TEXT NOT NULL,
  workspace_id INTEGER,
  post_id INTEGER,
  gate_type TEXT NOT NULL DEFAULT 'blocking_approval'
    CHECK (gate_type IN ('blocking_approval','blocking_review','advisory_flag','adaptive_sampling')),
  action_type TEXT NOT NULL DEFAULT 'review',
  trigger_reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','changes_requested','expired_rejected')),
  decision_summary TEXT NOT NULL DEFAULT '',
  recommended_action TEXT NOT NULL DEFAULT '',
  reasoning_trace_json TEXT NOT NULL DEFAULT '{}',
  alternatives_json TEXT NOT NULL DEFAULT '[]',
  blast_radius_json TEXT NOT NULL DEFAULT '{}',
  consequence_json TEXT NOT NULL DEFAULT '{}',
  confidence REAL,
  evaluator_score REAL,
  timeout_default TEXT NOT NULL DEFAULT 'default_reject'
    CHECK (timeout_default IN ('default_reject')),
  sla_hours INTEGER NOT NULL DEFAULT 24,
  expires_at TEXT NOT NULL,
  artifact_ref TEXT,
  decided_by INTEGER,
  decided_at TEXT,
  decision_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_hitl_approvals_ws_status ON hitl_approvals(workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hitl_approvals_trace ON hitl_approvals(trace_id);
`;

// Non-negotiable verbatim invariants preserved across every pipeline hop.
const DEFAULT_HARD_CONSTRAINTS = Object.freeze([
  'no_client_data',
  'no_linkedin_personal_bot',
  'zero_unapproved_spend',
  'english_ui',
  'unknown_metrics_stay_dash',
]);

// Runtime-enforced Least-Privilege Tool Access Matrix (Section C.3).
// Each specialized role receives ONLY its explicitly permitted tools; any unauthorized call
// immediately throws TOOL_SCOPE_DENIED. Credentials/tool tokens are NEVER passed between roles.
const TOOL_ACCESS_MATRIX = Object.freeze({
  sanitizer: Object.freeze(['lint_injection', 'validate_schema']),
  orchestrator: Object.freeze([
    'read_workspace_meta',
    'write_pipeline_state',
    'write_task_ledger',
    'create_hitl_gate',
    'emit_trace_span',
  ]),
  researcher: Object.freeze([
    'ssrf_web_read',
    'read_competitors',
    'read_stats',
    'write_artifact',
  ]),
  growth_planner: Object.freeze([
    'validate_clock',
    'read_post_slots',
    'read_accounts',
    'read_stats',
    'write_artifact',
  ]),
  outreach_ads: Object.freeze([
    'read_outreach',
    'read_opt_outs',
    'read_ads_insights',
    'write_draft_proposal',
    'write_artifact',
  ]),
  media_prep: Object.freeze([
    'ssrf_video_url_read',
    'validate_media',
    'read_media_assets',
    'write_artifact',
    'enqueue_media_job',
  ]),
  creative_generator: Object.freeze([
    'read_library_items',
    'read_signatures',
    'get_platform_schema',
    'write_draft_post',
    'write_artifact',
  ]),
  policy_evaluator: Object.freeze([
    'validate_x_text',
    'validate_schema',
    'read_policy_rules',
    'lint_injection',
    'write_verdict',
  ]),
  // Deterministic Code Executor ONLY (0 LLM tokens)
  publisher: Object.freeze([
    'validate_publish_guard',
    'read_target_post',
    'read_connection',
    'write_publish_queue',
    'publish_post',
    'decrypt_token_in_memory',
  ]),
  analytics_attribution: Object.freeze([
    'read_stats',
    'read_short_links',
    'write_stats',
    'write_trust_event',
  ]),
});

const DEFAULT_AGENT_TOKEN_BUDGETS = Object.freeze({
  sanitizer: 6000,
  orchestrator: 4000,
  researcher: 8000,
  growth_planner: 4000,
  outreach_ads: 4000,
  media_prep: 5000,
  creative_generator: 6000,
  policy_evaluator: 5000,
  analytics_attribution: 4000,
});

const FALLBACK_LEVELS = Object.freeze({
  PRIMARY_LLM: 1,
  NARROWED_FALLBACK_LLM: 2,
  DETERMINISTIC_DEGRADED: 3,
  HUMAN_REVIEW_QUEUE: 4,
});

const DEFAULT_HITL_CONFIDENCE_THRESHOLD = 0.70;
const MAX_SUMMARY_TOKENS = 200;

// Keys that must NEVER leak into inter-agent SocialPipelineState (safe token-count keys excluded).
const SAFE_TOKEN_METRIC_KEYS = new Set([
  'input_tokens',
  'output_tokens',
  'total_tokens',
  'max_tokens',
  'token_budget',
  'token_count',
  'required_tokens',
  'optional_tokens',
  'summary_tokens',
  'inputTokens',
  'outputTokens',
  'totalTokens',
  'maxTokens',
  'requiredTokens',
  'optionalTokens',
]);
const SECRET_KEY_RE = /(?:secret|password|passwd|private_key|privateKey|api_key|apiKey|access_token|refresh_token|oauth_token|bearer_token|auth_token|signing_key|encryption_key|cookie|credential|nsec|authorization)/i;
const SECRET_VALUE_RE = /(?:-----BEGIN\s+(?:RSA\s+|EC\s+|OPENSSH\s+)?PRIVATE\s+KEY-----|omni_(?:live|test)_[A-Za-z0-9_-]{10,}|sk-(?:proj-)?[A-Za-z0-9_-]{18,}|ghp_[A-Za-z0-9]{18,}|Bearer\s+[A-Za-z0-9._-]{20,})/g;

function newId(prefix = 'id') {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
}

function isoNow(nowFn) {
  const ts = typeof nowFn === 'function' ? nowFn() : Date.now();
  return new Date(ts).toISOString();
}

function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function round4(n) {
  return Math.round((Number(n) || 0) * 10000) / 10000;
}

/**
 * Recursively removes secrets/credentials from inter-agent pipeline state (Zero-Secret Inter-Agent State).
 */
function stripSecretsFromState(value, depth = 0) {
  if (depth > 16 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.replace(SECRET_VALUE_RE, '[redacted-secret]');
  }
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripSecretsFromState(item, depth + 1));
  }
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (!SAFE_TOKEN_METRIC_KEYS.has(k) && SECRET_KEY_RE.test(k)) {
      continue; // Omit secret key completely from inter-agent state
    }
    clean[k] = stripSecretsFromState(v, depth + 1);
  }
  return clean;
}

/**
 * Compresses any agent summary deterministically to strictly <= 200 tokens.
 */
function compressSummaryTo200Tokens(input, maxTokens = MAX_SUMMARY_TOKENS) {
  const cap = Math.max(20, Math.min(MAX_SUMMARY_TOKENS, Number(maxTokens) || MAX_SUMMARY_TOKENS));
  let text = typeof input === 'string'
    ? input.trim()
    : (input === null || input === undefined ? '' : JSON.stringify(input));
  text = text.replace(/\s+/g, ' ').trim();
  if (!text) return '';
  if (estimateTokens(text) <= cap) return text;
  // Shrink conservatively until strictly <= cap tokens.
  let charLimit = Math.max(16, cap * 4 - 8);
  let candidate = `${text.slice(0, charLimit).trimEnd()}...`;
  while (estimateTokens(candidate) > cap && charLimit > 16) {
    charLimit = Math.floor(charLimit * 0.85);
    candidate = `${text.slice(0, charLimit).trimEnd()}...`;
  }
  return candidate;
}

/**
 * Runtime Least-Privilege Tool Access Check.
 * Throws Error with code === 'TOOL_SCOPE_DENIED' on any unauthorized role/tool pair.
 */
function assertToolAllowed(role, toolName, agentId = '') {
  const roleKey = String(role || '').trim();
  const toolKey = String(toolName || '').trim();
  const allowed = TOOL_ACCESS_MATRIX[roleKey];
  if (!allowed || !allowed.includes(toolKey)) {
    const err = new Error(
      `TOOL_SCOPE_DENIED: role "${roleKey || 'unknown'}"${agentId ? ` (${agentId})` : ''} is not permitted to invoke tool "${toolKey || 'unknown'}".`
    );
    err.code = 'TOOL_SCOPE_DENIED';
    err.role = roleKey;
    err.toolName = toolKey;
    err.agentId = agentId || roleKey;
    err.allowedTools = allowed ? [...allowed] : [];
    throw err;
  }
  return true;
}

/**
 * Creates a frozen, role-scoped tool registry bound privately to a single agent instance.
 * Every invocation is checked against TOOL_ACCESS_MATRIX and recorded in the audit log.
 */
function createScopedToolRegistry({
  role,
  agentId = '',
  handlers = {},
  onAudit = null,
  now = () => Date.now(),
} = {}) {
  const roleKey = String(role || '').trim();
  const allowed = TOOL_ACCESS_MATRIX[roleKey];
  if (!allowed) {
    const err = new Error(`TOOL_SCOPE_DENIED: unrecognized agent role "${roleKey}".`);
    err.code = 'TOOL_SCOPE_DENIED';
    err.role = roleKey;
    throw err;
  }

  const allowedSet = new Set(allowed);
  const auditLog = [];

  function listAllowedTools() {
    return [...allowedSet];
  }

  function hasTool(toolName) {
    return allowedSet.has(String(toolName || '').trim());
  }

  async function call(toolName, args = {}) {
    const t0 = now();
    const key = String(toolName || '').trim();
    if (!allowedSet.has(key)) {
      const deniedEntry = {
        tool: key,
        role: roleKey,
        agentId: agentId || roleKey,
        allowed: false,
        code: 'TOOL_SCOPE_DENIED',
        latencyMs: 0,
        timestamp: new Date(t0).toISOString(),
      };
      auditLog.push(deniedEntry);
      if (typeof onAudit === 'function') {
        try { onAudit(deniedEntry); } catch { /* ignore */ }
      }
      assertToolAllowed(roleKey, key, agentId);
    }

    const handler = handlers && typeof handlers[key] === 'function' ? handlers[key] : null;
    try {
      const result = handler ? await handler(args, { role: roleKey, agentId: agentId || roleKey }) : { ok: true, stub: true, tool: key };
      const entry = {
        tool: key,
        role: roleKey,
        agentId: agentId || roleKey,
        allowed: true,
        ok: true,
        latencyMs: Math.max(0, now() - t0),
        timestamp: new Date(t0).toISOString(),
      };
      auditLog.push(entry);
      if (typeof onAudit === 'function') {
        try { onAudit(entry); } catch { /* ignore */ }
      }
      return result;
    } catch (err) {
      const entry = {
        tool: key,
        role: roleKey,
        agentId: agentId || roleKey,
        allowed: true,
        ok: false,
        error: err.message || String(err),
        latencyMs: Math.max(0, now() - t0),
        timestamp: new Date(t0).toISOString(),
      };
      auditLog.push(entry);
      if (typeof onAudit === 'function') {
        try { onAudit(entry); } catch { /* ignore */ }
      }
      throw err;
    }
  }

  return Object.freeze({
    role: roleKey,
    agentId: agentId || roleKey,
    listAllowedTools,
    hasTool,
    call,
    getAuditLog: () => auditLog.slice(),
    getToolsCalled: () => auditLog.filter((e) => e.allowed).map((e) => e.tool),
  });
}

/**
 * Task Ledger tracking every delegated subagent, status, confidence, artifactRef,
 * fallbackLevel, and compressed summary (<= 200 tokens).
 */
function createTaskLedger(now = () => Date.now()) {
  const entries = new Map();

  function register(role, agentId) {
    const taskId = newId('task');
    const item = {
      taskId,
      role,
      agentId: agentId || `${role}_v1`,
      status: 'pending',
      confidence: null,
      summary: '',
      summaryTokens: 0,
      artifactRef: null,
      fallbackLevel: FALLBACK_LEVELS.PRIMARY_LLM,
      degraded: false,
      startedAt: new Date(now()).toISOString(),
      completedAt: null,
      error: null,
    };
    entries.set(role, item);
    return item;
  }

  function update(role, patch = {}) {
    const existing = entries.get(role) || register(role, patch.agentId);
    if (patch.summary !== undefined) {
      existing.summary = compressSummaryTo200Tokens(patch.summary, MAX_SUMMARY_TOKENS);
      existing.summaryTokens = estimateTokens(existing.summary);
    }
    if (patch.status !== undefined) existing.status = patch.status;
    if (patch.confidence !== undefined) existing.confidence = patch.confidence;
    if (patch.artifactRef !== undefined) existing.artifactRef = patch.artifactRef;
    if (patch.fallbackLevel !== undefined) existing.fallbackLevel = patch.fallbackLevel;
    if (patch.degraded !== undefined) existing.degraded = Boolean(patch.degraded);
    if (patch.error !== undefined) existing.error = patch.error;
    if (patch.completedAt !== undefined) {
      existing.completedAt = patch.completedAt;
    } else if (['completed', 'degraded', 'failed', 'skipped', 'halted'].includes(existing.status)) {
      existing.completedAt = new Date(now()).toISOString();
    }
    return existing;
  }

  function toArray() {
    return [...entries.values()].map((e) => ({ ...e }));
  }

  return {
    register,
    update,
    get: (role) => entries.get(role) || null,
    toArray,
  };
}

/**
 * Explicit Contradiction Detector across parallel fan-out branch outputs.
 * Surfaces every semantic or invariant conflict so the Orchestrator halts autonomous
 * promotion and opens a Blocking HITL Review card rather than guessing silently.
 */
function detectContradictions(branchOutputs = {}, context = {}) {
  const contradictions = [];
  const researcher = branchOutputs.researcher || null;
  const planner = branchOutputs.growth_planner || null;
  const media = branchOutputs.media_prep || null;
  const outreach = branchOutputs.outreach_ads || null;

  const targetChannels = Array.isArray(context.targetChannels)
    ? context.targetChannels.map((c) => normalizeChannelId(c) || String(c).toLowerCase())
    : [];
  const pausedChannels = new Set(
    (Array.isArray(context.pausedChannels) ? context.pausedChannels : [])
      .map((c) => normalizeChannelId(c) || String(c).toLowerCase())
  );

  // 1. Channel Format vs. Media Capability Contradiction (e.g., IG Reel / TikTok / YouTube vs text_only)
  if (planner && media) {
    const plannedChannels = Array.isArray(planner.recommendedChannels)
      ? planner.recommendedChannels
      : (planner.primaryChannel ? [planner.primaryChannel] : []);
    const plannedFormat = String(planner.format || planner.placement || '').toLowerCase();
    const mediaType = String(media.mediaType || media.media_type || '').toLowerCase();
    const hasVideo = media.hasVideo !== undefined ? Boolean(media.hasVideo) : (mediaType === 'video' || mediaType === 'reel');
    const hasVisual = media.hasVisual !== undefined
      ? Boolean(media.hasVisual)
      : (mediaType !== 'text_only' && mediaType !== 'none' && mediaType !== '');

    const requiresVideo = plannedFormat === 'reel'
      || plannedFormat === 'video'
      || plannedFormat === 'short'
      || plannedChannels.some((ch) => ['tiktok', 'tiktok_business', 'youtube'].includes(normalizeChannelId(ch) || String(ch).toLowerCase()));
    const requiresVisual = requiresVideo
      || plannedFormat === 'story'
      || plannedFormat === 'carousel'
      || plannedChannels.some((ch) => ['instagram', 'instagram_standalone', 'pinterest'].includes(normalizeChannelId(ch) || String(ch).toLowerCase()));

    if (requiresVideo && (mediaType === 'text_only' || !hasVideo)) {
      contradictions.push({
        code: 'CHANNEL_MEDIA_MISMATCH',
        agents: ['growth_planner', 'media_prep'],
        severity: 'high',
        description: `Growth Planner selected video-required channel/format (${plannedFormat || plannedChannels.join(', ')}), but Media Prep reports "${mediaType || 'no video asset'}".`,
        resolutionRequired: true,
      });
    } else if (requiresVisual && (mediaType === 'text_only' || !hasVisual)) {
      contradictions.push({
        code: 'CHANNEL_MEDIA_MISMATCH',
        agents: ['growth_planner', 'media_prep'],
        severity: 'high',
        description: `Growth Planner selected visual-required channel/format (${plannedFormat || plannedChannels.join(', ')}), but Media Prep reports "${mediaType || 'text_only'}".`,
        resolutionRequired: true,
      });
    }

    // 2. Schedule Timing vs. Media Readiness Contradiction
    if ((planner.publishImmediately === true || planner.urgency === 'immediate') && media.ready === false) {
      contradictions.push({
        code: 'SCHEDULE_READINESS_CONFLICT',
        agents: ['growth_planner', 'media_prep'],
        severity: 'medium',
        description: 'Growth Planner proposed immediate publish, but Media Prep reports assets are not ready yet.',
        resolutionRequired: true,
      });
    }
  }

  // 3. Paused or Excluded Channel Conflict
  if (planner && Array.isArray(planner.recommendedChannels)) {
    for (const ch of planner.recommendedChannels) {
      const norm = normalizeChannelId(ch) || String(ch).toLowerCase();
      if (pausedChannels.has(norm)) {
        contradictions.push({
          code: 'PAUSED_CHANNEL_CONFLICT',
          agents: ['growth_planner', 'orchestrator'],
          severity: 'high',
          description: `Growth Planner scheduled channel "${ch}", which is currently PAUSED in workspace settings.`,
          resolutionRequired: true,
        });
      }
      if (targetChannels.length > 0 && !targetChannels.includes(norm) && planner.strictChannelMatch === true) {
        contradictions.push({
          code: 'TARGET_CHANNEL_MISMATCH',
          agents: ['growth_planner', 'orchestrator'],
          severity: 'medium',
          description: `Growth Planner selected "${ch}" outside requested target_channels (${targetChannels.join(', ')}).`,
          resolutionRequired: true,
        });
      }
    }
  }

  // 4. Research Claim / Stance Contradiction with Planner or Outreach
  if (researcher) {
    const avoidList = [
      ...(Array.isArray(researcher.avoidClaims) ? researcher.avoidClaims : []),
      ...(Array.isArray(researcher.contradictedClaims) ? researcher.contradictedClaims : []),
      ...(Array.isArray(researcher.unverifiedTopics) ? researcher.unverifiedTopics : []),
    ].map((s) => String(s || '').trim().toLowerCase()).filter(Boolean);

    const compareTargets = [
      { role: 'growth_planner', obj: planner },
      { role: 'outreach_ads', obj: outreach },
    ];

    for (const { role, obj } of compareTargets) {
      if (!obj) continue;
      if (researcher.stance && obj.stance && researcher.stance !== obj.stance) {
        contradictions.push({
          code: 'STANCE_CONTRADICTION',
          agents: ['researcher', role],
          severity: 'high',
          description: `Market Research stance ("${researcher.stance}") conflicts with ${role} stance ("${obj.stance}").`,
          resolutionRequired: true,
        });
      }
      if (avoidList.length > 0) {
        const candidateBlob = JSON.stringify({
          recommendedAngle: obj.recommendedAngle,
          targetTopic: obj.targetTopic,
          claims: obj.claims,
          headline: obj.headline,
        }).toLowerCase();
        for (const forbiddenClaim of avoidList) {
          if (forbiddenClaim.length >= 4 && candidateBlob.includes(forbiddenClaim)) {
            contradictions.push({
              code: 'RESEARCH_CLAIM_CONTRADICTION',
              agents: ['researcher', role],
              severity: 'high',
              description: `${role} promoted claim/topic "${forbiddenClaim}" that Market Research flagged as unverified/avoid.`,
              resolutionRequired: true,
            });
          }
        }
      }
    }
  }

  // 5. Outreach / Ads Governance Conflict (unapproved spend, client/influencer outreach, LinkedIn personal bot)
  if (outreach) {
    const proposedSpend = Number(outreach.spendUsd ?? outreach.spend_usd ?? 0) || 0;
    if (proposedSpend > 0 || outreach.adStatus === 'active') {
      contradictions.push({
        code: 'SPEND_GOVERNANCE_CONFLICT',
        agents: ['outreach_ads', 'orchestrator'],
        severity: 'high',
        description: `Outreach & Ads agent proposed live spend ($${proposedSpend}) or active ad status, violating zero_unapproved_spend invariant (must remain paused until human approval).`,
        resolutionRequired: true,
      });
    }
    if (outreach.targetType === 'client' || outreach.targetType === 'influencer') {
      contradictions.push({
        code: 'OUTREACH_TARGET_POLICY_CONFLICT',
        agents: ['outreach_ads', 'orchestrator'],
        severity: 'high',
        description: `Outreach agent targeted "${outreach.targetType}", violating brands-only / no-client-contact rule.`,
        resolutionRequired: true,
      });
    }
  }

  return {
    hasContradictions: contradictions.length > 0,
    contradictions,
  };
}

/**
 * 4-Level Fallback Chain Executor (Section C.4):
 *   1. Primary LLM (guarded by primaryBreaker)
 *   2. Narrowed Fallback LLM (guarded by fallbackBreaker)
 *   3. Deterministic Rule/Template Degraded Mode (0 LLM tokens, $0)
 *   4. Human Review Queue (structured degraded artifact — NEVER silent failure!)
 *
 * Security/governance halts (COST_CEILING_EXCEEDED, TOOL_SCOPE_DENIED) propagate immediately.
 */
async function executeWithFallbackChain({
  role,
  agentId,
  primaryFn = null,
  fallbackFn = null,
  degradedFn = null,
  primaryBreaker = null,
  fallbackBreaker = null,
  input = {},
} = {}) {
  const errors = [];
  const fallbackPath = [];

  function isHardGovernanceError(err) {
    return Boolean(err && (
      err.code === 'COST_CEILING_EXCEEDED'
      || err.code === 'TOOL_SCOPE_DENIED'
      || err.code === 'TOKEN_BUDGET_REQUIRED_EXCEEDED'
    ));
  }

  // Level 1: Primary LLM
  if (typeof primaryFn === 'function') {
    try {
      const res = primaryBreaker
        ? await primaryBreaker.execute(() => primaryFn(input))
        : await primaryFn(input);
      if (res !== undefined && res !== null) {
        fallbackPath.push('primary_llm');
        return {
          ok: true,
          degraded: false,
          requiresHumanReview: false,
          fallbackLevel: FALLBACK_LEVELS.PRIMARY_LLM,
          fallbackPath,
          model: res.model || 'primary_llm',
          data: res.data !== undefined ? res.data : res,
          confidence: Number.isFinite(Number(res.confidence)) ? Number(res.confidence) : 0.85,
          summary: compressSummaryTo200Tokens(res.summary || res.data || res),
          usage: res.usage || { inputTokens: 0, outputTokens: 0, costUsd: 0 },
          errors,
        };
      }
      errors.push({ level: 1, stage: 'primary_llm', error: 'Primary LLM returned empty output.' });
    } catch (err) {
      if (isHardGovernanceError(err)) throw err;
      errors.push({ level: 1, stage: 'primary_llm', code: err.code || 'PRIMARY_ERROR', error: err.message || String(err) });
    }
    fallbackPath.push('primary_llm:failed');
  }

  // Level 2: Narrowed Fallback LLM
  if (typeof fallbackFn === 'function') {
    try {
      const res = fallbackBreaker
        ? await fallbackBreaker.execute(() => fallbackFn(input))
        : await fallbackFn(input);
      if (res !== undefined && res !== null) {
        fallbackPath.push('narrowed_fallback_llm');
        return {
          ok: true,
          degraded: true,
          requiresHumanReview: false,
          fallbackLevel: FALLBACK_LEVELS.NARROWED_FALLBACK_LLM,
          fallbackPath,
          model: res.model || 'narrowed_fallback_llm',
          data: res.data !== undefined ? res.data : res,
          confidence: Number.isFinite(Number(res.confidence)) ? Math.min(0.82, Number(res.confidence)) : 0.72,
          summary: compressSummaryTo200Tokens(res.summary || res.data || res),
          usage: res.usage || { inputTokens: 0, outputTokens: 0, costUsd: 0 },
          errors,
        };
      }
      errors.push({ level: 2, stage: 'narrowed_fallback_llm', error: 'Fallback LLM returned empty output.' });
    } catch (err) {
      if (isHardGovernanceError(err)) throw err;
      errors.push({ level: 2, stage: 'narrowed_fallback_llm', code: err.code || 'FALLBACK_ERROR', error: err.message || String(err) });
    }
    fallbackPath.push('narrowed_fallback_llm:failed');
  }

  // Level 3: Deterministic Rule / Template Degraded Mode ($0, zero LLM)
  if (typeof degradedFn === 'function') {
    try {
      const res = await degradedFn(input);
      if (res !== undefined && res !== null) {
        const failedUpstream = errors.length > 0;
        fallbackPath.push(failedUpstream ? 'deterministic_degraded' : 'deterministic_baseline');
        return {
          ok: true,
          degraded: failedUpstream,
          requiresHumanReview: false,
          fallbackLevel: failedUpstream ? FALLBACK_LEVELS.DETERMINISTIC_DEGRADED : FALLBACK_LEVELS.PRIMARY_LLM,
          fallbackPath,
          model: res.model || 'deterministic/template',
          data: res.data !== undefined ? res.data : res,
          confidence: Number.isFinite(Number(res.confidence))
            ? (failedUpstream ? Math.min(0.68, Number(res.confidence)) : Number(res.confidence))
            : (failedUpstream ? 0.62 : 0.78),
          summary: compressSummaryTo200Tokens(res.summary || res.data || res),
          usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
          errors,
        };
      }
      errors.push({ level: 3, stage: 'deterministic_degraded', error: 'Deterministic fallback returned empty output.' });
    } catch (err) {
      if (isHardGovernanceError(err)) throw err;
      errors.push({ level: 3, stage: 'deterministic_degraded', code: err.code || 'DEGRADED_ERROR', error: err.message || String(err) });
    }
    fallbackPath.push('deterministic_degraded:failed');
  }

  // Level 4: Human Review Queue — ALWAYS returns a structured degraded artifact, NEVER a silent void!
  fallbackPath.push('human_review_queue');
  const humanArtifact = {
    degraded: true,
    requires_human_review: true,
    role: role || 'unknown',
    agent_id: agentId || role || 'unknown',
    reason: 'All automated execution levels failed; escalated to Human Review Queue with error trace.',
    errors,
  };
  return {
    ok: false,
    degraded: true,
    requiresHumanReview: true,
    fallbackLevel: FALLBACK_LEVELS.HUMAN_REVIEW_QUEUE,
    fallbackPath,
    model: 'human_review_queue',
    data: humanArtifact,
    confidence: 0.0,
    summary: compressSummaryTo200Tokens(
      `[HUMAN_REVIEW_REQUIRED] ${role || 'agent'} failed all automated levels (${errors.map((e) => e.stage).join(' -> ')}).`
    ),
    usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
    errors,
  };
}

/**
 * Determines whether a pipeline run MUST pass through a Blocking HITL Gate (Section C.5).
 * Timeout behavior is strictly fail-closed ('default_reject') — never auto-publishes on timeout.
 */
function evaluateHitlRequirement({
  requestedAction = 'draft',
  publishMode = false,
  spendUsd = 0,
  recipientCount = 0,
  batchSize = 1,
  confidence = 1.0,
  hitlConfidenceThreshold = DEFAULT_HITL_CONFIDENCE_THRESHOLD,
  contradictions = [],
  evalLoop = null,
  evaluation = null,
  sanitized = null,
  tokenBudgetHalted = false,
  fallbackLevel = 1,
  policyExposure = false,
} = {}) {
  const triggers = [];
  let gateType = null;

  if (sanitized && sanitized.quarantined) {
    triggers.push('injection_quarantine');
    gateType = 'blocking_approval';
  }
  if (tokenBudgetHalted) {
    triggers.push('token_budget_halt');
    gateType = 'blocking_review';
  }
  if (publishMode || requestedAction === 'publish' || requestedAction === 'ready' || requestedAction === 'send_dm' || requestedAction === 'send_whatsapp') {
    triggers.push('irreversible_publish');
    gateType = 'blocking_approval';
  }
  if (Number(spendUsd) > 0) {
    triggers.push('spend');
    gateType = 'blocking_approval';
  }
  if (Number(recipientCount) > 100 || Number(batchSize) > 20) {
    triggers.push('high_blast_radius');
    gateType = 'blocking_approval';
  }
  if (policyExposure) {
    triggers.push('policy_exposure');
    gateType = 'blocking_approval';
  }
  if (Array.isArray(contradictions) && contradictions.length > 0) {
    triggers.push('contradiction');
    gateType = gateType || 'blocking_review';
  }
  if (evalLoop && evalLoop.plateauDetected) {
    triggers.push('eval_plateau');
    gateType = gateType || 'blocking_review';
  } else if (evalLoop && evalLoop.escalateToHitl && !evalLoop.passed) {
    triggers.push('eval_max_iterations');
    gateType = gateType || 'blocking_review';
  } else if (evaluation && !evaluation.pass) {
    triggers.push('eval_failed');
    gateType = gateType || 'blocking_review';
  }
  if (Number(fallbackLevel) >= FALLBACK_LEVELS.HUMAN_REVIEW_QUEUE) {
    triggers.push('degraded_human_fallback');
    gateType = gateType || 'blocking_review';
  }
  if (Number.isFinite(Number(confidence)) && Number(confidence) < hitlConfidenceThreshold) {
    triggers.push('low_confidence');
    gateType = gateType || 'blocking_review';
  }

  return {
    required: triggers.length > 0,
    gateType: gateType || 'advisory_flag',
    primaryTrigger: triggers[0] || null,
    triggers,
    timeoutDefault: 'default_reject',
    slaHours: 24,
  };
}

// ---------- Persistence Helpers (work seamlessly with SQLite db OR null in-memory mode) ----------

function persistTraceSpan(db, span) {
  if (!db) return;
  db.prepare(
    `INSERT OR REPLACE INTO agent_trace_spans (
      trace_id, span_id, parent_span_id, workspace_id, agent_id, step, model,
      input_tokens, output_tokens, total_cost_usd, latency_ms, input_hash,
      confidence, tools_called_json, errors_json, status, started_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    span.trace_id,
    span.span_id,
    span.parent_span_id || null,
    span.workspace_id ?? null,
    span.agent_id,
    String(span.step ?? ''),
    String(span.model ?? ''),
    Math.max(0, Math.round(Number(span.input_tokens) || 0)),
    Math.max(0, Math.round(Number(span.output_tokens) || 0)),
    Number(span.total_cost_usd) || 0,
    Math.max(0, Math.round(Number(span.latency_ms) || 0)),
    String(span.input_hash ?? ''),
    span.confidence === null || span.confidence === undefined ? null : Number(span.confidence),
    JSON.stringify(Array.isArray(span.tools_called) ? span.tools_called : []),
    JSON.stringify(Array.isArray(span.errors) ? span.errors : []),
    String(span.status || 'ok'),
    span.started_at,
    span.completed_at || null
  );
}

function persistArtifact(db, artifact) {
  if (!db) return;
  db.prepare(
    `INSERT OR REPLACE INTO agent_artifacts (
      id, trace_id, workspace_id, agent_role, artifact_type, summary_200t,
      content_json, content_hash, confidence, fallback_level, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    artifact.id,
    artifact.trace_id,
    artifact.workspace_id ?? null,
    artifact.agent_role,
    artifact.artifact_type,
    artifact.summary_200t,
    JSON.stringify(artifact.content ?? {}),
    artifact.content_hash,
    artifact.confidence === null || artifact.confidence === undefined ? null : Number(artifact.confidence),
    Number(artifact.fallback_level) || 1,
    artifact.created_at
  );
}

function persistPipelineRun(db, run) {
  if (!db) return;
  db.prepare(
    `INSERT OR REPLACE INTO agent_pipeline_runs (
      id, trace_id, workspace_id, user_id, request_id, pipeline_type, status,
      input_hash, state_json, task_ledger_json, contradictions_json,
      degraded_branches_json, fallback_level, total_input_tokens, total_output_tokens,
      total_cost_usd, total_latency_ms, final_confidence, final_score,
      hitl_approval_id, error, started_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    run.id,
    run.trace_id,
    run.workspace_id ?? null,
    run.user_id ?? null,
    String(run.request_id || ''),
    String(run.pipeline_type || 'social_os'),
    run.status,
    String(run.input_hash || ''),
    JSON.stringify(stripSecretsFromState(run.state || {})),
    JSON.stringify(run.task_ledger || []),
    JSON.stringify(run.contradictions || []),
    JSON.stringify(run.degraded_branches || []),
    Number(run.fallback_level) || 1,
    Math.max(0, Math.round(Number(run.total_input_tokens) || 0)),
    Math.max(0, Math.round(Number(run.total_output_tokens) || 0)),
    Number(run.total_cost_usd) || 0,
    Math.max(0, Math.round(Number(run.total_latency_ms) || 0)),
    run.final_confidence === null || run.final_confidence === undefined ? null : Number(run.final_confidence),
    run.final_score === null || run.final_score === undefined ? null : Number(run.final_score),
    run.hitl_approval_id || null,
    String(run.error || ''),
    run.started_at,
    run.completed_at || null
  );
}

function hydrateHitlRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    trace_id: row.trace_id,
    workspace_id: row.workspace_id,
    post_id: row.post_id,
    gate_type: row.gate_type,
    action_type: row.action_type,
    trigger_reason: row.trigger_reason,
    status: row.status,
    decision_summary: row.decision_summary,
    recommended_action: row.recommended_action,
    reasoning_trace: safeJsonParse(row.reasoning_trace_json, {}),
    alternatives_considered: safeJsonParse(row.alternatives_json, []),
    blast_radius: safeJsonParse(row.blast_radius_json, {}),
    consequence: safeJsonParse(row.consequence_json, {}),
    confidence: row.confidence,
    evaluator_score: row.evaluator_score,
    timeout_default: row.timeout_default,
    sla_hours: row.sla_hours,
    expires_at: row.expires_at,
    artifact_ref: row.artifact_ref,
    decided_by: row.decided_by,
    decided_at: row.decided_at,
    decision_note: row.decision_note,
    created_at: row.created_at,
  };
}

function createHitlApprovalRecord(db, {
  traceId,
  workspaceId = null,
  postId = null,
  gateType = 'blocking_approval',
  actionType = 'review',
  triggerReason = 'low_confidence',
  decisionSummary = '',
  recommendedAction = 'Review draft and approve or request changes',
  reasoningTrace = {},
  alternatives = [],
  blastRadius = {},
  consequence = {},
  confidence = null,
  evaluatorScore = null,
  slaHours = 24,
  artifactRef = null,
  now = () => Date.now(),
} = {}) {
  const createdMs = now();
  const createdAt = new Date(createdMs).toISOString();
  const hours = Math.max(1, Number(slaHours) || 24);
  const expiresAt = new Date(createdMs + hours * 3600 * 1000).toISOString();
  const record = {
    id: newId('hitl'),
    trace_id: traceId,
    workspace_id: workspaceId ?? null,
    post_id: postId ?? null,
    gate_type: gateType,
    action_type: actionType,
    trigger_reason: triggerReason,
    status: 'pending',
    decision_summary: decisionSummary || `Blocking HITL required (${triggerReason}).`,
    recommended_action: recommendedAction,
    reasoning_trace: stripSecretsFromState(reasoningTrace),
    alternatives_considered: stripSecretsFromState(alternatives),
    blast_radius: stripSecretsFromState(blastRadius),
    consequence: {
      on_approve: consequence.on_approve || 'Promotes reviewed draft to approved status for authorized execution.',
      on_reject: consequence.on_reject || 'Keeps item in draft with feedback; zero external side effects.',
      on_timeout: 'Fail-closed default_reject — expired approval is automatically rejected, never auto-published.',
    },
    confidence: confidence === null || confidence === undefined ? null : round4(confidence),
    evaluator_score: evaluatorScore === null || evaluatorScore === undefined ? null : round4(evaluatorScore),
    timeout_default: 'default_reject', // Non-negotiable fail-closed timeout default
    sla_hours: hours,
    expires_at: expiresAt,
    artifact_ref: artifactRef || null,
    decided_by: null,
    decided_at: null,
    decision_note: '',
    created_at: createdAt,
  };

  if (db) {
    db.prepare(
      `INSERT INTO hitl_approvals (
        id, trace_id, workspace_id, post_id, gate_type, action_type, trigger_reason,
        status, decision_summary, recommended_action, reasoning_trace_json,
        alternatives_json, blast_radius_json, consequence_json, confidence,
        evaluator_score, timeout_default, sla_hours, expires_at, artifact_ref, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      record.id,
      record.trace_id,
      record.workspace_id,
      record.post_id,
      record.gate_type,
      record.action_type,
      record.trigger_reason,
      record.status,
      record.decision_summary,
      record.recommended_action,
      JSON.stringify(record.reasoning_trace),
      JSON.stringify(record.alternatives_considered),
      JSON.stringify(record.blast_radius),
      JSON.stringify(record.consequence),
      record.confidence,
      record.evaluator_score,
      record.timeout_default,
      record.sla_hours,
      record.expires_at,
      record.artifact_ref,
      record.created_at
    );
  }
  return record;
}

function expireTimedOutApprovals(db, now = () => Date.now()) {
  if (!db) return { expiredCount: 0, ids: [] };
  const cutoff = new Date(now()).toISOString();
  const expired = db.prepare(
    `SELECT id FROM hitl_approvals WHERE status = 'pending' AND expires_at <= ?`
  ).all(cutoff);
  if (expired.length === 0) return { expiredCount: 0, ids: [] };
  db.prepare(
    `UPDATE hitl_approvals
     SET status = 'expired_rejected', decided_at = ?, decision_note = 'Auto-rejected on SLA timeout (default_reject).'
     WHERE status = 'pending' AND expires_at <= ?`
  ).run(cutoff, cutoff);
  return { expiredCount: expired.length, ids: expired.map((r) => r.id) };
}

function listHitlApprovals(db, { workspaceId = null, status = null, limit = 50 } = {}) {
  if (!db) return [];
  const cap = Math.max(1, Math.min(200, Number(limit) || 50));
  const clauses = [];
  const params = [];
  if (workspaceId !== null && workspaceId !== undefined) {
    clauses.push('workspace_id = ?');
    params.push(workspaceId);
  }
  if (status) {
    clauses.push('status = ?');
    params.push(String(status));
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(
    `SELECT * FROM hitl_approvals ${where} ORDER BY created_at DESC LIMIT ?`
  ).all(...params, cap);
  return rows.map(hydrateHitlRow);
}

function decideHitlApproval(db, { approvalId, decision, decidedBy = null, note = '', now = () => Date.now() } = {}) {
  if (!db) {
    throw new Error('Database instance is required to persist HITL decision.');
  }
  const row = db.prepare('SELECT * FROM hitl_approvals WHERE id = ?').get(approvalId);
  if (!row) {
    const err = new Error(`HITL approval "${approvalId}" not found.`);
    err.code = 'HITL_NOT_FOUND';
    throw err;
  }
  if (row.status !== 'pending') {
    const err = new Error(`HITL approval "${approvalId}" is already finalized (${row.status}).`);
    err.code = 'HITL_ALREADY_DECIDED';
    throw err;
  }
  const nowIso = new Date(now()).toISOString();
  if (row.expires_at && row.expires_at <= nowIso) {
    db.prepare(
      `UPDATE hitl_approvals SET status = 'expired_rejected', decided_at = ?, decision_note = 'Expired before decision (default_reject).' WHERE id = ?`
    ).run(nowIso, approvalId);
    const err = new Error(`HITL approval "${approvalId}" expired and was fail-closed rejected (default_reject).`);
    err.code = 'HITL_EXPIRED_REJECTED';
    throw err;
  }

  const normDecision = String(decision || '').trim().toLowerCase();
  let nextStatus;
  let postStatus;
  if (normDecision === 'approve' || normDecision === 'approved') {
    nextStatus = 'approved';
    postStatus = 'ready';
  } else if (normDecision === 'changes_requested' || normDecision === 'request_changes') {
    nextStatus = 'changes_requested';
    postStatus = 'draft';
  } else if (normDecision === 'reject' || normDecision === 'rejected') {
    nextStatus = 'rejected';
    postStatus = 'draft';
  } else {
    const err = new Error(`Invalid HITL decision "${decision}". Expected approve, reject, or changes_requested.`);
    err.code = 'INVALID_HITL_DECISION';
    throw err;
  }

  db.prepare(
    `UPDATE hitl_approvals SET status = ?, decided_by = ?, decided_at = ?, decision_note = ? WHERE id = ?`
  ).run(nextStatus, decidedBy ?? null, nowIso, String(note || '').slice(0, 1000), approvalId);

  const updated = hydrateHitlRow(db.prepare('SELECT * FROM hitl_approvals WHERE id = ?').get(approvalId));
  return { approval: updated, post_status: postStatus };
}

function getRun(db, traceId) {
  if (!db) return null;
  const runRow = db.prepare('SELECT * FROM agent_pipeline_runs WHERE trace_id = ?').get(traceId);
  if (!runRow) return null;
  const spans = db.prepare('SELECT * FROM agent_trace_spans WHERE trace_id = ? ORDER BY id ASC').all(traceId).map((s) => ({
    ...s,
    tools_called: safeJsonParse(s.tools_called_json, []),
    errors: safeJsonParse(s.errors_json, []),
  }));
  const artifacts = db.prepare('SELECT * FROM agent_artifacts WHERE trace_id = ? ORDER BY created_at ASC').all(traceId).map((a) => ({
    ...a,
    content: safeJsonParse(a.content_json, {}),
  }));
  const approvals = db.prepare('SELECT * FROM hitl_approvals WHERE trace_id = ? ORDER BY created_at ASC').all(traceId).map(hydrateHitlRow);
  return {
    run: {
      ...runRow,
      state: safeJsonParse(runRow.state_json, {}),
      task_ledger: safeJsonParse(runRow.task_ledger_json, []),
      contradictions: safeJsonParse(runRow.contradictions_json, []),
      degraded_branches: safeJsonParse(runRow.degraded_branches_json, []),
    },
    spans,
    artifacts,
    approvals,
  };
}

function listRuns(db, { workspaceId = null, status = null, limit = 30 } = {}) {
  if (!db) return [];
  const cap = Math.max(1, Math.min(200, Number(limit) || 30));
  const clauses = [];
  const params = [];
  if (workspaceId !== null && workspaceId !== undefined) {
    clauses.push('workspace_id = ?');
    params.push(workspaceId);
  }
  if (status) {
    clauses.push('status = ?');
    params.push(String(status));
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(
    `SELECT * FROM agent_pipeline_runs ${where} ORDER BY started_at DESC LIMIT ?`
  ).all(...params, cap).map((r) => ({
    ...r,
    state: safeJsonParse(r.state_json, {}),
    task_ledger: safeJsonParse(r.task_ledger_json, []),
    contradictions: safeJsonParse(r.contradictions_json, []),
    degraded_branches: safeJsonParse(r.degraded_branches_json, []),
  }));
}

// ---------- Deterministic Built-In Agent Defaults (Zero-Cost Level-3 Safe Baseline) ----------

function defaultDeterministicResearch(ctx) {
  const topic = ctx.sanitizedBrief?.topic || 'Social content update';
  const facts = Array.isArray(ctx.sanitizedBrief?.key_facts) ? ctx.sanitizedBrief.key_facts : [];
  return {
    model: 'deterministic/rule',
    confidence: 0.78,
    summary: `Synthesized ${facts.length || 1} verified angle(s) for "${topic.slice(0, 80)}" with unknown metrics kept as dash.`,
    data: {
      topic,
      angles: facts.length ? facts.slice(0, 3) : [topic],
      competitorNotes: [],
      unknownMetricsPlaceholder: '—',
      stance: 'inform',
      avoidClaims: [],
    },
  };
}

function defaultDeterministicGrowthPlan(ctx) {
  const channels = Array.isArray(ctx.targetChannels) && ctx.targetChannels.length > 0
    ? ctx.targetChannels
    : ['bluesky'];
  const primary = channels[0];
  const spec = getChannelSpec(primary);
  return {
    model: 'deterministic/rule',
    confidence: 0.80,
    summary: `Scheduled ${channels.join(', ')} using channel best-time slot ${spec?.bestTime || '10:00'} UTC.`,
    data: {
      primaryChannel: primary,
      recommendedChannels: channels,
      bestTime: spec?.bestTime || '10:00',
      timezone: ctx.timezone || 'UTC',
      format: 'standard',
      publishImmediately: false,
      utm: { utm_source: normalizeChannelId(primary) || primary, utm_medium: 'social' },
    },
  };
}

function defaultDeterministicMediaPrep(ctx) {
  const hasAttachments = Array.isArray(ctx.mediaAssets) && ctx.mediaAssets.length > 0;
  return {
    model: 'deterministic/rule',
    confidence: 0.78,
    summary: hasAttachments
      ? `Prepared ${ctx.mediaAssets.length} existing media asset(s) with alt-text guidance.`
      : 'No media attached; prepared text-only format plan.',
    data: {
      mediaType: hasAttachments ? 'image' : 'text_only',
      hasVisual: hasAttachments,
      hasVideo: false,
      ready: true,
      altTexts: hasAttachments ? ['Product update visual'] : [],
      threadRecommended: (ctx.sanitizedBrief?.summary || '').length > 260,
    },
  };
}

function defaultDeterministicOutreach(ctx) {
  const topic = ctx.sanitizedBrief?.topic || 'brand partnership';
  return {
    model: 'deterministic/rule',
    confidence: 0.72,
    summary: `Drafted paused brands-only English proposal for "${topic.slice(0, 60)}" (zero spend).`,
    data: {
      targetType: 'brand',
      language: 'en',
      adStatus: 'paused',
      spendUsd: 0,
      proposalNote: `Paused proposal draft for brands only regarding: ${topic}`,
    },
  };
}

function defaultDeterministicCreative(ctx) {
  const channels = Array.isArray(ctx.targetChannels) && ctx.targetChannels.length > 0
    ? ctx.targetChannels
    : ['bluesky'];
  const primary = channels[0];
  const spec = getChannelSpec(primary);
  const maxChars = spec?.maxChars || 280;
  const baseTopic = String(ctx.sanitizedBrief?.topic || 'Product update').trim();
  const baseFact = Array.isArray(ctx.sanitizedBrief?.key_facts) && ctx.sanitizedBrief.key_facts[1]
    ? ` ${ctx.sanitizedBrief.key_facts[1]}`
    : '';
  let text = `${baseTopic}${baseFact}`.replace(/\s+/g, ' ').trim();
  if (text.length < 18) {
    text = `${text} — clear, verified update ready for review.`;
  }
  // If feedback asked to shorten, trim conservatively to fit platform limit.
  if (text.length > maxChars) {
    text = `${text.slice(0, Math.max(12, maxChars - 3)).trimEnd()}...`;
  }
  return {
    model: 'deterministic/template',
    confidence: 0.76,
    data: {
      platform: primary,
      text,
      status: 'draft', // Creative generator NEVER self-approves 'ready' or 'posted'!
      thread_items: [],
      alt_texts: Array.isArray(ctx.mediaPlan?.altTexts) ? ctx.mediaPlan.altTexts : [],
      platform_meta: {},
      utm: ctx.schedulePlan?.utm || {},
      confidence: 0.76,
    },
  };
}

/**
 * Factory creating the Multi-Agent Social OS Hierarchical Orchestrator.
 * Implements Section C Topology:
 *   Step 1: Content Sanitizer (Injection Firewall, strict JSON extract)
 *   Step 2: Token Budget Governance & Cost Ceiling Initialization
 *   Step 3: Parallel Fan-Out (Researcher, Growth Planner, Media Prep, optional Outreach/Ads; width <= 4)
 *   Step 4: Fan-In Synthesizer & Explicit Contradiction Detector
 *   Step 5: Bounded Evaluator-Optimizer Loop (Creative Generator <-> Independent Policy Evaluator, max 3 iters + plateau exit)
 *   Step 6: HITL Gate Engine (Blocking Approval Gate with default_reject on publish/spend/low-conf/contradiction/plateau/quarantine)
 */
function createSocialOsOrchestrator({
  db = null,
  llmRouter = null,
  costCeilingUsd = 0.15,
  maxEvalIterations = HARD_MAX_ITERATIONS,
  evalPassThreshold = DEFAULT_PASS_THRESHOLD,
  hitlConfidenceThreshold = DEFAULT_HITL_CONFIDENCE_THRESHOLD,
  circuitBreakerOptions = {},
  agents = {},
  toolHandlers = {},
  tokenBudgets = {},
  now = () => Date.now(),
} = {}) {
  const breakers = {
    primary_llm: createCircuitBreaker({ name: 'primary_llm', now, ...circuitBreakerOptions }),
    fallback_llm: createCircuitBreaker({ name: 'fallback_llm', now, ...circuitBreakerOptions }),
    researcher: createCircuitBreaker({ name: 'researcher', now, ...circuitBreakerOptions }),
    growth_planner: createCircuitBreaker({ name: 'growth_planner', now, ...circuitBreakerOptions }),
    media_prep: createCircuitBreaker({ name: 'media_prep', now, ...circuitBreakerOptions }),
    outreach_ads: createCircuitBreaker({ name: 'outreach_ads', now, ...circuitBreakerOptions }),
    creative_generator: createCircuitBreaker({ name: 'creative_generator', now, ...circuitBreakerOptions }),
  };

  function resolveBudget(role) {
    return Number(tokenBudgets[role] ?? DEFAULT_AGENT_TOKEN_BUDGETS[role] ?? 4000);
  }

  function makeRoleTools(role, agentId, onAudit) {
    return createScopedToolRegistry({
      role,
      agentId,
      handlers: toolHandlers,
      onAudit,
      now,
    });
  }

  /**
   * Direct least-privilege tool invocation helper (useful for subagents & security tests).
   */
  async function invokeRoleTool(role, toolName, args = {}, { agentId = '' } = {}) {
    const tools = makeRoleTools(role, agentId || `${role}_v1`);
    return tools.call(toolName, args);
  }

  async function runPipeline(request = {}) {
    const runStartMs = now();
    const traceId = String(request.traceId || crypto.randomUUID());
    const runId = newId('run');
    const workspaceId = request.workspaceId ?? null;
    const userId = request.userId ?? null;
    const requestId = String(request.requestId || '');
    const targetChannels = Array.isArray(request.targetChannels) && request.targetChannels.length > 0
      ? request.targetChannels.map((c) => String(c))
      : ['bluesky'];
    const hardConstraints = Array.isArray(request.hardConstraints) && request.hardConstraints.length > 0
      ? [...new Set([...DEFAULT_HARD_CONSTRAINTS, ...request.hardConstraints])]
      : [...DEFAULT_HARD_CONSTRAINTS];
    const requestedAction = String(request.requestedAction || 'draft');
    const publishMode = Boolean(request.publishMode || requestedAction === 'publish' || requestedAction === 'ready');
    const spendUsd = Math.max(0, Number(request.spendUsd) || 0);
    const recipientCount = Math.max(0, Number(request.recipientCount) || 0);
    const batchSize = Math.max(1, Number(request.batchSize) || 1);

    const rawText = typeof request.rawInput === 'string'
      ? request.rawInput
      : (typeof request.brief === 'string' ? request.brief : JSON.stringify(request.brief || ''));
    const inputHash = `sha256:${sha256Hex(rawText)}`;

    const effectiveCeiling = request.costCeilingUsd !== undefined
      ? Number(request.costCeilingUsd)
      : costCeilingUsd;
    const costTracker = new CostBudgetTracker({
      hardCeilingUsd: effectiveCeiling,
      onCeilingExceeded: () => {
        breakers.primary_llm.trip('cost_ceiling_exceeded');
      },
    });

    const spans = [];
    const artifacts = [];
    const taskLedger = createTaskLedger(now);
    const degradedBranches = [];
    const rootSpanId = newId('span');
    let highestFallbackLevel = FALLBACK_LEVELS.PRIMARY_LLM;

    function recordSpan({
      spanId = newId('span'),
      parentSpanId = rootSpanId,
      agentId,
      step,
      model = 'deterministic/rule',
      inputTokens = 0,
      outputTokens = 0,
      costUsd = null,
      latencyMs = 0,
      spanInputHash = '',
      confidence = null,
      toolsCalled = [],
      errors = [],
      status = 'success',
      startedAt = isoNow(now),
      completedAt = isoNow(now),
      enforceCost = true,
    }) {
      let spanCost = 0;
      if (enforceCost) {
        const res = costTracker.recordSpan({
          spanId,
          agentId,
          model,
          inputTokens,
          outputTokens,
          costUsd,
          throwOnExceed: true,
        });
        spanCost = res.spanCostUsd;
      } else {
        const res = costTracker.recordSpan({
          spanId,
          agentId,
          model,
          inputTokens,
          outputTokens,
          costUsd,
          throwOnExceed: false,
        });
        spanCost = res.spanCostUsd;
      }

      const span = {
        trace_id: traceId,
        span_id: spanId,
        parent_span_id: parentSpanId,
        request_id: requestId,
        workspace_id: workspaceId,
        agent_id: agentId,
        step,
        model,
        input_tokens: Math.max(0, Math.round(Number(inputTokens) || 0)),
        output_tokens: Math.max(0, Math.round(Number(outputTokens) || 0)),
        total_cost_usd: spanCost,
        latency_ms: Math.max(0, Math.round(Number(latencyMs) || 0)),
        input_hash: spanInputHash || inputHash,
        confidence: confidence === null || confidence === undefined ? null : round4(confidence),
        tools_called: Array.isArray(toolsCalled) ? toolsCalled : [],
        errors: Array.isArray(errors) ? errors : [],
        status,
        started_at: startedAt,
        completed_at: completedAt,
      };
      spans.push(span);
      persistTraceSpan(db, span);
      return span;
    }

    function storeArtifact({ role, type, content, summary, confidence = null, fallbackLevel = 1 }) {
      const cleanContent = stripSecretsFromState(content);
      const art = {
        id: newId('art'),
        trace_id: traceId,
        workspace_id: workspaceId,
        agent_role: role,
        artifact_type: type,
        summary_200t: compressSummaryTo200Tokens(summary || cleanContent, MAX_SUMMARY_TOKENS),
        content: cleanContent,
        content_hash: `sha256:${sha256Hex(canonicalJson(cleanContent))}`,
        confidence: confidence === null || confidence === undefined ? null : round4(confidence),
        fallback_level: fallbackLevel,
        created_at: isoNow(now),
      };
      artifacts.push(art);
      persistArtifact(db, art);
      return art;
    }

    // Build platform limits invariant map
    const platformLimits = {};
    for (const ch of targetChannels) {
      const spec = getChannelSpec(ch);
      platformLimits[ch] = spec ? spec.maxChars : 2200;
    }

    // Initial SocialPipelineState (verbatim invariants + zero secrets!)
    const pipelineState = stripSecretsFromState({
      trace_id: traceId,
      workspace_id: workspaceId,
      delegation_chain_ref: request.delegationChainRef || null,
      target_channels: targetChannels,
      platform_limits: platformLimits,
      hard_constraints: hardConstraints,
      current_step: '1_sanitizer',
      status: 'running',
      agent_outputs: {},
    });

    persistPipelineRun(db, {
      id: runId,
      trace_id: traceId,
      workspace_id: workspaceId,
      user_id: userId,
      request_id: requestId,
      pipeline_type: request.pipelineType || 'social_os',
      status: 'running',
      input_hash: inputHash,
      state: pipelineState,
      started_at: new Date(runStartMs).toISOString(),
    });

    // Helper to finalize and persist run cleanly on any exit path.
    function finalizeRun({
      status,
      sanitized = null,
      contradictions = [],
      draft = null,
      evaluation = null,
      evalLoop = null,
      hitl = null,
      haltedReason = null,
      error = '',
    }) {
      const totalLatencyMs = Math.max(0, now() - runStartMs);
      const costSummary = costTracker.getSummary();
      const finalConfidence = evaluation?.confidence ?? (draft?.confidence ?? (sanitized?.quarantined ? 0 : 0.5));
      const finalScore = evaluation?.score ?? null;

      pipelineState.status = status;
      pipelineState.current_step = 'completed';

      // Emit root orchestrator summary span (non-throwing on cost so trace is always recorded)
      recordSpan({
        spanId: rootSpanId,
        parentSpanId: null,
        agentId: 'social_os_orchestrator_v1',
        step: '0_orchestrator',
        model: 'orchestrator/hierarchical',
        inputTokens: 0,
        outputTokens: 0,
        costUsd: 0,
        latencyMs: totalLatencyMs,
        spanInputHash: inputHash,
        confidence: finalConfidence,
        toolsCalled: ['write_pipeline_state', 'write_task_ledger', ...(hitl?.required ? ['create_hitl_gate'] : [])],
        errors: error ? [error] : [],
        status,
        startedAt: new Date(runStartMs).toISOString(),
        completedAt: isoNow(now),
        enforceCost: false,
      });

      persistPipelineRun(db, {
        id: runId,
        trace_id: traceId,
        workspace_id: workspaceId,
        user_id: userId,
        request_id: requestId,
        pipeline_type: request.pipelineType || 'social_os',
        status,
        input_hash: inputHash,
        state: pipelineState,
        task_ledger: taskLedger.toArray(),
        contradictions,
        degraded_branches: degradedBranches,
        fallback_level: highestFallbackLevel,
        total_input_tokens: costSummary.totalInputTokens,
        total_output_tokens: costSummary.totalOutputTokens,
        total_cost_usd: costSummary.totalCostUsd,
        total_latency_ms: totalLatencyMs,
        final_confidence: finalConfidence,
        final_score: finalScore,
        hitl_approval_id: hitl?.approvalId || null,
        error,
        started_at: new Date(runStartMs).toISOString(),
        completed_at: isoNow(now),
      });

      return {
        ok: status !== 'failed' && status !== 'halted' && status !== 'quarantined',
        traceId,
        runId,
        status,
        sanitized,
        taskLedger: taskLedger.toArray(),
        contradictions,
        degradedBranches: degradedBranches.slice(),
        draft,
        drafts: draft ? [draft] : [],
        evaluation,
        evalLoop,
        hitl: hitl || { required: false, approvalId: null, gateType: null, triggerReason: null, timeoutDefault: 'default_reject', record: null },
        costSummary,
        spans,
        artifacts,
        fallbackLevel: highestFallbackLevel,
        haltedReason,
        error: error || null,
      };
    }

    try {
      // ===================== STEP 1: CONTENT SANITIZER AGENT =====================
      const sanStart = now();
      const sanTools = makeRoleTools('sanitizer', 'content_sanitizer_v1');
      taskLedger.register('sanitizer', 'content_sanitizer_v1');
      await sanTools.call('lint_injection', { source: request.source || 'user_brief' });

      const sanitized = extractSanitizedBrief(rawText, { source: request.source || 'user_brief' });
      const sanArt = storeArtifact({
        role: 'sanitizer',
        type: 'sanitized_brief',
        content: sanitized.brief,
        summary: sanitized.quarantined
          ? `QUARANTINED untrusted input (${sanitized.flags.map((f) => f.code).join(', ')})`
          : `Sanitized brief: ${sanitized.brief.topic}`,
        confidence: sanitized.quarantined ? 0.98 : 0.95,
      });

      taskLedger.update('sanitizer', {
        status: sanitized.quarantined ? 'halted' : 'completed',
        confidence: sanitized.quarantined ? 0.98 : 0.95,
        summary: sanArt.summary_200t,
        artifactRef: sanArt.id,
      });

      recordSpan({
        agentId: 'content_sanitizer_v1',
        step: '1_sanitizer',
        model: 'deterministic/sanitizer',
        inputTokens: estimateTokens(rawText),
        outputTokens: estimateTokens(sanitized.brief),
        costUsd: 0,
        latencyMs: now() - sanStart,
        spanInputHash: sanitized.inputHash,
        confidence: 0.98,
        toolsCalled: sanTools.getToolsCalled(),
        errors: sanitized.quarantined ? [sanitized.trustWarning] : [],
        status: sanitized.quarantined ? 'quarantined' : 'success',
        startedAt: new Date(sanStart).toISOString(),
        completedAt: isoNow(now),
      });

      pipelineState.agent_outputs.sanitizer = {
        artifact_ref: sanArt.id,
        summary: sanArt.summary_200t,
        quarantined: sanitized.quarantined,
        flags: sanitized.flags,
      };

      // FAIL-CLOSED QUARANTINE on hostile prompt-injection detection!
      if (sanitized.quarantined) {
        const hitlRecord = createHitlApprovalRecord(db, {
          traceId,
          workspaceId,
          gateType: 'blocking_approval',
          actionType: requestedAction,
          triggerReason: 'injection_quarantine',
          decisionSummary: sanitized.trustWarning || 'Hostile prompt-injection detected; payload quarantined.',
          recommendedAction: 'Reject or manually inspect quarantined external content before any generation.',
          reasoningTrace: {
            trace_id: traceId,
            step: '1_sanitizer',
            flags: sanitized.flags,
            risk_score: sanitized.riskScore,
          },
          alternatives: [{ option: 'quarantine_and_halt', chosen: true }],
          blastRadius: { platforms: targetChannels, spend_usd: 0, irreversible: false },
          confidence: 0,
          evaluatorScore: 0,
          artifactRef: sanArt.id,
          now,
        });
        return finalizeRun({
          status: 'quarantined',
          sanitized,
          hitl: {
            required: true,
            approvalId: hitlRecord.id,
            gateType: hitlRecord.gate_type,
            triggerReason: hitlRecord.trigger_reason,
            timeoutDefault: hitlRecord.timeout_default,
            record: hitlRecord,
          },
          haltedReason: 'INJECTION_QUARANTINED',
          error: sanitized.trustWarning || 'Input quarantined due to prompt injection.',
        });
      }

      // ===================== STEP 2: TOKEN BUDGET GOVERNANCE =====================
      pipelineState.current_step = '2_token_budget';
      const requiredFields = stripSecretsFromState({
        trace_id: traceId,
        workspace_id: workspaceId,
        delegation_chain_ref: request.delegationChainRef || null,
        target_channels: targetChannels,
        platform_limits: platformLimits,
        hard_constraints: hardConstraints,
        sanitized_brief: sanitized.brief,
      });
      const optionalContext = stripSecretsFromState(request.optionalContext || {});
      const orchestratorBudget = request.maxTokens || resolveBudget('orchestrator');

      const budgetCheck = await enforceTokenBudget({
        requiredFields,
        optionalContext,
        maxTokens: orchestratorBudget,
        compressFn: request.compressFn || null,
      });

      if (budgetCheck.halted) {
        const hitlRecord = createHitlApprovalRecord(db, {
          traceId,
          workspaceId,
          gateType: 'blocking_review',
          actionType: requestedAction,
          triggerReason: 'token_budget_halt',
          decisionSummary: budgetCheck.reason,
          recommendedAction: 'Reduce required input scope or split into separate pipeline runs; required invariants were preserved verbatim without silent truncation.',
          reasoningTrace: {
            trace_id: traceId,
            step: '2_token_budget',
            required_tokens: budgetCheck.requiredTokens,
            max_tokens: budgetCheck.maxTokens,
            overflow_tokens: budgetCheck.overflowTokens,
          },
          alternatives: [{ option: 'halt_and_escalate', chosen: true }],
          blastRadius: { platforms: targetChannels, spend_usd: spendUsd, irreversible: publishMode },
          confidence: 0,
          evaluatorScore: null,
          artifactRef: sanArt.id,
          now,
        });
        return finalizeRun({
          status: 'halted',
          sanitized,
          hitl: {
            required: true,
            approvalId: hitlRecord.id,
            gateType: hitlRecord.gate_type,
            triggerReason: hitlRecord.trigger_reason,
            timeoutDefault: hitlRecord.timeout_default,
            record: hitlRecord,
          },
          haltedReason: 'TOKEN_BUDGET_REQUIRED_EXCEEDED',
          error: budgetCheck.reason,
        });
      }

      // ===================== STEP 3: PARALLEL FAN-OUT (WIDTH <= 4) =====================
      pipelineState.current_step = '3_fan_out';

      const branchDefs = [
        {
          role: 'researcher',
          agentId: 'market_research_v1',
          step: '3A_researcher',
          artifactType: 'research_report',
          defaultDegraded: defaultDeterministicResearch,
        },
        {
          role: 'growth_planner',
          agentId: 'growth_planner_v1',
          step: '3B_growth_planner',
          artifactType: 'schedule_plan',
          defaultDegraded: defaultDeterministicGrowthPlan,
        },
        {
          role: 'media_prep',
          agentId: 'media_prep_v1',
          step: '3D_media_prep',
          artifactType: 'media_plan',
          defaultDegraded: defaultDeterministicMediaPrep,
        },
      ];

      if (request.includeOutreach || agents.outreach_ads) {
        branchDefs.push({
          role: 'outreach_ads',
          agentId: 'outreach_ads_v1',
          step: '3C_outreach_ads',
          artifactType: 'outreach_proposal',
          defaultDegraded: defaultDeterministicOutreach,
        });
      }

      const sharedBranchInput = stripSecretsFromState({
        traceId,
        workspaceId,
        targetChannels,
        platformLimits,
        hardConstraints,
        sanitizedBrief: sanitized.brief,
        optionalContext: budgetCheck.optionalContext,
        mediaAssets: Array.isArray(request.mediaAssets) ? request.mediaAssets : [],
        timezone: request.timezone || 'UTC',
      });

      const branchResults = await Promise.all(
        branchDefs.map(async (def) => {
          const bStart = now();
          taskLedger.register(def.role, def.agentId);
          const roleTools = makeRoleTools(def.role, def.agentId);
          const agentCfg = agents[def.role] || {};

          const primaryFn = typeof agentCfg === 'function'
            ? (inp) => agentCfg(inp, { tools: roleTools, role: def.role, agentId: def.agentId, tier: 'primary' })
            : (typeof agentCfg.primary === 'function'
              ? (inp) => agentCfg.primary(inp, { tools: roleTools, role: def.role, agentId: def.agentId, tier: 'primary' })
              : (llmRouter && typeof llmRouter.generate === 'function'
                ? async (inp) => {
                    const out = await llmRouter.generate({
                      role: def.role,
                      tier: 'primary',
                      prompt: JSON.stringify({ role: def.role, brief: inp.sanitizedBrief, channels: inp.targetChannels }),
                      maxTokens: resolveBudget(def.role),
                    });
                    return {
                      model: out.model || 'primary_llm',
                      data: out.json || out.data || def.defaultDegraded(inp).data,
                      summary: out.summary || out.text || '',
                      confidence: out.confidence ?? 0.84,
                      usage: out.usage || { inputTokens: estimateTokens(inp), outputTokens: estimateTokens(out.text || ''), costUsd: out.costUsd },
                    };
                  }
                : null));

          const fallbackFn = typeof agentCfg.fallback === 'function'
            ? (inp) => agentCfg.fallback(inp, { tools: roleTools, role: def.role, agentId: def.agentId, tier: 'fallback' })
            : (llmRouter && typeof llmRouter.generate === 'function'
              ? async (inp) => {
                  const out = await llmRouter.generate({
                    role: def.role,
                    tier: 'fallback',
                    prompt: JSON.stringify({ role: def.role, topic: inp.sanitizedBrief.topic }),
                    maxTokens: Math.floor(resolveBudget(def.role) / 2),
                  });
                  return {
                    model: out.model || 'narrowed_fallback_llm',
                    data: out.json || out.data || def.defaultDegraded(inp).data,
                    summary: out.summary || out.text || '',
                    confidence: out.confidence ?? 0.72,
                    usage: out.usage || { inputTokens: estimateTokens(inp.sanitizedBrief.topic), outputTokens: estimateTokens(out.text || ''), costUsd: out.costUsd },
                  };
                }
              : null);

          const degradedFn = agentCfg.degraded === null
            ? null
            : (typeof agentCfg.degraded === 'function'
              ? (inp) => agentCfg.degraded(inp, { tools: roleTools, role: def.role, agentId: def.agentId, tier: 'degraded' })
              : def.defaultDegraded);

          const chainRes = await executeWithFallbackChain({
            role: def.role,
            agentId: def.agentId,
            primaryFn,
            fallbackFn,
            degradedFn,
            primaryBreaker: breakers[def.role] || breakers.primary_llm,
            fallbackBreaker: breakers.fallback_llm,
            input: sharedBranchInput,
          });

          if (chainRes.fallbackLevel > highestFallbackLevel) {
            highestFallbackLevel = chainRes.fallbackLevel;
          }
          if (chainRes.degraded) {
            degradedBranches.push({
              role: def.role,
              fallbackLevel: chainRes.fallbackLevel,
              fallbackPath: chainRes.fallbackPath,
              errors: chainRes.errors,
            });
          }

          await roleTools.call('write_artifact', { artifactType: def.artifactType });

          const art = storeArtifact({
            role: def.role,
            type: chainRes.requiresHumanReview ? 'degraded_artifact' : def.artifactType,
            content: chainRes.data,
            summary: chainRes.summary,
            confidence: chainRes.confidence,
            fallbackLevel: chainRes.fallbackLevel,
          });

          const branchStatus = chainRes.requiresHumanReview
            ? 'failed'
            : (chainRes.degraded ? 'degraded' : 'completed');

          taskLedger.update(def.role, {
            status: branchStatus,
            confidence: chainRes.confidence,
            summary: art.summary_200t,
            artifactRef: art.id,
            fallbackLevel: chainRes.fallbackLevel,
            degraded: chainRes.degraded,
            error: chainRes.errors.length ? chainRes.errors.map((e) => e.error).join('; ') : null,
          });

          recordSpan({
            agentId: def.agentId,
            step: def.step,
            model: chainRes.model,
            inputTokens: chainRes.usage?.inputTokens ?? estimateTokens(sharedBranchInput),
            outputTokens: chainRes.usage?.outputTokens ?? estimateTokens(chainRes.data),
            costUsd: chainRes.usage?.costUsd,
            latencyMs: now() - bStart,
            spanInputHash: `sha256:${sha256Hex(canonicalJson(sharedBranchInput))}`,
            confidence: chainRes.confidence,
            toolsCalled: roleTools.getToolsCalled(),
            errors: chainRes.errors,
            status: branchStatus === 'failed' ? 'escalated' : (chainRes.degraded ? 'partial' : 'success'),
            startedAt: new Date(bStart).toISOString(),
            completedAt: isoNow(now),
          });

          pipelineState.agent_outputs[def.role] = {
            artifact_ref: art.id,
            summary: art.summary_200t,
            confidence: chainRes.confidence,
            fallback_level: chainRes.fallbackLevel,
            degraded: chainRes.degraded,
          };

          return { role: def.role, result: chainRes, artifact: art };
        })
      );

      // ===================== STEP 4: FAN-IN SYNTHESIS & CONTRADICTION CHECK =====================
      pipelineState.current_step = '4_synthesis_contradiction_check';
      const branchOutputs = {};
      for (const br of branchResults) {
        branchOutputs[br.role] = br.result.data;
      }

      const contradictionReport = detectContradictions(branchOutputs, {
        targetChannels,
        pausedChannels: request.pausedChannels || [],
      });

      const synthesisBrief = stripSecretsFromState({
        trace_id: traceId,
        target_channels: targetChannels,
        platform_limits: platformLimits,
        hard_constraints: hardConstraints,
        sanitized_brief: sanitized.brief,
        summaries: Object.fromEntries(
          branchResults.map((br) => [br.role, br.artifact.summary_200t])
        ),
        research: branchOutputs.researcher || null,
        schedulePlan: branchOutputs.growth_planner || null,
        mediaPlan: branchOutputs.media_prep || null,
        outreachProposal: branchOutputs.outreach_ads || null,
        degradedBranches,
        contradictions: contradictionReport.contradictions,
      });

      // ===================== STEP 5: BOUNDED EVALUATOR-OPTIMIZER LOOP =====================
      pipelineState.current_step = '5_eval_opt_loop';
      const creativeCfg = agents.creative_generator || {};
      const evalCfg = agents.policy_evaluator || {};
      const primaryPlatform = targetChannels[0] || 'bluesky';

      taskLedger.register('creative_generator', 'creative_studio_v1');
      taskLedger.register('policy_evaluator', 'policy_evaluator_v1');

      const evalLoop = await runEvaluatorOptimizerLoop({
        maxIterations: request.maxEvalIterations ?? maxEvalIterations,
        passThreshold: request.evalPassThreshold ?? evalPassThreshold,
        plateauDelta: request.plateauDelta,
        costTracker,
        initialInput: synthesisBrief,
        generatorFn: async (genCtx) => {
          const gStart = now();
          const genTools = makeRoleTools('creative_generator', 'creative_studio_v1');
          await genTools.call('get_platform_schema', { platform: primaryPlatform });

          const genInput = {
            ...synthesisBrief,
            sanitizedBrief: sanitized.brief,
            targetChannels,
            iteration: genCtx.iteration,
            feedback: genCtx.feedback,
            failure_reasons: genCtx.failure_reasons,
            previousDraft: genCtx.previousDraft,
          };

          const primaryGen = typeof creativeCfg === 'function'
            ? (inp) => creativeCfg(inp, { tools: genTools, role: 'creative_generator', agentId: 'creative_studio_v1', tier: 'primary', iteration: genCtx.iteration })
            : (typeof creativeCfg.primary === 'function'
              ? (inp) => creativeCfg.primary(inp, { tools: genTools, role: 'creative_generator', agentId: 'creative_studio_v1', tier: 'primary', iteration: genCtx.iteration })
              : (llmRouter && typeof llmRouter.generate === 'function'
                ? async (inp) => {
                    const out = await llmRouter.generate({
                      role: 'creative_generator',
                      tier: 'primary',
                      prompt: JSON.stringify({
                        brief: inp.sanitizedBrief,
                        platform: primaryPlatform,
                        limit: platformLimits[primaryPlatform],
                        feedback: inp.feedback,
                      }),
                      maxTokens: resolveBudget('creative_generator'),
                    });
                    const candidate = (out.json && typeof out.json === 'object')
                      ? out.json
                      : {
                          platform: primaryPlatform,
                          text: String(out.text || '').trim() || defaultDeterministicCreative(inp).data.text,
                          status: 'draft',
                          confidence: out.confidence ?? 0.84,
                        };
                    return {
                      model: out.model || 'primary_llm',
                      data: candidate,
                      confidence: out.confidence ?? 0.84,
                      usage: out.usage || {
                        inputTokens: estimateTokens(inp.sanitizedBrief),
                        outputTokens: estimateTokens(candidate),
                        costUsd: out.costUsd,
                      },
                    };
                  }
                : null));

          const fallbackGen = typeof creativeCfg.fallback === 'function'
            ? (inp) => creativeCfg.fallback(inp, { tools: genTools, role: 'creative_generator', agentId: 'creative_studio_v1', tier: 'fallback', iteration: genCtx.iteration })
            : null;

          const degradedGen = creativeCfg.degraded === null
            ? null
            : (typeof creativeCfg.degraded === 'function'
              ? (inp) => creativeCfg.degraded(inp, { tools: genTools, role: 'creative_generator', agentId: 'creative_studio_v1', tier: 'degraded', iteration: genCtx.iteration })
              : defaultDeterministicCreative);

          const chainRes = await executeWithFallbackChain({
            role: 'creative_generator',
            agentId: 'creative_studio_v1',
            primaryFn: primaryGen,
            fallbackFn: fallbackGen,
            degradedFn: degradedGen,
            primaryBreaker: breakers.creative_generator,
            fallbackBreaker: breakers.fallback_llm,
            input: genInput,
          });

          if (chainRes.fallbackLevel > highestFallbackLevel) {
            highestFallbackLevel = chainRes.fallbackLevel;
          }

          await genTools.call('write_draft_post', { status: 'draft' });

          // Enforce non-negotiable status cap: Creative Generator can NEVER emit 'posted'!
          const candidateData = (chainRes.data && typeof chainRes.data === 'object' && !Array.isArray(chainRes.data))
            ? { ...chainRes.data }
            : { platform: primaryPlatform, text: String(chainRes.data || ''), status: 'draft' };

          recordSpan({
            agentId: 'creative_studio_v1',
            step: `5_creative_iter_${genCtx.iteration}`,
            model: chainRes.model,
            inputTokens: chainRes.usage?.inputTokens ?? estimateTokens(genInput),
            outputTokens: chainRes.usage?.outputTokens ?? estimateTokens(candidateData),
            costUsd: chainRes.usage?.costUsd,
            latencyMs: now() - gStart,
            spanInputHash: `sha256:${sha256Hex(canonicalJson({ topic: sanitized.brief.topic, iter: genCtx.iteration }))}`,
            confidence: chainRes.confidence,
            toolsCalled: genTools.getToolsCalled(),
            errors: chainRes.errors,
            status: chainRes.requiresHumanReview ? 'escalated' : (chainRes.degraded ? 'partial' : 'success'),
            startedAt: new Date(gStart).toISOString(),
            completedAt: isoNow(now),
          });

          return candidateData;
        },
        evaluatorFn: async (candidate, evalCtx) => {
          const eStart = now();
          const evalTools = makeRoleTools('policy_evaluator', 'policy_evaluator_v1');
          await evalTools.call('validate_schema', { platform: candidate?.platform || primaryPlatform });
          await evalTools.call('lint_injection', {});

          const verdict = typeof evalCfg === 'function'
            ? await evalCfg(candidate, {
                ...evalCtx,
                tools: evalTools,
                platform: candidate?.platform || primaryPlatform,
                brandVoice: request.brandVoice || {},
                verifiedFacts: request.verifiedFacts || sanitized.brief.key_facts,
                briefText: sanitized.cleanText,
                degraded: highestFallbackLevel >= FALLBACK_LEVELS.DETERMINISTIC_DEGRADED,
                spendUsd,
                actionType: requestedAction,
                targetType: request.targetType,
                automatedPersonalAssistant: request.automatedPersonalAssistant,
                containsClientData: request.containsClientData,
                isSponsored: request.isSponsored,
                isAffiliate: request.isAffiliate,
                allowedUrls: request.allowedUrls,
              })
            : evaluateCandidate(candidate, {
                platform: candidate?.platform || primaryPlatform,
                passThreshold: evalCtx.passThreshold,
                brandVoice: request.brandVoice || {},
                verifiedFacts: request.verifiedFacts || sanitized.brief.key_facts,
                briefText: sanitized.cleanText,
                strictMetricGrounding: Boolean(request.strictMetricGrounding),
                degraded: highestFallbackLevel >= FALLBACK_LEVELS.DETERMINISTIC_DEGRADED,
                spendUsd,
                actionType: requestedAction,
                targetType: request.targetType,
                automatedPersonalAssistant: request.automatedPersonalAssistant,
                containsClientData: request.containsClientData,
                isSponsored: request.isSponsored,
                isAffiliate: request.isAffiliate,
                allowedUrls: request.allowedUrls,
              });

          await evalTools.call('write_verdict', { score: verdict.score, pass: verdict.pass });

          recordSpan({
            agentId: 'policy_evaluator_v1',
            step: `5_evaluator_iter_${evalCtx.iteration}`,
            model: 'deterministic/policy_evaluator',
            inputTokens: estimateTokens(candidate),
            outputTokens: estimateTokens(verdict),
            costUsd: 0,
            latencyMs: now() - eStart,
            spanInputHash: `sha256:${sha256Hex(canonicalJson(candidate))}`,
            confidence: verdict.confidence,
            toolsCalled: evalTools.getToolsCalled(),
            errors: verdict.failure_reasons || [],
            status: verdict.pass ? 'success' : 'partial',
            startedAt: new Date(eStart).toISOString(),
            completedAt: isoNow(now),
          });

          return verdict;
        },
      });

      // If cost ceiling or tool scope halted the eval-opt loop, abort cleanly without publishing!
      if (evalLoop.haltError && (
        evalLoop.haltError.code === 'COST_CEILING_EXCEEDED'
        || evalLoop.haltError.code === 'TOOL_SCOPE_DENIED'
      )) {
        throw evalLoop.haltError;
      }
      if (evalLoop.exitReason === 'COST_CEILING_EXCEEDED') {
        const err = new Error(costTracker.abortReason || 'Run cost exceeded hard ceiling.');
        err.code = 'COST_CEILING_EXCEEDED';
        throw err;
      }

      const bestDraft = evalLoop.bestDraft;
      const bestEvaluation = evalLoop.bestEvaluation;

      const draftArt = storeArtifact({
        role: 'creative_generator',
        type: 'candidate_bundle',
        content: bestDraft || {},
        summary: bestDraft?.text
          ? `Best draft (iter ${evalLoop.bestIteration}/${evalLoop.iterations}, score ${evalLoop.bestScore}): ${bestDraft.text}`
          : 'No candidate draft generated.',
        confidence: bestEvaluation?.confidence ?? 0,
        fallbackLevel: highestFallbackLevel,
      });

      const evalArt = storeArtifact({
        role: 'policy_evaluator',
        type: 'evaluation_verdict',
        content: bestEvaluation || {},
        summary: `Eval ${evalLoop.exitReason}: score=${evalLoop.bestScore}, pass=${evalLoop.passed}, iters=${evalLoop.iterations}`,
        confidence: bestEvaluation?.confidence ?? 0,
      });

      taskLedger.update('creative_generator', {
        status: highestFallbackLevel >= FALLBACK_LEVELS.HUMAN_REVIEW_QUEUE ? 'failed' : (highestFallbackLevel > 1 ? 'degraded' : 'completed'),
        confidence: bestEvaluation?.confidence ?? 0,
        summary: draftArt.summary_200t,
        artifactRef: draftArt.id,
        fallbackLevel: highestFallbackLevel,
        degraded: highestFallbackLevel > 1,
      });

      taskLedger.update('policy_evaluator', {
        status: evalLoop.passed ? 'completed' : 'degraded',
        confidence: bestEvaluation?.confidence ?? 0,
        summary: evalArt.summary_200t,
        artifactRef: evalArt.id,
      });

      // ===================== STEP 6: BLOCKING HITL GATE ENGINE =====================
      pipelineState.current_step = '6_hitl_gate';
      const overallConfidence = bestEvaluation?.confidence ?? 0;

      const hitlDecision = evaluateHitlRequirement({
        requestedAction,
        publishMode,
        spendUsd,
        recipientCount,
        batchSize,
        confidence: overallConfidence,
        hitlConfidenceThreshold: request.hitlConfidenceThreshold ?? hitlConfidenceThreshold,
        contradictions: contradictionReport.contradictions,
        evalLoop,
        evaluation: bestEvaluation,
        sanitized,
        tokenBudgetHalted: false,
        fallbackLevel: highestFallbackLevel,
        policyExposure: Boolean(bestEvaluation?.hard_fail),
      });

      // Enforce status safety on returned draft: NEVER emit 'ready' or 'posted' while HITL is pending!
      let safeDraft = bestDraft ? { ...bestDraft } : null;
      if (safeDraft) {
        safeDraft.status = hitlDecision.required ? 'review' : 'draft';
      }

      let hitlInfo = {
        required: false,
        approvalId: null,
        gateType: null,
        triggerReason: null,
        timeoutDefault: 'default_reject',
        record: null,
      };

      if (hitlDecision.required) {
        const alternatives = evalLoop.history.map((h) => ({
          iteration: h.iteration,
          score: h.score,
          pass: h.pass,
          preview: compressSummaryTo200Tokens(h.draft?.text || '', 40),
          failure_reasons: h.evaluation?.failure_reasons || [],
        }));

        const hitlRecord = createHitlApprovalRecord(db, {
          traceId,
          workspaceId,
          postId: request.postId ?? null,
          gateType: hitlDecision.gateType,
          actionType: publishMode ? 'publish' : (spendUsd > 0 ? 'spend' : requestedAction),
          triggerReason: hitlDecision.primaryTrigger,
          decisionSummary: `Blocking HITL (${hitlDecision.triggers.join(', ')}) for ${targetChannels.join(', ')}.`,
          recommendedAction: publishMode
            ? 'Verify channel copy, schedule time, and blast radius before approving live publish.'
            : 'Inspect evaluator notes/contradictions and approve or request draft edits.',
          reasoningTrace: {
            trace_id: traceId,
            triggers: hitlDecision.triggers,
            eval_exit_reason: evalLoop.exitReason,
            eval_iterations: evalLoop.iterations,
            plateau_detected: evalLoop.plateauDetected,
            contradictions: contradictionReport.contradictions,
            degraded_branches: degradedBranches,
            task_ledger_summaries: taskLedger.toArray().map((t) => ({
              role: t.role,
              status: t.status,
              confidence: t.confidence,
              summary: t.summary,
            })),
          },
          alternatives,
          blastRadius: {
            platforms: targetChannels,
            recipient_count: recipientCount,
            batch_size: batchSize,
            spend_usd: spendUsd,
            irreversible: publishMode || spendUsd > 0,
          },
          confidence: overallConfidence,
          evaluatorScore: bestEvaluation?.score ?? 0,
          slaHours: hitlDecision.slaHours,
          artifactRef: draftArt.id,
          now,
        });

        hitlInfo = {
          required: true,
          approvalId: hitlRecord.id,
          gateType: hitlRecord.gate_type,
          triggerReason: hitlRecord.trigger_reason,
          triggers: hitlDecision.triggers,
          timeoutDefault: hitlRecord.timeout_default,
          record: hitlRecord,
        };
      }

      const finalStatus = hitlInfo.required
        ? 'awaiting_hitl'
        : (highestFallbackLevel > FALLBACK_LEVELS.PRIMARY_LLM || degradedBranches.length > 0 ? 'degraded' : 'completed');

      return finalizeRun({
        status: finalStatus,
        sanitized,
        contradictions: contradictionReport.contradictions,
        draft: safeDraft,
        evaluation: bestEvaluation,
        evalLoop,
        hitl: hitlInfo,
      });
    } catch (err) {
      if (err && err.code === 'COST_CEILING_EXCEEDED') {
        const hitlRecord = createHitlApprovalRecord(db, {
          traceId,
          workspaceId,
          gateType: 'blocking_approval',
          actionType: requestedAction,
          triggerReason: 'spend',
          decisionSummary: err.message,
          recommendedAction: 'Pipeline aborted on hard cost ceiling; raise ceiling or switch to local $0 Ollama.',
          reasoningTrace: { trace_id: traceId, code: err.code, cost: costTracker.getSummary() },
          blastRadius: { platforms: targetChannels, spend_usd: costTracker.totalCostUsd, irreversible: false },
          confidence: 0,
          evaluatorScore: null,
          now,
        });
        return finalizeRun({
          status: 'halted',
          hitl: {
            required: true,
            approvalId: hitlRecord.id,
            gateType: hitlRecord.gate_type,
            triggerReason: hitlRecord.trigger_reason,
            timeoutDefault: hitlRecord.timeout_default,
            record: hitlRecord,
          },
          haltedReason: 'COST_CEILING_EXCEEDED',
          error: err.message,
        });
      }

      if (err && err.code === 'TOOL_SCOPE_DENIED') {
        return finalizeRun({
          status: 'halted',
          haltedReason: 'TOOL_SCOPE_DENIED',
          error: err.message,
        });
      }

      return finalizeRun({
        status: 'failed',
        haltedReason: err?.code || 'PIPELINE_ERROR',
        error: err?.message || String(err),
      });
    }
  }

  return {
    runPipeline,
    invokeRoleTool,
    getCircuitBreakers: () => ({ ...breakers }),
    getRun: (traceId) => getRun(db, traceId),
    listRuns: (opts = {}) => listRuns(db, opts),
    listHitlApprovals: (opts = {}) => listHitlApprovals(db, opts),
    decideHitlApproval: (opts = {}) => decideHitlApproval(db, { ...opts, now }),
    expireTimedOutApprovals: () => expireTimedOutApprovals(db, now),
    TOOL_ACCESS_MATRIX,
  };
}

module.exports = {
  SOCIAL_OS_MIGRATION_SQL,
  DEFAULT_HARD_CONSTRAINTS,
  TOOL_ACCESS_MATRIX,
  DEFAULT_AGENT_TOKEN_BUDGETS,
  FALLBACK_LEVELS,
  DEFAULT_HITL_CONFIDENCE_THRESHOLD,
  MAX_SUMMARY_TOKENS,
  stripSecretsFromState,
  compressSummaryTo200Tokens,
  assertToolAllowed,
  createScopedToolRegistry,
  createTaskLedger,
  detectContradictions,
  executeWithFallbackChain,
  evaluateHitlRequirement,
  createHitlApprovalRecord,
  expireTimedOutApprovals,
  listHitlApprovals,
  decideHitlApproval,
  getRun,
  listRuns,
  createSocialOsOrchestrator,
};
