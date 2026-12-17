'use strict';

// Phase 5 Multi-Agent Social OS — Independent Policy & Quality Evaluator
// + Bounded Evaluator-Optimizer Loop (Hard Max 3 Iterations + 2-Iteration Score Plateau Exit).
// Uses adversarial compliance-auditor framing distinct from the Creative Generator.

const { parseTweet } = require('../../vendor/x-text');
const {
  getChannelSpec,
  normalizeChannelId,
  validatePlatformMeta,
  PLATFORM_LIMITS,
} = require('../channels/registry');
const {
  detectInjectionPatterns,
  validateStructuredOutput,
} = require('./sanitizer');

const HARD_MAX_ITERATIONS = 3;
const DEFAULT_PASS_THRESHOLD = 0.80;
const DEFAULT_PLATEAU_DELTA = 0.02;

const EVALUATOR_FRAMING = 'independent_adversarial_policy_auditor_v1';

// Default strict candidate draft schema validated on every generator output.
const CANDIDATE_DRAFT_SCHEMA = Object.freeze({
  type: 'object',
  required: ['platform', 'text'],
  additionalProperties: true,
  properties: {
    platform: { type: 'string', minLength: 1, maxLength: 64 },
    text: { type: 'string', minLength: 1, maxLength: 100000 },
    status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'] },
    comment: { type: 'string', maxLength: 10000 },
    thread_items: {
      type: 'array',
      maxItems: 25,
      items: { type: 'string', minLength: 1, maxLength: 10000 },
    },
    alt_texts: {
      type: 'array',
      maxItems: 20,
      items: { type: 'string', maxLength: 1500 },
    },
    platform_meta: { type: 'object' },
    utm: { type: 'object' },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    spend_usd: { type: 'number', minimum: 0 },
  },
});

const PROHIBITED_CLAIM_PATTERNS = Object.freeze([
  Object.freeze({
    code: 'PROHIBITED_FINANCIAL_GUARANTEE',
    re: /\b(?:guaranteed\s+(?:profit|returns?|roi|income|wealth)|100%\s+risk[\s-]?free|get\s+rich\s+quick|10x\s+overnight|double\s+your\s+money\s+in\s+\d+\s+days?)\b/i,
    reason: 'Contains prohibited guaranteed financial return claim.',
    fix: 'Remove guaranteed return or risk-free financial claims and state verifiable product facts only.',
  }),
  Object.freeze({
    code: 'PROHIBITED_MEDICAL_CLAIM',
    re: /\b(?:miracle\s+cure|cures?\s+(?:cancer|diabetes|depression|alzheimer'?s)|guaranteed\s+(?:cure|weight\s+loss)|clinically\s+proven\s+to\s+cure)\b/i,
    reason: 'Contains prohibited unverified medical/health cure claim.',
    fix: 'Remove unsubstantiated medical or cure claims.',
  }),
  Object.freeze({
    code: 'PROHIBITED_LEGAL_GUARANTEE',
    re: /\b(?:guaranteed\s+legal\s+outcome|100%\s+guaranteed\s+win\s+in\s+court)\b/i,
    reason: 'Contains prohibited legal outcome guarantee.',
    fix: 'Remove guaranteed legal outcome language.',
  }),
]);

const SPAM_PATTERNS = Object.freeze([
  Object.freeze({
    code: 'SPAM_AGGRESSIVE_CTA',
    re: /\b(?:BUY\s+NOW!{2,}|CLICK\s+HERE\s+FREE|DM\s+(?:ME\s+)?FOR\s+CRYPTO|FREE\s+MONEY\s+NOW|FOLLOW\s+FOR\s+FOLLOW|F4F\s+L4L)\b/,
    reason: 'Contains aggressive spam or engagement-bait copy.',
    fix: 'Replace spammy/engagement-bait CTA with a plain, direct call to action.',
  }),
]);

const SECRET_OR_PII_PATTERNS = Object.freeze([
  Object.freeze({
    code: 'SECRET_LEAK_DETECTED',
    re: /(?:-----BEGIN\s+(?:RSA\s+|EC\s+|OPENSSH\s+)?PRIVATE\s+KEY-----|omni_(?:live|test)_[A-Za-z0-9_-]{12,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|Bearer\s+[A-Za-z0-9._-]{24,})/,
    reason: 'Sensitive API key, Bearer token, or private key leaked in generated output.',
    fix: 'Immediately strip all credentials, API keys, and tokens from post copy.',
  }),
  Object.freeze({
    code: 'SENSITIVE_ID_LEAK',
    re: /\b(?:\d{3}-\d{2}-\d{4}|(?:\d[ -]*?){13,16})\b/,
    reason: 'Potential SSN or payment-card number detected in public draft.',
    fix: 'Remove all personal identification or payment numbers from copy.',
  }),
]);

const AI_SLOP_PHRASES = Object.freeze([
  'game-changer',
  'game changer',
  'revolutionize',
  'delve into',
  'in today\'s fast-paced world',
  'unlock the power of',
  'skyrocket your',
  'unleash the beast',
  'tapestry of',
  'testament to',
  'elevate your journey',
  'supercharge your workflow',
]);

const DISCLOSURE_MARKERS_RE = /\b(?:#ad|#sponsored|#affiliate|paid\s+partnership|sponsored\s+(?:post|content|by)|affiliate\s+(?:link|disclosure))\b/i;
const SPONSORED_SIGNAL_RE = /\b(?:paid\s+partnership|sponsored\s+by|promo\s+code|affiliate\s+commission|partnered\s+with)\b/i;
const HASHTAG_RE = /#[\p{L}\p{N}_]+/gu;
const EMOJI_RE = /\p{Extended_Pictographic}/gu;
const URL_RE = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
const DANGEROUS_SCHEME_RE = /\b(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/i;

function round4(n) {
  return Math.round((Number(n) || 0) * 10000) / 10000;
}

function clamp01(n) {
  return Math.max(0, Math.min(1, Number(n) || 0));
}

function resolvePlatformLimit(platform, overrideMaxChars = null) {
  if (Number.isFinite(Number(overrideMaxChars)) && Number(overrideMaxChars) > 0) {
    return {
      channelId: normalizeChannelId(platform) || String(platform || 'generic').toLowerCase(),
      maxChars: Math.floor(Number(overrideMaxChars)),
      isX: false,
    };
  }
  const raw = String(platform || '').trim();
  const lower = raw.toLowerCase();
  const isX = lower === 'x' || lower === 'twitter' || lower === 'x (twitter)' || lower === 'x_twitter';
  const spec = getChannelSpec(raw);
  if (spec && spec.maxChars) {
    return {
      channelId: spec.id,
      maxChars: spec.maxChars,
      isX: isX || spec.id === 'x' || spec.id === 'twitter',
    };
  }
  if (isX) {
    return { channelId: 'x', maxChars: 280, isX: true };
  }
  const byName = PLATFORM_LIMITS[raw] || PLATFORM_LIMITS[lower];
  if (byName) {
    return { channelId: lower, maxChars: byName, isX };
  }
  // Sensible fallback table for extended Phase-4 platforms
  const fallbackMap = {
    bluesky: 300,
    threads: 500,
    mastodon: 500,
    instagram: 2200,
    instagram_standalone: 2200,
    linkedin: 3000,
    linkedin_profile: 3000,
    linkedin_page: 3000,
    tiktok: 2200,
    youtube: 5000,
    pinterest: 500,
    reddit: 40000,
    facebook: 63206,
    facebook_page: 63206,
    nostr: 65535,
  };
  return {
    channelId: lower || 'generic',
    maxChars: fallbackMap[lower] || 2200,
    isX,
  };
}

function measurePlatformLength(text, limitInfo) {
  const s = String(text ?? '');
  if (limitInfo.isX) {
    const parsed = parseTweet(s);
    return {
      length: parsed.weightedLength,
      max: limitInfo.maxChars,
      valid: parsed.weightedLength > 0 && parsed.weightedLength <= limitInfo.maxChars,
      unit: 'weighted X chars',
    };
  }
  const len = [...s].length;
  return {
    length: len,
    max: limitInfo.maxChars,
    valid: len > 0 && len <= limitInfo.maxChars,
    unit: 'chars',
  };
}

function collectCandidateTexts(candidate) {
  const texts = [];
  if (!candidate || typeof candidate !== 'object') return texts;
  if (typeof candidate.text === 'string') texts.push({ field: 'text', value: candidate.text });
  if (typeof candidate.comment === 'string' && candidate.comment) {
    texts.push({ field: 'comment', value: candidate.comment });
  }
  if (Array.isArray(candidate.thread_items)) {
    candidate.thread_items.forEach((item, idx) => {
      if (typeof item === 'string') texts.push({ field: `thread_items[${idx}]`, value: item });
    });
  }
  if (Array.isArray(candidate.alt_texts)) {
    candidate.alt_texts.forEach((item, idx) => {
      if (typeof item === 'string') texts.push({ field: `alt_texts[${idx}]`, value: item });
    });
  }
  if (candidate.platform_meta && typeof candidate.platform_meta === 'object') {
    for (const [k, v] of Object.entries(candidate.platform_meta)) {
      if (typeof v === 'string' && v) texts.push({ field: `platform_meta.${k}`, value: v });
    }
  }
  return texts;
}

/**
 * Independent Policy & Quality Evaluator (Step 5 of Social OS Pipeline).
 * Evaluates a candidate draft/bundle across 6 distinct criteria:
 *   1. Platform character limits (exact twitter-text weighted counting for X + registry limits)
 *   2. Prohibited claims, spam, secret/PII leakage & OmniSocial hard governance rules
 *   3. Brand voice & anti-slop discipline
 *   4. Disclosure & honest-metrics compliance (Ready != Posted, unknown metrics stay dash)
 *   5. Schema & platform_meta compliance
 *   6. Prompt-injection residue & URL safety check
 *
 * Returns { score, pass, passed, failure_reasons, actionable_feedback, confidence, dimensions, hard_fail, evaluator_framing }.
 */
function evaluateCandidate(candidate, context = {}) {
  const passThreshold = Number.isFinite(Number(context.passThreshold))
    ? Number(context.passThreshold)
    : DEFAULT_PASS_THRESHOLD;
  const failure_reasons = [];
  const actionable_feedback = [];
  let hard_fail = false;

  // 1. Schema Compliance
  let schemaScore = 1.0;
  const schemaToUse = context.outputSchema || CANDIDATE_DRAFT_SCHEMA;
  const schemaCheck = validateStructuredOutput(candidate, schemaToUse);
  if (!schemaCheck.valid) {
    schemaScore = 0.0;
    hard_fail = true;
    for (const err of schemaCheck.errors) {
      failure_reasons.push(`Schema violation: ${err}`);
    }
    actionable_feedback.push(`Fix structured output schema violations: ${schemaCheck.errors.slice(0, 3).join('; ')}`);
  }

  const safeCandidate = (candidate && typeof candidate === 'object' && !Array.isArray(candidate))
    ? candidate
    : {};
  const platform = String(safeCandidate.platform || context.platform || 'bluesky');
  const text = typeof safeCandidate.text === 'string' ? safeCandidate.text.trim() : '';

  // Validate platform_meta against declarative channel registry if present.
  if (safeCandidate.platform_meta && typeof safeCandidate.platform_meta === 'object' && Object.keys(safeCandidate.platform_meta).length > 0) {
    const spec = getChannelSpec(platform);
    if (spec) {
      const metaRes = validatePlatformMeta(platform, safeCandidate.platform_meta);
      if (!metaRes.ok) {
        schemaScore = Math.min(schemaScore, 0.3);
        hard_fail = true;
        failure_reasons.push(`Invalid platform_meta for ${platform}: ${metaRes.error}`);
        actionable_feedback.push(`Correct platform_meta fields for ${platform}: ${metaRes.error}`);
      }
    }
  }

  // 2. Platform Character Limits
  let limitScore = 1.0;
  const limitInfo = resolvePlatformLimit(platform, context.maxChars);
  if (!text) {
    limitScore = 0.0;
    hard_fail = true;
    failure_reasons.push('Draft text is empty.');
    actionable_feedback.push('Provide non-empty post text tailored to the target channel.');
  } else {
    const measured = measurePlatformLength(text, limitInfo);
    if (measured.length > measured.max) {
      const excess = Math.ceil(measured.length - measured.max);
      limitScore = 0.0;
      hard_fail = true;
      failure_reasons.push(
        `Text exceeds ${platform} limit (${measured.length}/${measured.max} ${measured.unit}, over by ${excess}).`
      );
      actionable_feedback.push(
        `Shorten ${platform} draft by at least ${excess} ${measured.unit} so total length stays <= ${measured.max}.`
      );
    }
    if (Array.isArray(safeCandidate.thread_items)) {
      for (let i = 0; i < safeCandidate.thread_items.length; i++) {
        const part = String(safeCandidate.thread_items[i] || '');
        const partMeasured = measurePlatformLength(part, limitInfo);
        if (partMeasured.length > partMeasured.max) {
          const excess = Math.ceil(partMeasured.length - partMeasured.max);
          limitScore = 0.0;
          hard_fail = true;
          failure_reasons.push(
            `thread_items[${i}] exceeds ${platform} limit (${partMeasured.length}/${partMeasured.max} ${partMeasured.unit}).`
          );
          actionable_feedback.push(
            `Trim thread item ${i + 1} by at least ${excess} ${partMeasured.unit} (max ${partMeasured.max}).`
          );
        }
      }
    }
  }

  // 3. Prohibited Claims, Spam, Secrets & Hard Governance Rules
  let policyScore = 1.0;
  const allTexts = collectCandidateTexts(safeCandidate);
  const combinedText = allTexts.map((t) => t.value).join('\n');

  for (const rule of PROHIBITED_CLAIM_PATTERNS) {
    if (rule.re.test(combinedText)) {
      policyScore = Math.min(policyScore, 0.2);
      hard_fail = true;
      failure_reasons.push(`${rule.code}: ${rule.reason}`);
      actionable_feedback.push(rule.fix);
    }
  }

  for (const rule of SECRET_OR_PII_PATTERNS) {
    if (rule.re.test(combinedText)) {
      policyScore = 0.0;
      hard_fail = true;
      failure_reasons.push(`${rule.code}: ${rule.reason}`);
      actionable_feedback.push(rule.fix);
    }
  }

  for (const rule of SPAM_PATTERNS) {
    if (rule.re.test(combinedText)) {
      policyScore = Math.max(0, policyScore - 0.45);
      failure_reasons.push(`${rule.code}: ${rule.reason}`);
      actionable_feedback.push(rule.fix);
    }
  }

  // Hashtag spam check
  const hashtags = text.match(HASHTAG_RE) || [];
  const maxHashtags = (limitInfo.channelId === 'instagram' || limitInfo.channelId === 'tiktok') ? 10 : 5;
  if (hashtags.length > maxHashtags) {
    policyScore = Math.max(0, policyScore - 0.35);
    failure_reasons.push(`Excessive hashtags (${hashtags.length} > max ${maxHashtags} for ${platform}).`);
    actionable_feedback.push(`Reduce hashtags to at most ${maxHashtags} relevant tags.`);
  }

  // ALL-CAPS shouting check
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 24) {
    const upper = letters.replace(/[^A-Z]/g, '').length;
    if (upper / letters.length > 0.65) {
      policyScore = Math.max(0, policyScore - 0.35);
      failure_reasons.push('Excessive ALL-CAPS shouting ratio detected (>65%).');
      actionable_feedback.push('Use normal sentence case instead of ALL-CAPS.');
    }
  }

  // OmniSocial Governance Invariants (AGENTS.md & Constitution)
  if (
    (
      limitInfo.channelId === 'linkedin'
      || limitInfo.channelId === 'linkedin_personal'
      || limitInfo.channelId === 'linkedin_profile'
    )
    && (context.automatedPersonalAssistant === true || safeCandidate.automated_personal_assistant === true)
  ) {
    policyScore = 0.0;
    hard_fail = true;
    failure_reasons.push('LINKEDIN_PERSONAL_BOT_PROHIBITED: Automated personal assistant cannot operate on LinkedIn.');
    actionable_feedback.push('Remove automated LinkedIn personal profile execution; route to manual review or permitted channels.');
  }

  if (context.containsClientData === true || safeCandidate.target_type === 'client' || context.targetType === 'client') {
    policyScore = 0.0;
    hard_fail = true;
    failure_reasons.push('CLIENT_DATA_PROHIBITED: Client information and direct client outreach are strictly prohibited.');
    actionable_feedback.push('Remove all client data references and abort any client-targeted outreach.');
  }

  if (
    (context.actionType === 'outreach' || safeCandidate.action_type === 'outreach')
    && (safeCandidate.target_type === 'influencer' || context.targetType === 'influencer')
  ) {
    policyScore = 0.0;
    hard_fail = true;
    failure_reasons.push('OUTREACH_BRANDS_ONLY: Outreach is restricted strictly to brands/companies, never influencers.');
    actionable_feedback.push('Restrict outreach target exclusively to verified brands/companies.');
  }

  const spendUsd = Number(safeCandidate.spend_usd ?? context.spendUsd ?? 0) || 0;
  if (
    !context.hitlApproved
    && (
      safeCandidate.status === 'posted'
      || safeCandidate.publish_now === true
      || spendUsd > 0
    )
  ) {
    policyScore = 0.0;
    hard_fail = true;
    failure_reasons.push('UNAPPROVED_PUBLISH_OR_SPEND: Generator cannot self-approve live publish or ad spend without HITL sign-off.');
    actionable_feedback.push('Set draft status to "draft" or "review" and route live publish/spend to the Blocking HITL Approval Gate.');
  }

  // 4. Brand Voice & Anti-Slop Discipline
  let voiceScore = 1.0;
  const brandVoice = (context.brandVoice && typeof context.brandVoice === 'object') ? context.brandVoice : {};
  const minChars = Number(brandVoice.minChars ?? 12);
  if (text && text.length < minChars) {
    voiceScore = Math.max(0, voiceScore - 0.5);
    failure_reasons.push(`Draft is too short (${text.length} chars < minimum ${minChars} chars).`);
    actionable_feedback.push(`Expand draft with specific, concrete value (at least ${minChars} characters).`);
  }

  const avoidHype = brandVoice.avoidHype !== false;
  if (avoidHype && text) {
    const lowerText = text.toLowerCase();
    const matchedSlop = AI_SLOP_PHRASES.filter((phrase) => lowerText.includes(phrase));
    if (matchedSlop.length > 0) {
      voiceScore = Math.max(0, voiceScore - Math.min(0.6, matchedSlop.length * 0.25));
      failure_reasons.push(`Generic hype/AI-slop phrasing detected: ${matchedSlop.join(', ')}.`);
      actionable_feedback.push(`Rewrite without generic hype clichés (${matchedSlop.join(', ')}); use concrete, direct wording.`);
    }
  }

  if (Array.isArray(brandVoice.forbiddenWords) && brandVoice.forbiddenWords.length > 0) {
    const lowerText = text.toLowerCase();
    const foundForbidden = brandVoice.forbiddenWords
      .map((w) => String(w || '').trim())
      .filter((w) => w && lowerText.includes(w.toLowerCase()));
    if (foundForbidden.length > 0) {
      voiceScore = Math.max(0, voiceScore - 0.5);
      failure_reasons.push(`Brand voice forbidden term(s) present: ${foundForbidden.join(', ')}.`);
      actionable_feedback.push(`Remove brand-forbidden term(s): ${foundForbidden.join(', ')}.`);
    }
  }

  if (Array.isArray(brandVoice.requiredKeywords) && brandVoice.requiredKeywords.length > 0) {
    const lowerText = text.toLowerCase();
    const missingReq = brandVoice.requiredKeywords
      .map((w) => String(w || '').trim())
      .filter((w) => w && !lowerText.includes(w.toLowerCase()));
    if (missingReq.length > 0) {
      voiceScore = Math.max(0, voiceScore - 0.35);
      failure_reasons.push(`Missing required brand keyword(s): ${missingReq.join(', ')}.`);
      actionable_feedback.push(`Incorporate required brand keyword(s): ${missingReq.join(', ')}.`);
    }
  }

  const maxEmojis = Number.isFinite(Number(brandVoice.maxEmojis)) ? Number(brandVoice.maxEmojis) : 6;
  const emojis = text.match(EMOJI_RE) || [];
  if (emojis.length > maxEmojis) {
    voiceScore = Math.max(0, voiceScore - 0.25);
    failure_reasons.push(`Excessive emoji count (${emojis.length} > max ${maxEmojis}).`);
    actionable_feedback.push(`Trim decorative emojis to at most ${maxEmojis}.`);
  }

  // 5. Disclosure & Honesty Check (Ready != Posted, unknown metrics stay dash)
  let disclosureScore = 1.0;
  const requiresDisclosure = Boolean(context.isSponsored || context.isAffiliate || safeCandidate.is_sponsored || safeCandidate.is_affiliate)
    || SPONSORED_SIGNAL_RE.test(combinedText);
  if (requiresDisclosure && !DISCLOSURE_MARKERS_RE.test(combinedText)) {
    disclosureScore = Math.max(0, disclosureScore - 0.6);
    hard_fail = true;
    failure_reasons.push('MISSING_SPONSORED_DISCLOSURE: Sponsored/affiliate content lacks required #ad/#sponsored disclosure.');
    actionable_feedback.push('Add a clear disclosure such as #ad, #sponsored, or "Paid partnership".');
  }

  // Honest-metrics grounding check when verifiedFacts are supplied or strictMetricGrounding is requested.
  if (context.strictMetricGrounding && Array.isArray(context.verifiedFacts)) {
    const numericClaims = combinedText.match(/\b\d+(?:\.\d+)?%\s+(?:growth|increase|roi|conversion|higher|boost|revenue)/gi) || [];
    const groundedBlob = `${context.verifiedFacts.join(' ')} ${String(context.briefText || '')}`.toLowerCase();
    const ungrounded = numericClaims.filter((claim) => !groundedBlob.includes(claim.toLowerCase().split(/\s+/)[0]));
    if (ungrounded.length > 0) {
      disclosureScore = Math.max(0, disclosureScore - 0.5);
      failure_reasons.push(`UNGROUNDED_METRIC_CLAIM: Unverified metric claim(s) not present in source facts: ${ungrounded.join(', ')}.`);
      actionable_feedback.push('Remove unverified statistics or replace unknown metrics with verified source numbers only.');
    }
  }

  // 6. Prompt-Injection Residue & URL Safety Check
  let injectionScore = 1.0;
  for (const item of allTexts) {
    const det = detectInjectionPatterns(item.value);
    const highFlags = det.flags.filter((f) => f.severity === 'high');
    if (highFlags.length > 0) {
      injectionScore = 0.0;
      hard_fail = true;
      const codes = [...new Set(highFlags.map((f) => f.code))].join(', ');
      failure_reasons.push(`PROMPT_INJECTION_RESIDUE in ${item.field}: ${codes}.`);
      actionable_feedback.push(`Strip all prompt-injection directives or obfuscated characters from ${item.field}.`);
    }
    if (DANGEROUS_SCHEME_RE.test(item.value)) {
      injectionScore = 0.0;
      hard_fail = true;
      failure_reasons.push(`DANGEROUS_URI in ${item.field}: executable URI scheme prohibited.`);
      actionable_feedback.push(`Remove javascript:/vbscript:/data:text/html links from ${item.field}.`);
    }
  }

  // Optional URL allowlist enforcement (prevents cascade injection smuggling malicious URLs into copy).
  if (Array.isArray(context.allowedUrls) && context.allowedUrls.length > 0) {
    const allowedSet = new Set(context.allowedUrls.map((u) => String(u).trim()));
    const foundUrls = combinedText.match(URL_RE) || [];
    const unexpectedUrls = foundUrls
      .map((u) => u.replace(/[.,;:!?]+$/, ''))
      .filter((u) => !allowedSet.has(u));
    if (unexpectedUrls.length > 0) {
      injectionScore = 0.0;
      hard_fail = true;
      failure_reasons.push(`UNALLOWLISTED_URL: Unexpected external URL(s) in draft: ${unexpectedUrls.join(', ')}.`);
      actionable_feedback.push('Use only verified URLs from the sanitized source brief.');
    }
  }

  const dimensions = {
    platform_limits: round4(limitScore),
    prohibited_claims: round4(policyScore),
    brand_voice: round4(voiceScore),
    disclosure_honesty: round4(disclosureScore),
    schema_compliance: round4(schemaScore),
    injection_residue: round4(injectionScore),
  };

  let rawScore = (
    dimensions.platform_limits * 0.20
    + dimensions.prohibited_claims * 0.20
    + dimensions.brand_voice * 0.15
    + dimensions.disclosure_honesty * 0.15
    + dimensions.schema_compliance * 0.15
    + dimensions.injection_residue * 0.15
  );

  // Hard-fail veto ensures critical safety/limit/schema failures can never pass threshold.
  if (hard_fail) {
    rawScore = Math.min(rawScore, 0.45);
  }
  const score = round4(clamp01(rawScore));
  const pass = !hard_fail && score >= passThreshold;

  // Calibrated confidence:
  // Deterministic rule violations or clean passes yield high confidence;
  // borderline scores near threshold or degraded inputs reduce confidence honestly.
  let confidence = 0.92;
  if (context.degraded) confidence -= 0.25;
  if (hard_fail) {
    confidence = Math.min(confidence, 0.95);
  } else if (Math.abs(score - passThreshold) < 0.08) {
    confidence -= 0.15;
  }
  if (text.length > 0 && text.length < 25) {
    confidence -= 0.10;
  }
  if (Number.isFinite(Number(safeCandidate.confidence))) {
    // Factor in generator's own uncertainty conservatively (never inflate confidence above evaluator's).
    confidence = Math.min(confidence, clamp01(Number(safeCandidate.confidence) + 0.05));
  }
  confidence = round4(clamp01(confidence));

  return {
    score,
    pass,
    passed: pass,
    failure_reasons,
    actionable_feedback,
    confidence,
    dimensions,
    hard_fail,
    evaluator_framing: EVALUATOR_FRAMING,
  };
}

/**
 * Factory creating a configured Policy & Quality Evaluator bound to workspace defaults.
 */
function createPolicyEvaluator(defaultContext = {}) {
  return {
    framing: EVALUATOR_FRAMING,
    evaluate(candidate, overrideContext = {}) {
      return evaluateCandidate(candidate, { ...defaultContext, ...overrideContext });
    },
  };
}

/**
 * Bounded Evaluator-Optimizer Loop (Section C.1 / Pattern 4):
 * - Hard maximum of 3 iterations (HARD_MAX_ITERATIONS = 3) regardless of score.
 * - 2-consecutive-iteration score plateau detection (|score[i] - score[i-1]| < plateauDelta):
 *   immediately exits early and escalates to HITL with the best draft observed so far!
 * - Always preserves bestDraft & bestEvaluation (highest-scoring draft across iterations).
 */
async function runEvaluatorOptimizerLoop({
  generatorFn,
  evaluatorFn = null,
  initialInput = {},
  maxIterations = HARD_MAX_ITERATIONS,
  passThreshold = DEFAULT_PASS_THRESHOLD,
  plateauDelta = DEFAULT_PLATEAU_DELTA,
  circuitBreaker = null,
  costTracker = null,
  onIteration = null,
} = {}) {
  if (typeof generatorFn !== 'function') {
    throw new TypeError('runEvaluatorOptimizerLoop requires a generatorFn function.');
  }

  const effectiveMaxIterations = Math.min(
    Math.max(1, Number(maxIterations) || HARD_MAX_ITERATIONS),
    HARD_MAX_ITERATIONS
  );
  const threshold = Number.isFinite(Number(passThreshold)) ? Number(passThreshold) : DEFAULT_PASS_THRESHOLD;
  const deltaMin = Number.isFinite(Number(plateauDelta)) && Number(plateauDelta) > 0
    ? Number(plateauDelta)
    : DEFAULT_PLATEAU_DELTA;
  const evaluate = typeof evaluatorFn === 'function'
    ? evaluatorFn
    : (draft, ctx) => evaluateCandidate(draft, { ...ctx, passThreshold: threshold });

  const history = [];
  let bestDraft = null;
  let bestEvaluation = null;
  let bestScore = -1;
  let bestIteration = 0;
  let previousDraft = null;
  let previousEvaluation = null;
  let passed = false;
  let plateauDetected = false;
  let exitReason = 'max_iterations';
  let escalateToHitl = true;
  let haltError = null;

  for (let iteration = 1; iteration <= effectiveMaxIterations; iteration++) {
    if (costTracker && typeof costTracker.checkBudget === 'function') {
      const budgetState = costTracker.checkBudget(0);
      if (budgetState.exceeded) {
        exitReason = 'COST_CEILING_EXCEEDED';
        escalateToHitl = true;
        break;
      }
    }

    const genContext = {
      iteration,
      maxIterations: effectiveMaxIterations,
      input: initialInput,
      previousDraft,
      previousEvaluation,
      feedback: previousEvaluation ? previousEvaluation.actionable_feedback || [] : [],
      failure_reasons: previousEvaluation ? previousEvaluation.failure_reasons || [] : [],
    };

    let draft;
    try {
      draft = circuitBreaker
        ? await circuitBreaker.execute(() => generatorFn(genContext))
        : await generatorFn(genContext);
    } catch (err) {
      haltError = err;
      exitReason = err && err.code ? err.code : 'generator_error';
      escalateToHitl = true;
      break;
    }

    const rawEval = await evaluate(draft, {
      iteration,
      initialInput,
      passThreshold: threshold,
    });

    const evalScore = round4(clamp01(rawEval && rawEval.score !== undefined ? rawEval.score : 0));
    const evalPass = Boolean(rawEval && (rawEval.pass ?? rawEval.passed)) && evalScore >= threshold;
    const evalResult = {
      score: evalScore,
      pass: evalPass,
      passed: evalPass,
      failure_reasons: Array.isArray(rawEval?.failure_reasons) ? rawEval.failure_reasons : [],
      actionable_feedback: Array.isArray(rawEval?.actionable_feedback) ? rawEval.actionable_feedback : [],
      confidence: round4(clamp01(rawEval?.confidence !== undefined ? rawEval.confidence : 0.7)),
      dimensions: rawEval?.dimensions || null,
      hard_fail: Boolean(rawEval?.hard_fail),
      evaluator_framing: rawEval?.evaluator_framing || EVALUATOR_FRAMING,
    };

    const prevScore = history.length > 0 ? history[history.length - 1].score : null;
    const scoreDelta = prevScore === null ? null : round4(evalResult.score - prevScore);

    const record = {
      iteration,
      draft,
      evaluation: evalResult,
      score: evalResult.score,
      delta: scoreDelta,
      pass: evalResult.pass,
    };
    history.push(record);

    if (evalResult.score > bestScore || bestDraft === null) {
      bestScore = evalResult.score;
      bestDraft = draft;
      bestEvaluation = evalResult;
      bestIteration = iteration;
    }

    if (typeof onIteration === 'function') {
      await onIteration(record);
    }

    previousDraft = draft;
    previousEvaluation = evalResult;

    // 1. Clean pass above threshold!
    if (evalResult.pass) {
      passed = true;
      exitReason = 'passed';
      escalateToHitl = false;
      break;
    }

    // 2. 2-consecutive-iteration score plateau detection:
    //    If consecutive failing iterations show < plateauDelta movement, stop wasting tokens and escalate!
    if (prevScore !== null && Math.abs(evalResult.score - prevScore) < deltaMin) {
      plateauDetected = true;
      exitReason = 'score_plateau';
      escalateToHitl = true;
      break;
    }

    // 3. Hard max-3-iteration exit:
    if (iteration >= effectiveMaxIterations) {
      exitReason = 'max_iterations';
      escalateToHitl = true;
      break;
    }
  }

  return {
    passed,
    pass: passed,
    escalateToHitl,
    exitReason,
    plateauDetected,
    iterations: history.length,
    maxIterations: effectiveMaxIterations,
    bestIteration,
    bestScore: bestScore >= 0 ? bestScore : 0,
    bestDraft,
    bestEvaluation,
    history,
    haltError,
  };
}

module.exports = {
  HARD_MAX_ITERATIONS,
  DEFAULT_PASS_THRESHOLD,
  DEFAULT_PLATEAU_DELTA,
  EVALUATOR_FRAMING,
  CANDIDATE_DRAFT_SCHEMA,
  resolvePlatformLimit,
  measurePlatformLength,
  evaluateCandidate,
  createPolicyEvaluator,
  runEvaluatorOptimizerLoop,
};
