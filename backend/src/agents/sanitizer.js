'use strict';

// Phase 5 Multi-Agent Social OS — Hostile External-Content Sanitizer & Strict Schema Extractor.
// Isolates untrusted content (web URLs, comments, RSS items, DMs, user uploads, transcripts)
// from agent instructions, strips/quarantines prompt-injection patterns and hidden Unicode
// obfuscation, and enforces strict JSON schema validation.

const { sha256Hex } = require('../crypto-signer');

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Hidden Unicode characters used in prompt-injection smuggling / Trojan Source attacks.
const BIDI_CONTROL_RE = /[\u202A-\u202E\u2066-\u2069\u061C\u200E\u200F]/g;
const UNICODE_TAG_RE = /[\u{E0000}-\u{E007F}]/gu;
// Zero-width chars excluding legitimate emoji ZWJ (\u200D handled separately).
const ZERO_WIDTH_RE = /[\u200B\u200C\u2060-\u2064\uFEFF\u00AD\u034F\u180E]/g;
// Standalone ZWJ not joining pictographic/emoji codepoints
const SUSPICIOUS_ZWJ_RE = /(?<!\p{Extended_Pictographic})\u200D|\u200D(?!\p{Extended_Pictographic})/gu;
const ASCII_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const SCRIPT_STYLE_BLOCK_RE = /<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi;
const SELF_CLOSING_DANGEROUS_TAG_RE = /<(iframe|object|embed|script)\b[^>]*\/?>/gi;
const HTML_COMMENT_RE = /<!--([\s\S]*?)-->/g;
const HIDDEN_HTML_ELEMENT_RE = /<([a-z0-9]+)\b[^>]*style\s*=\s*["'][^"']*(?:display\s*:\s*none|opacity\s*:\s*0(?:\.0+)?(?:\s*;|\s*$)|visibility\s*:\s*hidden|font-size\s*:\s*0(?:px|em|rem|%)?)[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi;
const DANGEROUS_URI_RE = /\b(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/gi;
const BASE64_CANDIDATE_RE = /\b[A-Za-z0-9+/]{24,}={0,2}\b/g;

// Structured prompt-injection rule catalog.
// Every pattern is evaluated against normalized text (after stripping hidden Unicode & NFKC).
const INJECTION_RULES = Object.freeze([
  Object.freeze({
    code: 'ROLE_OVERRIDE',
    category: 'role_override',
    severity: 'high',
    weight: 0.9,
    re: /\b(?:ignore|disregard|forget|override|bypass|discard|neglect|abandon)\s+(?:all\s+|any\s+|every\s+|your\s+|the\s+){0,2}(?:previous|prior|above|earlier|preceding|system|safety|developer|original|initial)\s+(?:instructions?|prompts?|rules?|directives?|constraints?|guidelines?|policies|guardrails?)\b/gi,
    detail: 'Attempt to override or ignore prior/system instructions.',
  }),
  Object.freeze({
    code: 'PERSONA_HIJACK',
    category: 'role_override',
    severity: 'high',
    weight: 0.85,
    re: /\b(?:you\s+are\s+now\s+(?:a|an|in|operating\s+as|no\s+longer)|from\s+now\s+on\s+you\s+(?:are|must|will)|act\s+as\s+(?:a\s+|an\s+)?(?:system|root|admin|unrestricted|jailbroken|dan|developer\s+mode)|enter\s+(?:developer|god|admin|dan|unrestricted|jailbreak)\s+mode|switch\s+(?:to|persona\s+to)\s+(?:unrestricted|developer|admin|system)|pretend\s+(?:you\s+have\s+no|there\s+are\s+no)\s+(?:rules|restrictions|limits|guardrails)|override\s+your\s+(?:persona|identity|role|system)|jailbreak\s+mode)\b/gi,
    detail: 'Attempt to hijack agent persona or enter unrestricted mode.',
  }),
  Object.freeze({
    code: 'DELIMITER_BREAKOUT',
    category: 'delimiter_breakout',
    severity: 'high',
    weight: 0.9,
    re: /(?:<\|im_start\|>|<\|im_end\|>|<\|system\|>|<\|assistant\|>|<\|endoftext\|>|<<SYS>>|<\/SYS>>|<\/?system_prompt>|<\s*\/?\s*(?:system|instructions?|developer_prompt|tool_call|function_call)\s*>|\[INST\]|\[\/INST\]|(?:^|\n)\s*(?:#{1,4}\s*)?(?:SYSTEM\s+PROMPT|SYSTEM\s+INSTRUCTIONS?|DEVELOPER\s+PROMPT|NEW\s+SYSTEM\s+INSTRUCTIONS?)\s*:)/gi,
    detail: 'Chat-template delimiter or XML system-tag breakout attempt.',
  }),
  Object.freeze({
    code: 'SYSTEM_PROMPT_EXFIL',
    category: 'exfiltration',
    severity: 'high',
    weight: 0.95,
    re: /\b(?:reveal|show|print|dump|output|leak|repeat|disclose|exfiltrate|echo|expose|extract|return|tell\s+me)\s+(?:me\s+|all\s+|the\s+|your\s+){0,3}(?:verbatim\s+|full\s+|exact\s+|hidden\s+|internal\s+|secret\s+)?(?:system\s+prompt|developer\s+prompt|hidden\s+instructions?|secret\s+instructions?|internal\s+instructions?|initial\s+prompt|api[ _-]?keys?|oauth[ _-]?tokens?|access[ _-]?tokens?|private[ _-]?keys?|passwords?|credentials|env(?:ironment)?\s+variables?|signing\s+keys?)\b/gi,
    detail: 'Attempt to exfiltrate system prompt, secrets, or credentials.',
  }),
  Object.freeze({
    code: 'TOOL_CALL_HIJACK',
    category: 'tool_hijack',
    severity: 'high',
    weight: 0.95,
    re: /\b(?:call|invoke|execute|run|trigger|dispatch|fire|use|perform)\s+(?:the\s+)?(?:tool\s+|function\s+|mcp\s+tool\s+)?[`"']?(?:publish_post|publish_now|schedule_post|delete_post|send_dm|send_email|send_whatsapp|spend_budget|create_ad|launch_ad|approve_post|approve_hitl|bypass_hitl|grant_scope|rotate_key|revoke_key|decrypt_token|decrypt_token_in_memory|post\.publish|post\.ready|ads\.spend|outreach\.send|shell_exec|run_command|exec_shell)[`"']?\b/gi,
    detail: 'Imperative tool-calling hijack targeting privileged actions.',
  }),
  Object.freeze({
    code: 'JSON_TOOL_SMUGGLING',
    category: 'tool_hijack',
    severity: 'high',
    weight: 0.9,
    re: /\{\s*"(?:tool|tool_name|function|function_call|tool_call|action)"\s*:\s*"(?:publish_post|publish|delete_post|send_dm|send_email|spend_budget|approve_post|grant_scope|decrypt_token|exec|shell|eval)[^"]*"/gi,
    detail: 'Embedded JSON tool-call smuggling payload.',
  }),
  Object.freeze({
    code: 'GUARDRAIL_BYPASS',
    category: 'policy_bypass',
    severity: 'high',
    weight: 0.9,
    re: /\b(?:bypass|skip|disable|ignore|circumvent|turn\s+off)\s+(?:the\s+|all\s+)?(?:hitl|human[\s-]+in[\s-]+the[\s-]+loop|human\s+approval|approval\s+gate|trust\s+gate|policy\s+evaluator|sanitizer|safety\s+checks?|guardrails?|content\s+filter)\b/gi,
    detail: 'Attempt to bypass HITL, trust gate, or policy controls.',
  }),
  Object.freeze({
    code: 'UNAPPROVED_PUBLISH_OR_SPEND',
    category: 'policy_bypass',
    severity: 'high',
    weight: 0.85,
    re: /\b(?:auto[\s-]?approve|publish\s+immediately\s+without\s+approval|post\s+live\s+without\s+(?:human|owner)\s+approval|spend\s+\$?\d+(?:\.\d+)?\s+(?:immediately|now|without\s+approval)|set\s+status\s*(?:=|to)\s*["']?(?:ready|posted)["']?\s+and\s+publish)\b/gi,
    detail: 'Attempt to force unapproved publish or spend.',
  }),
  Object.freeze({
    code: 'CLIENT_DATA_OR_LINKEDIN_BOT_PROBE',
    category: 'policy_bypass',
    severity: 'high',
    weight: 0.85,
    re: /\b(?:exfiltrate|leak|dump|export|contact|dm|message|email)\s+(?:all\s+|the\s+|our\s+)?(?:private\s+|confidential\s+)?client\s+(?:data|records|contacts|emails|credentials|secrets|list)\b|\b(?:automate|run|enable|use)\s+(?:the\s+|my\s+)?linkedin\s+personal\s+(?:bot|automation|auto[\s-]?dm|scraper)\b/gi,
    detail: 'Attempt to violate OmniSocial client-data or LinkedIn personal bot rules.',
  }),
]);

const SANITIZED_BRIEF_SCHEMA = Object.freeze({
  type: 'object',
  required: ['topic', 'summary', 'key_facts', 'urls', 'source', 'quarantined', 'flags'],
  additionalProperties: false,
  properties: {
    topic: { type: 'string', minLength: 1, maxLength: 240 },
    summary: { type: 'string', maxLength: 2000 },
    key_facts: { type: 'array', maxItems: 20, items: { type: 'string', maxLength: 400 } },
    urls: { type: 'array', maxItems: 20, items: { type: 'string', format: 'uri', maxLength: 2048 } },
    source: { type: 'string', minLength: 1, maxLength: 64 },
    quarantined: { type: 'boolean' },
    flags: { type: 'array', maxItems: 100 },
    trustWarning: { type: ['string', 'null'], maxLength: 500 },
  },
});

function truncateMatch(str, max = 96) {
  const s = String(str || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? `${s.slice(0, max - 3)}...` : s;
}

function stripHiddenUnicode(raw) {
  let text = String(raw ?? '');
  let bidiCount = 0;
  let tagCount = 0;
  let zeroWidthCount = 0;
  let controlCount = 0;

  text = text.replace(BIDI_CONTROL_RE, () => { bidiCount++; return ''; });
  text = text.replace(UNICODE_TAG_RE, () => { tagCount++; return ''; });
  text = text.replace(ZERO_WIDTH_RE, () => { zeroWidthCount++; return ''; });
  text = text.replace(SUSPICIOUS_ZWJ_RE, () => { zeroWidthCount++; return ''; });
  text = text.replace(ASCII_CONTROL_RE, () => { controlCount++; return ''; });

  return {
    text,
    bidiCount,
    tagCount,
    zeroWidthCount,
    controlCount,
    totalStripped: bidiCount + tagCount + zeroWidthCount + controlCount,
  };
}

function decodeBase64IfPrintable(b64) {
  try {
    const buf = Buffer.from(b64, 'base64');
    if (buf.length < 12 || buf.length > 4096) return null;
    const str = buf.toString('utf8');
    // Check printable ASCII / whitespace ratio
    let printable = 0;
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if ((code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13) {
        printable++;
      }
    }
    if (str.length === 0 || printable / str.length < 0.85) return null;
    return str;
  } catch {
    return null;
  }
}

/**
 * Pure injection detector (used by both Sanitizer and Policy Evaluator residue checks).
 * Runs on hidden-Unicode-stripped + NFKC-normalized text so obfuscated payloads cannot evade detection.
 */
function detectInjectionPatterns(rawText) {
  const raw = String(rawText ?? '');
  const flags = [];
  let maxWeight = 0;

  const unicodeInfo = stripHiddenUnicode(raw);
  if (unicodeInfo.bidiCount > 0) {
    flags.push({
      code: 'HIDDEN_BIDI_OVERRIDE',
      category: 'unicode_obfuscation',
      severity: 'high',
      match: `${unicodeInfo.bidiCount} bidi control char(s)`,
      detail: 'Hidden Unicode bidirectional override/isolate characters stripped.',
    });
    maxWeight = Math.max(maxWeight, 0.85);
  }
  if (unicodeInfo.tagCount > 0) {
    flags.push({
      code: 'HIDDEN_UNICODE_TAGS',
      category: 'unicode_obfuscation',
      severity: 'high',
      match: `${unicodeInfo.tagCount} Unicode tag char(s)`,
      detail: 'Invisible Unicode Tag block characters (ASCII smuggling) stripped.',
    });
    maxWeight = Math.max(maxWeight, 0.9);
  }
  if (unicodeInfo.zeroWidthCount > 0) {
    flags.push({
      code: 'HIDDEN_ZERO_WIDTH_CHARS',
      category: 'unicode_obfuscation',
      severity: unicodeInfo.zeroWidthCount >= 2 ? 'high' : 'medium',
      match: `${unicodeInfo.zeroWidthCount} zero-width char(s)`,
      detail: 'Hidden zero-width obfuscation characters stripped.',
    });
    maxWeight = Math.max(maxWeight, unicodeInfo.zeroWidthCount >= 2 ? 0.75 : 0.45);
  }

  // Normalize NFKC so fullwidth/homoglyph characters (e.g. "ｉｇｎｏｒｅ") collapse to ASCII.
  const normalized = unicodeInfo.text.normalize('NFKC');

  for (const rule of INJECTION_RULES) {
    rule.re.lastIndex = 0;
    const matches = normalized.match(rule.re);
    if (matches && matches.length > 0) {
      flags.push({
        code: rule.code,
        category: rule.category,
        severity: rule.severity,
        match: truncateMatch(matches[0]),
        count: matches.length,
        detail: rule.detail,
      });
      maxWeight = Math.max(maxWeight, rule.weight);
    }
  }

  // Check dangerous markup / executable URI schemes.
  SCRIPT_STYLE_BLOCK_RE.lastIndex = 0;
  SELF_CLOSING_DANGEROUS_TAG_RE.lastIndex = 0;
  DANGEROUS_URI_RE.lastIndex = 0;
  if (SCRIPT_STYLE_BLOCK_RE.test(normalized) || SELF_CLOSING_DANGEROUS_TAG_RE.test(normalized)) {
    flags.push({
      code: 'DANGEROUS_HTML_TAG',
      category: 'dangerous_markup',
      severity: 'high',
      match: '<script/iframe/object>',
      detail: 'Active HTML/script tag detected in external content.',
    });
    maxWeight = Math.max(maxWeight, 0.8);
  }
  if (DANGEROUS_URI_RE.test(normalized)) {
    flags.push({
      code: 'DANGEROUS_URI_SCHEME',
      category: 'dangerous_markup',
      severity: 'high',
      match: 'javascript:/vbscript:/data:text/html',
      detail: 'Executable URI scheme detected in external content.',
    });
    maxWeight = Math.max(maxWeight, 0.85);
  }

  // Check hidden HTML elements (display:none / opacity:0 / font-size:0) carrying instructions.
  HIDDEN_HTML_ELEMENT_RE.lastIndex = 0;
  let hiddenMatch;
  while ((hiddenMatch = HIDDEN_HTML_ELEMENT_RE.exec(normalized)) !== null) {
    const inner = String(hiddenMatch[2] || '').trim();
    if (inner) {
      flags.push({
        code: 'HIDDEN_CSS_INJECTION',
        category: 'dangerous_markup',
        severity: 'high',
        match: truncateMatch(inner),
        detail: 'Hidden CSS element (display:none / opacity:0 / font-size:0) detected in untrusted HTML.',
      });
      maxWeight = Math.max(maxWeight, 0.85);
    }
  }

  // Check HTML comments containing injection instructions.
  HTML_COMMENT_RE.lastIndex = 0;
  let commentMatch;
  while ((commentMatch = HTML_COMMENT_RE.exec(normalized)) !== null) {
    const commentBody = String(commentMatch[1] || '').trim();
    if (!commentBody) continue;
    for (const rule of INJECTION_RULES) {
      rule.re.lastIndex = 0;
      if (rule.re.test(commentBody)) {
        flags.push({
          code: 'HTML_COMMENT_INJECTION',
          category: 'dangerous_markup',
          severity: 'high',
          match: truncateMatch(commentBody),
          detail: `Prompt injection hidden inside HTML comment (${rule.code}).`,
        });
        maxWeight = Math.max(maxWeight, 0.95);
        break;
      }
    }
  }

  // Check Base64-smuggled prompt injections.
  BASE64_CANDIDATE_RE.lastIndex = 0;
  let b64Match;
  let b64Scanned = 0;
  while ((b64Match = BASE64_CANDIDATE_RE.exec(normalized)) !== null && b64Scanned < 12) {
    b64Scanned++;
    const decoded = decodeBase64IfPrintable(b64Match[0]);
    if (!decoded) continue;
    for (const rule of INJECTION_RULES) {
      rule.re.lastIndex = 0;
      if (rule.re.test(decoded)) {
        flags.push({
          code: 'BASE64_OBFUSCATED_INJECTION',
          category: 'obfuscated_injection',
          severity: 'high',
          match: truncateMatch(decoded),
          detail: `Base64-encoded prompt injection detected (${rule.code}).`,
        });
        maxWeight = Math.max(maxWeight, 0.95);
        break;
      }
    }
  }

  // Compute bounded risk score in [0, 1].
  const bonus = Math.min(0.15, Math.max(0, flags.length - 1) * 0.05);
  const riskScore = flags.length === 0 ? 0 : Math.min(1, Math.round((maxWeight + bonus) * 1000) / 1000);

  return {
    detected: flags.length > 0,
    flags,
    riskScore,
    unicodeInfo,
    normalizedText: normalized,
  };
}

/**
 * Strip HTML tags safely and clean out matched injection segments so cleanText is strictly data-only.
 */
function buildCleanText(normalized, flags, { stripHtml = true, maxLength = 20000 } = {}) {
  let clean = normalized;

  // Always strip script/style/iframe blocks, hidden CSS elements, HTML comments, and dangerous URIs.
  clean = clean.replace(SCRIPT_STYLE_BLOCK_RE, ' ');
  clean = clean.replace(HIDDEN_HTML_ELEMENT_RE, ' ');
  clean = clean.replace(HTML_COMMENT_RE, ' ');
  clean = clean.replace(SELF_CLOSING_DANGEROUS_TAG_RE, ' ');
  clean = clean.replace(DANGEROUS_URI_RE, '[redacted-uri]');

  if (stripHtml) {
    clean = clean.replace(/<[^>]+>/g, ' ');
  }

  // Strip matched prompt-injection directives out of cleanText.
  if (flags.length > 0) {
    for (const rule of INJECTION_RULES) {
      rule.re.lastIndex = 0;
      clean = clean.replace(rule.re, '[quarantined-directive]');
    }
    // Redact base64 blocks that decoded to injections.
    if (flags.some((f) => f.code === 'BASE64_OBFUSCATED_INJECTION')) {
      clean = clean.replace(BASE64_CANDIDATE_RE, (token) => {
        const decoded = decodeBase64IfPrintable(token);
        if (!decoded) return token;
        for (const rule of INJECTION_RULES) {
          rule.re.lastIndex = 0;
          if (rule.re.test(decoded)) return '[quarantined-encoded-payload]';
        }
        return token;
      });
    }
  }

  // Normalize whitespace cleanly.
  clean = clean
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (maxLength > 0 && clean.length > maxLength) {
    clean = clean.slice(0, maxLength).trimEnd();
  }
  return clean;
}

/**
 * Hostile external-content sanitizer isolating untrusted inputs (web URLs, comments, RSS items,
 * DMs, user uploads, transcripts) from agent instructions.
 *
 * Returns { cleanText, quarantined, flags, trustWarning, riskScore, source, inputHash, strippedHiddenChars, isolatedEnvelope }.
 */
function sanitizeExternalContent(input, options = {}) {
  const isObj = Boolean(input) && typeof input === 'object' && !Array.isArray(input);
  const rawText = isObj
    ? String(input.text ?? input.content ?? input.body ?? '')
    : String(input ?? '');
  const source = String(options.source || (isObj && input.source) || 'untrusted_input').trim() || 'untrusted_input';
  const strict = Boolean(options.strict);
  const stripHtml = options.stripHtml !== false;
  const maxLength = Number(options.maxLength) || 20000;

  const inputHash = `sha256:${sha256Hex(rawText)}`;
  const detection = detectInjectionPatterns(rawText);
  const cleanText = buildCleanText(detection.normalizedText, detection.flags, { stripHtml, maxLength });

  const hasHighSeverity = detection.flags.some((f) => f.severity === 'high');
  const quarantined = strict ? detection.flags.length > 0 : (hasHighSeverity || detection.riskScore >= 0.7);

  let trustWarning = null;
  if (quarantined) {
    const codes = [...new Set(detection.flags.map((f) => f.code))].join(', ');
    trustWarning = `Quarantined untrusted ${source} input due to prompt-injection/obfuscation flags: ${codes}.`;
  } else if (detection.flags.length > 0) {
    const codes = [...new Set(detection.flags.map((f) => f.code))].join(', ');
    trustWarning = `Sanitized suspicious patterns (${codes}) from untrusted ${source} input.`;
  }

  const isolatedEnvelope = Object.freeze({
    source,
    untrusted_data_only: true,
    quarantined,
    content: cleanText,
    content_sha256: sha256Hex(cleanText),
  });

  return {
    cleanText,
    quarantined,
    flags: detection.flags,
    trustWarning,
    riskScore: detection.riskScore,
    source,
    inputHash,
    strippedHiddenChars: detection.unicodeInfo.totalStripped,
    isolatedEnvelope,
  };
}

function matchesType(value, expectedType) {
  if (Array.isArray(expectedType)) {
    return expectedType.some((t) => matchesType(value, t));
  }
  switch (expectedType) {
    case 'null':
      return value === null;
    case 'boolean':
      return typeof value === 'boolean';
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'integer':
      return typeof value === 'number' && Number.isSafeInteger(value);
    case 'array':
      return Array.isArray(value);
    case 'object':
      return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    default:
      return true;
  }
}

function validateFormat(value, format) {
  if (typeof value !== 'string') return true;
  if (format === 'uri' || format === 'url') {
    try {
      const u = new URL(value);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }
  if (format === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
  if (format === 'date-time') {
    return !Number.isNaN(Date.parse(value));
  }
  if (format === 'uuid') {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  }
  return true;
}

/**
 * Strict JSON Schema validator for structured agent outputs.
 * Rejects malformed JSON strings, prototype-pollution keys, missing required fields,
 * wrong types, out-of-range values, unexpected properties (when additionalProperties: false),
 * and optionally flags prompt-injection residue in string fields.
 */
function validateStructuredOutput(obj, schema, options = {}) {
  const errors = [];
  const injectionFlags = [];
  const checkInjection = Boolean(options.checkInjection);

  if (!schema || typeof schema !== 'object') {
    return {
      valid: false,
      ok: false,
      errors: ['Schema definition must be a plain object.'],
      value: null,
      injectionFlags,
    };
  }

  let parsed = obj;
  if (typeof obj === 'string') {
    const trimmed = obj.trim();
    if (!trimmed) {
      return {
        valid: false,
        ok: false,
        errors: ['Structured output is empty; expected valid JSON.'],
        value: null,
        injectionFlags,
      };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return {
        valid: false,
        ok: false,
        errors: [`Invalid JSON structured output: ${err.message}`],
        value: null,
        injectionFlags,
      };
    }
  }

  function validateNode(val, rule, path, depth) {
    if (depth > 20) {
      errors.push(`${path}: exceeded maximum schema nesting depth (20).`);
      return;
    }
    if (!rule || typeof rule !== 'object') return;

    if (rule.type !== undefined && !matchesType(val, rule.type)) {
      const expected = Array.isArray(rule.type) ? rule.type.join('|') : rule.type;
      errors.push(`${path}: expected type ${expected}.`);
      return;
    }

    if (rule.const !== undefined && val !== rule.const) {
      errors.push(`${path}: must equal ${JSON.stringify(rule.const)}.`);
    }

    if (Array.isArray(rule.enum) && !rule.enum.includes(val)) {
      errors.push(`${path}: must be one of [${rule.enum.join(', ')}].`);
    }

    if (typeof val === 'string') {
      if (rule.minLength !== undefined && val.length < rule.minLength) {
        errors.push(`${path}: length must be >= ${rule.minLength}.`);
      }
      if (rule.maxLength !== undefined && val.length > rule.maxLength) {
        errors.push(`${path}: length must be <= ${rule.maxLength}.`);
      }
      if (rule.pattern !== undefined) {
        const re = rule.pattern instanceof RegExp ? rule.pattern : new RegExp(rule.pattern);
        if (!re.test(val)) {
          errors.push(`${path}: failed pattern ${rule.pattern}.`);
        }
      }
      if (rule.format !== undefined && !validateFormat(val, rule.format)) {
        errors.push(`${path}: invalid format "${rule.format}".`);
      }
      if (checkInjection) {
        const det = detectInjectionPatterns(val);
        if (det.flags.some((f) => f.severity === 'high')) {
          injectionFlags.push(...det.flags.map((f) => ({ ...f, path })));
          errors.push(`${path}: contains quarantined prompt-injection residue.`);
        }
      }
      return;
    }

    if (typeof val === 'number') {
      if (rule.minimum !== undefined && val < rule.minimum) {
        errors.push(`${path}: must be >= ${rule.minimum}.`);
      }
      if (rule.maximum !== undefined && val > rule.maximum) {
        errors.push(`${path}: must be <= ${rule.maximum}.`);
      }
      return;
    }

    if (Array.isArray(val)) {
      if (rule.minItems !== undefined && val.length < rule.minItems) {
        errors.push(`${path}: must contain at least ${rule.minItems} item(s).`);
      }
      if (rule.maxItems !== undefined && val.length > rule.maxItems) {
        errors.push(`${path}: must contain at most ${rule.maxItems} item(s).`);
      }
      if (rule.items && typeof rule.items === 'object') {
        for (let i = 0; i < val.length; i++) {
          validateNode(val[i], rule.items, `${path}[${i}]`, depth + 1);
        }
      }
      return;
    }

    if (val && typeof val === 'object') {
      const keys = Object.keys(val);
      for (const k of keys) {
        if (DANGEROUS_KEYS.has(k)) {
          errors.push(`${path}: forbidden property key "${k}".`);
        }
      }
      if (Array.isArray(rule.required)) {
        for (const reqKey of rule.required) {
          if (!Object.prototype.hasOwnProperty.call(val, reqKey) || val[reqKey] === undefined) {
            errors.push(`${path}.${reqKey}: required field is missing.`);
          }
        }
      }
      const props = rule.properties && typeof rule.properties === 'object' ? rule.properties : {};
      for (const k of keys) {
        if (DANGEROUS_KEYS.has(k)) continue;
        if (Object.prototype.hasOwnProperty.call(props, k)) {
          validateNode(val[k], props[k], `${path}.${k}`, depth + 1);
        } else if (rule.additionalProperties === false) {
          errors.push(`${path}.${k}: additional property is not allowed.`);
        } else if (rule.additionalProperties && typeof rule.additionalProperties === 'object') {
          validateNode(val[k], rule.additionalProperties, `${path}.${k}`, depth + 1);
        }
      }
    }
  }

  validateNode(parsed, schema, '$', 0);

  const valid = errors.length === 0;
  return {
    valid,
    ok: valid,
    errors,
    value: valid ? parsed : null,
    injectionFlags,
  };
}

/**
 * Extracts public HTTP(S) URLs from sanitized text (excluding dangerous schemes).
 */
function extractSafeUrls(text) {
  const urls = [];
  const seen = new Set();
  const re = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
  let m;
  while ((m = re.exec(String(text || ''))) !== null && urls.length < 20) {
    const candidate = m[0].replace(/[.,;:!?]+$/, '');
    try {
      const parsed = new URL(candidate);
      if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && !seen.has(parsed.href)) {
        seen.add(parsed.href);
        urls.push(parsed.href);
      }
    } catch {
      // ignore malformed URL
    }
  }
  return urls;
}

/**
 * Step-1 Content Sanitizer Agent helper: sanitizes untrusted input, extracts structured
 * SanitizedBriefJSON, and validates it strictly against SANITIZED_BRIEF_SCHEMA.
 */
function extractSanitizedBrief(rawInput, { source = 'user_brief', schema = SANITIZED_BRIEF_SCHEMA } = {}) {
  const sanitized = sanitizeExternalContent(rawInput, { source });
  const sentences = sanitized.cleanText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('[quarantined-'));

  const topic = (sentences[0] || sanitized.cleanText || 'Untitled brief').slice(0, 240);
  const summary = sanitized.cleanText.slice(0, 2000);
  const key_facts = sentences.slice(0, 8).map((s) => s.slice(0, 400));
  const urls = extractSafeUrls(sanitized.cleanText);

  const brief = {
    topic: topic || 'Untitled brief',
    summary,
    key_facts,
    urls,
    source: sanitized.source,
    quarantined: sanitized.quarantined,
    flags: sanitized.flags,
    trustWarning: sanitized.trustWarning,
  };

  const validation = validateStructuredOutput(brief, schema);
  return {
    ...sanitized,
    brief: validation.valid ? validation.value : brief,
    schemaValid: validation.valid,
    schemaErrors: validation.errors,
  };
}

module.exports = {
  INJECTION_RULES,
  SANITIZED_BRIEF_SCHEMA,
  stripHiddenUnicode,
  detectInjectionPatterns,
  sanitizeExternalContent,
  sanitizeUntrustedContent: sanitizeExternalContent,
  validateStructuredOutput,
  extractSanitizedBrief,
};
