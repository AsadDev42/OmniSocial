'use strict';

// Phase 5 Multi-Agent Social OS — Circuit Breaker, 3-Step Token Budget Governance,
// and Hard Per-Run Cost Ceiling Tracker (Zero External Dependencies).

const CIRCUIT_STATES = Object.freeze({
  CLOSED: 'CLOSED',
  OPEN: 'OPEN',
  HALF_OPEN: 'HALF-OPEN',
});

// USD per 1,000 tokens (input / output). Local Ollama & deterministic engines are $0.00.
const DEFAULT_MODEL_PRICING = Object.freeze({
  'ollama/llama3.2': Object.freeze({ inputPer1k: 0, outputPer1k: 0 }),
  'ollama/qwen2.5': Object.freeze({ inputPer1k: 0, outputPer1k: 0 }),
  'ollama/mistral': Object.freeze({ inputPer1k: 0, outputPer1k: 0 }),
  'deterministic/template': Object.freeze({ inputPer1k: 0, outputPer1k: 0 }),
  'deterministic/rule': Object.freeze({ inputPer1k: 0, outputPer1k: 0 }),
  'openai/gpt-4o-mini': Object.freeze({ inputPer1k: 0.00015, outputPer1k: 0.0006 }),
  'openai/gpt-4o': Object.freeze({ inputPer1k: 0.0025, outputPer1k: 0.01 }),
  'anthropic/claude-3-5-haiku': Object.freeze({ inputPer1k: 0.0008, outputPer1k: 0.004 }),
  'anthropic/claude-sonnet-4-6': Object.freeze({ inputPer1k: 0.003, outputPer1k: 0.015 }),
  'gemini/gemini-2.5-flash': Object.freeze({ inputPer1k: 0.00015, outputPer1k: 0.0006 }),
  'gemini/gemini-2.5-pro': Object.freeze({ inputPer1k: 0.00125, outputPer1k: 0.01 }),
  'groq/llama-3.3-70b-versatile': Object.freeze({ inputPer1k: 0.00059, outputPer1k: 0.00079 }),
  // Unprefixed aliases
  'gpt-4o-mini': Object.freeze({ inputPer1k: 0.00015, outputPer1k: 0.0006 }),
  'gpt-4o': Object.freeze({ inputPer1k: 0.0025, outputPer1k: 0.01 }),
  'claude-3-5-haiku': Object.freeze({ inputPer1k: 0.0008, outputPer1k: 0.004 }),
  'claude-sonnet-4-6': Object.freeze({ inputPer1k: 0.003, outputPer1k: 0.015 }),
  'gemini-2.5-flash': Object.freeze({ inputPer1k: 0.00015, outputPer1k: 0.0006 }),
});

const COST_EPSILON = 1e-9;

/**
 * Deterministic token estimator (~4 chars/token for ASCII, ~1.5 bytes/token for multi-byte).
 * Safe on strings, plain objects, arrays, numbers, and null/undefined.
 */
function estimateTokens(value) {
  if (value === null || value === undefined) return 0;
  let str;
  if (typeof value === 'string') {
    str = value;
  } else {
    try {
      str = JSON.stringify(value);
    } catch {
      str = String(value);
    }
  }
  if (!str) return 0;
  const byteLen = Buffer.byteLength(str, 'utf8');
  const charLen = str.length;
  // Multi-byte scripts (Urdu/Arabic/CJK/emoji) tend to consume more tokens per character.
  const effectiveLen = byteLen > charLen ? Math.ceil((charLen + byteLen) / 2) : charLen;
  return Math.max(1, Math.ceil(effectiveLen / 4));
}

function roundUsd(amount) {
  return Math.round((Number(amount) || 0) * 1e6) / 1e6;
}

function makeCircuitError(code, message, details = {}) {
  const err = new Error(message);
  err.code = code;
  Object.assign(err, details);
  return err;
}

/**
 * Rolling-window Circuit Breaker implementing CLOSED -> OPEN -> HALF-OPEN.
 * - Trips OPEN when >= failureThreshold failures occur inside the last windowSize calls.
 * - While OPEN, fails fast with code 'CIRCUIT_OPEN' until cooldownMs (or Retry-After) elapses.
 * - Transitions to HALF-OPEN after cooldown and permits 1 probe call:
 *     - Probe success -> CLOSED (resets rolling window and cooldown backoff).
 *     - Probe failure -> OPEN with doubled cooldown (capped at maxCooldownMs, default 15 min).
 */
function createCircuitBreaker({
  failureThreshold = 3,
  windowSize = 5,
  cooldownMs = 60000,
  maxCooldownMs = 15 * 60 * 1000,
  now = () => Date.now(),
  name = 'default',
} = {}) {
  const threshold = Math.max(1, Number(failureThreshold) || 3);
  const winSize = Math.max(threshold, Number(windowSize) || 5);
  const baseCooldown = Math.max(1, Number(cooldownMs) || 60000);
  const capCooldown = Math.max(baseCooldown, Number(maxCooldownMs) || 15 * 60 * 1000);
  const clock = typeof now === 'function' ? now : () => Date.now();

  let state = CIRCUIT_STATES.CLOSED;
  let windowOutcomes = []; // array of booleans: true = success, false = failure
  let openedAt = null;
  let currentCooldownMs = baseCooldown;
  let probeInFlight = false;
  let consecutiveTrips = 0;
  let lastTripReason = null;
  let totalSuccesses = 0;
  let totalFailures = 0;
  let totalRejected = 0;

  function syncCooldownState() {
    if (state === CIRCUIT_STATES.OPEN && openedAt !== null) {
      const elapsed = clock() - openedAt;
      if (elapsed >= currentCooldownMs) {
        state = CIRCUIT_STATES.HALF_OPEN;
        probeInFlight = false;
      }
    }
    return state;
  }

  function failuresInWindow() {
    let count = 0;
    for (const ok of windowOutcomes) {
      if (!ok) count++;
    }
    return count;
  }

  function pushOutcome(ok) {
    windowOutcomes.push(Boolean(ok));
    if (windowOutcomes.length > winSize) {
      windowOutcomes.shift();
    }
  }

  function trip(reason = 'failure_threshold_exceeded', { retryAfterMs = 0, doubleBackoff = false } = {}) {
    state = CIRCUIT_STATES.OPEN;
    openedAt = clock();
    probeInFlight = false;
    consecutiveTrips++;
    lastTripReason = String(reason || 'tripped');
    if (doubleBackoff) {
      currentCooldownMs = Math.min(currentCooldownMs * 2, capCooldown);
    } else if (consecutiveTrips === 1) {
      currentCooldownMs = baseCooldown;
    }
    const retryMs = Number(retryAfterMs) || 0;
    if (retryMs > currentCooldownMs) {
      currentCooldownMs = Math.min(retryMs, capCooldown);
    }
  }

  function recordSuccess() {
    syncCooldownState();
    totalSuccesses++;
    if (state === CIRCUIT_STATES.HALF_OPEN) {
      state = CIRCUIT_STATES.CLOSED;
      windowOutcomes = [true];
      openedAt = null;
      currentCooldownMs = baseCooldown;
      consecutiveTrips = 0;
      probeInFlight = false;
      lastTripReason = null;
      return state;
    }
    if (state === CIRCUIT_STATES.CLOSED) {
      pushOutcome(true);
    }
    return state;
  }

  function recordFailure(err = null, opts = {}) {
    syncCooldownState();
    totalFailures++;
    const retryAfterMs = Number(opts.retryAfterMs ?? err?.retryAfterMs ?? 0) || 0;
    const reason = opts.reason || err?.code || err?.message || 'call_failed';

    if (state === CIRCUIT_STATES.HALF_OPEN) {
      trip(reason, { retryAfterMs, doubleBackoff: true });
      return state;
    }

    pushOutcome(false);
    if (state === CIRCUIT_STATES.CLOSED && failuresInWindow() >= threshold) {
      trip(reason, { retryAfterMs, doubleBackoff: false });
    }
    return state;
  }

  function getState() {
    return syncCooldownState();
  }

  function remainingCooldownMs() {
    if (state !== CIRCUIT_STATES.OPEN || openedAt === null) return 0;
    return Math.max(0, currentCooldownMs - (clock() - openedAt));
  }

  function canExecute() {
    const current = syncCooldownState();
    if (current === CIRCUIT_STATES.CLOSED) return true;
    if (current === CIRCUIT_STATES.HALF_OPEN) return !probeInFlight;
    return false;
  }

  async function execute(fn) {
    if (typeof fn !== 'function') {
      throw new TypeError('circuitBreaker.execute(fn) requires a function.');
    }
    const current = syncCooldownState();
    if (current === CIRCUIT_STATES.OPEN) {
      totalRejected++;
      const retryMs = remainingCooldownMs();
      throw makeCircuitError(
        'CIRCUIT_OPEN',
        `Circuit breaker "${name}" is OPEN (${lastTripReason || 'failing'}); retry after ${retryMs}ms.`,
        { circuitName: name, circuitState: CIRCUIT_STATES.OPEN, retryAfterMs: retryMs, reason: lastTripReason }
      );
    }
    if (current === CIRCUIT_STATES.HALF_OPEN) {
      if (probeInFlight) {
        totalRejected++;
        throw makeCircuitError(
          'CIRCUIT_OPEN',
          `Circuit breaker "${name}" is HALF-OPEN with a probe already in flight.`,
          { circuitName: name, circuitState: CIRCUIT_STATES.HALF_OPEN, retryAfterMs: currentCooldownMs }
        );
      }
      probeInFlight = true;
    }

    try {
      const result = await fn();
      recordSuccess();
      return result;
    } catch (err) {
      recordFailure(err);
      throw err;
    } finally {
      if (state !== CIRCUIT_STATES.HALF_OPEN) {
        probeInFlight = false;
      }
    }
  }

  function reset() {
    state = CIRCUIT_STATES.CLOSED;
    windowOutcomes = [];
    openedAt = null;
    currentCooldownMs = baseCooldown;
    probeInFlight = false;
    consecutiveTrips = 0;
    lastTripReason = null;
    return state;
  }

  function getStats() {
    const current = syncCooldownState();
    return {
      name,
      state: current,
      failuresInWindow: failuresInWindow(),
      windowCount: windowOutcomes.length,
      windowSize: winSize,
      failureThreshold: threshold,
      cooldownMs: baseCooldown,
      currentCooldownMs,
      maxCooldownMs: capCooldown,
      remainingCooldownMs: remainingCooldownMs(),
      openedAt,
      consecutiveTrips,
      lastTripReason,
      probeInFlight,
      totalSuccesses,
      totalFailures,
      totalRejected,
    };
  }

  return {
    name,
    getState,
    canExecute,
    execute,
    recordSuccess,
    recordFailure,
    trip,
    reset,
    getStats,
  };
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function cloneShallowOptional(opt) {
  if (Array.isArray(opt)) return opt.slice();
  if (isPlainObject(opt)) return { ...opt };
  return opt;
}

function emptyOptionalLike(opt) {
  if (Array.isArray(opt)) return [];
  if (isPlainObject(opt)) return {};
  return '';
}

function isOptionalEmpty(opt) {
  if (opt === null || opt === undefined || opt === '') return true;
  if (Array.isArray(opt)) return opt.length === 0;
  if (isPlainObject(opt)) return Object.keys(opt).length === 0;
  return false;
}

function truncateTextToTokens(str, tokenCap) {
  const s = String(str || '');
  const maxChars = Math.max(0, Math.floor(tokenCap * 4));
  if (maxChars <= 0) return '';
  if (s.length <= maxChars) return s;
  if (maxChars <= 3) return s.slice(0, maxChars);
  return `${s.slice(0, maxChars - 3).trimEnd()}...`;
}

/**
 * Default deterministic optional-context compressor (compresses long optional strings/entries
 * down to compact <= 200-token summaries without ever touching requiredFields).
 */
function defaultCompressOptional(optionalContext, targetTokens) {
  const cap = Math.max(16, Math.min(200, Math.floor(targetTokens || 200)));
  if (typeof optionalContext === 'string') {
    return truncateTextToTokens(optionalContext, cap);
  }
  if (Array.isArray(optionalContext)) {
    const perItemCap = Math.max(12, Math.floor(cap / Math.max(1, optionalContext.length)));
    return optionalContext.map((item) => {
      const text = typeof item === 'string' ? item : JSON.stringify(item);
      return truncateTextToTokens(text, perItemCap);
    });
  }
  if (isPlainObject(optionalContext)) {
    const keys = Object.keys(optionalContext);
    const perKeyCap = Math.max(12, Math.floor(cap / Math.max(1, keys.length)));
    const out = {};
    for (const k of keys) {
      const v = optionalContext[k];
      const text = typeof v === 'string' ? v : JSON.stringify(v);
      out[k] = truncateTextToTokens(text, perKeyCap);
    }
    return out;
  }
  return optionalContext;
}

/**
 * Exact 3-Step Token Budget Governance (Section C.2 & Multi-Agent Architect Rule):
 *   Step 1: Compress optionalContext via compressFn (or deterministic <=200t compressor).
 *   Step 2: Trim optionalContext entries with structured warning logs.
 *   Step 3: If requiredFields STILL exceed maxTokens -> HALT & ESCALATE.
 *           NEVER silently truncate requiredFields!
 *
 * Returns synchronously unless compressFn returns a Promise (in which case returns a Promise).
 */
function enforceTokenBudget({
  requiredFields = {},
  optionalContext = {},
  maxTokens = 4000,
  compressFn = null,
  tokenEstimator = estimateTokens,
  logger = null,
  throwOnHalt = false,
} = {}) {
  const budget = Math.max(1, Number(maxTokens) || 4000);
  const estimate = typeof tokenEstimator === 'function' ? tokenEstimator : estimateTokens;
  const warnings = [];

  function warn(msg, meta = {}) {
    warnings.push(msg);
    if (logger && typeof logger.warn === 'function') {
      logger.warn(msg, meta);
    }
  }

  const requiredTokens = estimate(requiredFields);
  const initialOptionalTokens = isOptionalEmpty(optionalContext) ? 0 : estimate(optionalContext);

  // Fast path: everything fits untouched.
  if (requiredTokens + initialOptionalTokens <= budget) {
    return {
      ok: true,
      halted: false,
      escalate: false,
      action: 'fit',
      requiredFields,
      optionalContext,
      requiredTokens,
      optionalTokens: initialOptionalTokens,
      totalTokens: requiredTokens + initialOptionalTokens,
      maxTokens: budget,
      compressed: false,
      trimmedKeys: [],
      warnings,
    };
  }

  // Finalize after Step 1 (optional compression) completes.
  function finalizeAfterCompression(compressedOptional, didCompress) {
    const optAfterCompress = isOptionalEmpty(compressedOptional) ? 0 : estimate(compressedOptional);
    if (requiredTokens + optAfterCompress <= budget) {
      warn('Optional context compressed to fit agent token budget.', {
        requiredTokens,
        optionalTokens: optAfterCompress,
        maxTokens: budget,
      });
      return {
        ok: true,
        halted: false,
        escalate: false,
        action: 'compressed_optional',
        requiredFields,
        optionalContext: compressedOptional,
        requiredTokens,
        optionalTokens: optAfterCompress,
        totalTokens: requiredTokens + optAfterCompress,
        maxTokens: budget,
        compressed: didCompress,
        trimmedKeys: [],
        warnings,
      };
    }

    // Step 2: Trim optional context entries with explicit warning logs.
    const trimmedKeys = [];
    let workingOptional = cloneShallowOptional(compressedOptional);

    if (requiredTokens <= budget && !isOptionalEmpty(workingOptional)) {
      if (isPlainObject(workingOptional)) {
        // Trim largest optional keys first so maximum compact context survives.
        const rankedKeys = Object.keys(workingOptional).sort(
          (a, b) => estimate(workingOptional[b]) - estimate(workingOptional[a])
        );
        for (const key of rankedKeys) {
          const curOptTokens = isOptionalEmpty(workingOptional) ? 0 : estimate(workingOptional);
          if (requiredTokens + curOptTokens <= budget) break;
          delete workingOptional[key];
          trimmedKeys.push(key);
        }
      } else if (Array.isArray(workingOptional)) {
        while (workingOptional.length > 0 && requiredTokens + estimate(workingOptional) > budget) {
          const droppedIdx = workingOptional.length - 1;
          workingOptional.pop();
          trimmedKeys.push(String(droppedIdx));
        }
      } else if (typeof workingOptional === 'string') {
        const remaining = budget - requiredTokens;
        if (remaining <= 0) {
          workingOptional = '';
          trimmedKeys.push('optionalContext');
        } else {
          workingOptional = truncateTextToTokens(workingOptional, remaining);
          trimmedKeys.push('optionalContext');
        }
      }

      const finalOptTokens = isOptionalEmpty(workingOptional) ? 0 : estimate(workingOptional);
      if (requiredTokens + finalOptTokens <= budget) {
        warn(
          `Trimmed optional context (${trimmedKeys.join(', ') || 'optionalContext'}) to fit ${budget}-token budget.`,
          { trimmedKeys, requiredTokens, optionalTokens: finalOptTokens, maxTokens: budget }
        );
        return {
          ok: true,
          halted: false,
          escalate: false,
          action: 'trimmed_optional',
          requiredFields,
          optionalContext: workingOptional,
          requiredTokens,
          optionalTokens: finalOptTokens,
          totalTokens: requiredTokens + finalOptTokens,
          maxTokens: budget,
          compressed: didCompress,
          trimmedKeys,
          warnings,
        };
      }
    }

    // Step 3: HALT & ESCALATE — requiredFields themselves exceed budget.
    // NEVER silently truncate requiredFields!
    const overflowTokens = Math.max(0, requiredTokens - budget);
    const reason = `Required context (${requiredTokens} tokens) exceeds hard token budget (${budget} tokens) by ${overflowTokens} tokens; halting and escalating to human review instead of silently truncating required fields.`;
    warn(reason, { requiredTokens, maxTokens: budget, overflowTokens });

    const result = {
      ok: false,
      halted: true,
      escalate: true,
      code: 'TOKEN_BUDGET_REQUIRED_EXCEEDED',
      reason,
      action: 'halt_and_escalate',
      requiredFields, // preserved verbatim — ZERO silent truncation
      optionalContext: emptyOptionalLike(optionalContext),
      requiredTokens,
      optionalTokens: 0,
      totalTokens: requiredTokens,
      maxTokens: budget,
      overflowTokens,
      compressed: didCompress,
      trimmedKeys,
      warnings,
    };

    if (throwOnHalt) {
      throw makeCircuitError('TOKEN_BUDGET_REQUIRED_EXCEEDED', reason, { budgetResult: result });
    }
    return result;
  }

  // If required fields alone already exceed budget, skip wasting work compressing optional context
  // unless optional context exists — still check Step 3 immediately without truncating requiredFields.
  if (requiredTokens > budget) {
    const dropped = isPlainObject(optionalContext)
      ? Object.keys(optionalContext)
      : (isOptionalEmpty(optionalContext) ? [] : ['optionalContext']);
    const overflowTokens = requiredTokens - budget;
    const reason = `Required context (${requiredTokens} tokens) exceeds hard token budget (${budget} tokens) by ${overflowTokens} tokens; halting and escalating to human review instead of silently truncating required fields.`;
    warn(reason, { requiredTokens, maxTokens: budget, overflowTokens, droppedOptional: dropped });
    const result = {
      ok: false,
      halted: true,
      escalate: true,
      code: 'TOKEN_BUDGET_REQUIRED_EXCEEDED',
      reason,
      action: 'halt_and_escalate',
      requiredFields, // preserved verbatim — ZERO silent truncation
      optionalContext: emptyOptionalLike(optionalContext),
      requiredTokens,
      optionalTokens: 0,
      totalTokens: requiredTokens,
      maxTokens: budget,
      overflowTokens,
      compressed: false,
      trimmedKeys: dropped,
      warnings,
    };
    if (throwOnHalt) {
      throw makeCircuitError('TOKEN_BUDGET_REQUIRED_EXCEEDED', reason, { budgetResult: result });
    }
    return result;
  }

  // Step 1: Compress optionalContext.
  const availableForOptional = Math.max(0, budget - requiredTokens);
  if (typeof compressFn === 'function') {
    const maybeCompressed = compressFn(optionalContext, {
      maxTokens: availableForOptional,
      totalBudget: budget,
      requiredTokens,
    });
    if (maybeCompressed && typeof maybeCompressed.then === 'function') {
      return maybeCompressed.then((resolved) => finalizeAfterCompression(resolved, true));
    }
    return finalizeAfterCompression(maybeCompressed, true);
  }

  const compressedDefault = defaultCompressOptional(optionalContext, availableForOptional);
  return finalizeAfterCompression(compressedDefault, true);
}

/**
 * Per-run Cost Budget Tracker. Callable with OR without `new`:
 *   const tracker = new CostBudgetTracker({ hardCeilingUsd: 0.15 });
 *   const tracker = CostBudgetTracker({ hardCeilingUsd: 0.15 });
 */
function CostBudgetTracker({
  hardCeilingUsd = 0.15,
  pricingTable = DEFAULT_MODEL_PRICING,
  onCeilingExceeded = null,
} = {}) {
  if (!(this instanceof CostBudgetTracker)) {
    return new CostBudgetTracker({ hardCeilingUsd, pricingTable, onCeilingExceeded });
  }

  const parsedCeiling = Number(hardCeilingUsd);
  this.hardCeilingUsd = Number.isFinite(parsedCeiling) && parsedCeiling >= 0 ? parsedCeiling : 0.15;
  this.pricingTable = { ...DEFAULT_MODEL_PRICING, ...(pricingTable || {}) };
  this.onCeilingExceeded = typeof onCeilingExceeded === 'function' ? onCeilingExceeded : null;

  this.totalCostUsd = 0;
  this.totalInputTokens = 0;
  this.totalOutputTokens = 0;
  this.aborted = false;
  this.abortReason = null;
  this.spans = [];
  this.byAgent = Object.create(null);
}

CostBudgetTracker.prototype.resolvePricing = function resolvePricing(model) {
  const key = String(model || '').trim().toLowerCase();
  if (!key) return { inputPer1k: 0, outputPer1k: 0 };
  if (key.startsWith('ollama/') || key.startsWith('deterministic/') || key === 'local') {
    return { inputPer1k: 0, outputPer1k: 0 };
  }
  if (this.pricingTable[key]) return this.pricingTable[key];
  const bare = key.includes('/') ? key.split('/').slice(1).join('/') : key;
  if (this.pricingTable[bare]) return this.pricingTable[bare];
  // Conservative default for unknown paid cloud model
  return { inputPer1k: 0.001, outputPer1k: 0.003 };
};

CostBudgetTracker.prototype.calculateCost = function calculateCost({
  model = '',
  inputTokens = 0,
  outputTokens = 0,
  inputPricePer1k = null,
  outputPricePer1k = null,
} = {}) {
  const inTok = Math.max(0, Number(inputTokens) || 0);
  const outTok = Math.max(0, Number(outputTokens) || 0);
  const pricing = this.resolvePricing(model);
  const inRate = Number.isFinite(Number(inputPricePer1k)) && inputPricePer1k !== null
    ? Number(inputPricePer1k)
    : pricing.inputPer1k;
  const outRate = Number.isFinite(Number(outputPricePer1k)) && outputPricePer1k !== null
    ? Number(outputPricePer1k)
    : pricing.outputPer1k;
  return roundUsd((inTok / 1000) * inRate + (outTok / 1000) * outRate);
};

CostBudgetTracker.prototype.checkBudget = function checkBudget(projectedCostUsd = 0) {
  const projected = roundUsd(this.totalCostUsd + Math.max(0, Number(projectedCostUsd) || 0));
  const exceeded = this.aborted || projected > this.hardCeilingUsd + COST_EPSILON;
  return {
    ok: !exceeded,
    exceeded,
    totalCostUsd: roundUsd(this.totalCostUsd),
    projectedTotalUsd: projected,
    remainingUsd: roundUsd(Math.max(0, this.hardCeilingUsd - this.totalCostUsd)),
    hardCeilingUsd: this.hardCeilingUsd,
  };
};

CostBudgetTracker.prototype.assertWithinBudget = function assertWithinBudget(projectedCostUsd = 0) {
  const status = this.checkBudget(projectedCostUsd);
  if (status.exceeded) {
    this.aborted = true;
    this.abortReason = this.abortReason
      || `Projected run cost ($${status.projectedTotalUsd.toFixed(6)}) exceeds hard ceiling ($${this.hardCeilingUsd.toFixed(6)}).`;
    throw makeCircuitError('COST_CEILING_EXCEEDED', this.abortReason, status);
  }
  return status;
};

CostBudgetTracker.prototype.recordSpan = function recordSpan({
  spanId = '',
  agentId = 'unknown',
  model = '',
  inputTokens = 0,
  outputTokens = 0,
  costUsd = null,
  inputPricePer1k = null,
  outputPricePer1k = null,
  throwOnExceed = true,
} = {}) {
  const inTok = Math.max(0, Math.round(Number(inputTokens) || 0));
  const outTok = Math.max(0, Math.round(Number(outputTokens) || 0));
  const spanCostUsd = (costUsd !== null && costUsd !== undefined && Number.isFinite(Number(costUsd)))
    ? roundUsd(Math.max(0, Number(costUsd)))
    : this.calculateCost({ model, inputTokens: inTok, outputTokens: outTok, inputPricePer1k, outputPricePer1k });

  this.totalInputTokens += inTok;
  this.totalOutputTokens += outTok;
  this.totalCostUsd = roundUsd(this.totalCostUsd + spanCostUsd);

  const entry = {
    spanId: String(spanId || ''),
    agentId: String(agentId || 'unknown'),
    model: String(model || ''),
    inputTokens: inTok,
    outputTokens: outTok,
    costUsd: spanCostUsd,
    recordedAt: new Date().toISOString(),
  };
  this.spans.push(entry);

  if (!this.byAgent[entry.agentId]) {
    this.byAgent[entry.agentId] = { inputTokens: 0, outputTokens: 0, costUsd: 0, calls: 0 };
  }
  const bucket = this.byAgent[entry.agentId];
  bucket.inputTokens += inTok;
  bucket.outputTokens += outTok;
  bucket.costUsd = roundUsd(bucket.costUsd + spanCostUsd);
  bucket.calls += 1;

  const exceeded = this.totalCostUsd > this.hardCeilingUsd + COST_EPSILON;
  const remainingUsd = roundUsd(Math.max(0, this.hardCeilingUsd - this.totalCostUsd));

  if (exceeded) {
    this.aborted = true;
    this.abortReason = `Run cost ($${this.totalCostUsd.toFixed(6)}) exceeded hard ceiling ($${this.hardCeilingUsd.toFixed(6)}) during agent "${entry.agentId}".`;
    if (this.onCeilingExceeded) {
      try { this.onCeilingExceeded(this.getSummary(), entry); } catch { /* ignore observer errors */ }
    }
    if (throwOnExceed !== false) {
      throw makeCircuitError('COST_CEILING_EXCEEDED', this.abortReason, {
        spanId: entry.spanId,
        agentId: entry.agentId,
        spanCostUsd,
        totalCostUsd: this.totalCostUsd,
        hardCeilingUsd: this.hardCeilingUsd,
        remainingUsd: 0,
      });
    }
  }

  return {
    ok: !exceeded,
    exceeded,
    spanCostUsd,
    totalCostUsd: this.totalCostUsd,
    remainingUsd,
    hardCeilingUsd: this.hardCeilingUsd,
  };
};

CostBudgetTracker.prototype.getSummary = function getSummary() {
  const byAgentCopy = {};
  for (const [k, v] of Object.entries(this.byAgent)) {
    byAgentCopy[k] = {
      ...v,
      pctOfTotal: this.totalCostUsd > 0 ? Math.round((v.costUsd / this.totalCostUsd) * 10000) / 100 : 0,
    };
  }
  return {
    hardCeilingUsd: this.hardCeilingUsd,
    totalCostUsd: roundUsd(this.totalCostUsd),
    remainingUsd: roundUsd(Math.max(0, this.hardCeilingUsd - this.totalCostUsd)),
    totalInputTokens: this.totalInputTokens,
    totalOutputTokens: this.totalOutputTokens,
    aborted: this.aborted,
    abortReason: this.abortReason,
    spanCount: this.spans.length,
    byAgent: byAgentCopy,
    spans: this.spans.slice(),
  };
};

CostBudgetTracker.prototype.reset = function reset() {
  this.totalCostUsd = 0;
  this.totalInputTokens = 0;
  this.totalOutputTokens = 0;
  this.aborted = false;
  this.abortReason = null;
  this.spans = [];
  this.byAgent = Object.create(null);
};

function createCostBudgetTracker(options) {
  return new CostBudgetTracker(options);
}

module.exports = {
  CIRCUIT_STATES,
  DEFAULT_MODEL_PRICING,
  estimateTokens,
  createCircuitBreaker,
  enforceTokenBudget,
  CostBudgetTracker,
  createCostBudgetTracker,
};
