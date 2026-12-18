'use strict';

// Phase 5 AI Creation Suite — Persistent Copilot Chat (PZ-071),
// Multi-Step Research-to-Post Generator (PZ-072), AI Thread Splitter (PZ-073),
// and SSRF-Safe URL Article Extractor (PZ-074).
// Integrates directly with orchestrator.js, sanitizer.js, evaluator.js, and llm-providers.js.

const crypto = require('node:crypto');
const dns = require('node:dns');
const net = require('node:net');
const {
  countGraphemes,
  isPrivateOrSpecialIp,
  verifyPublicDnsHost,
} = require('../direct-publishers');
const {
  normalizePlatformName,
  getChannelSpec,
} = require('../channels/registry');
const {
  sanitizeExternalContent,
  validateStructuredOutput,
} = require('./sanitizer');
const {
  evaluateCandidate,
  resolvePlatformLimit,
  measurePlatformLength,
  CANDIDATE_DRAFT_SCHEMA,
} = require('./evaluator');
const {
  SOCIAL_OS_MIGRATION_SQL,
  createSocialOsOrchestrator,
} = require('./orchestrator');
const {
  createLlmRouter,
  assertSafeProviderEndpoint,
  redactSecrets,
} = require('./llm-providers');

const DEFAULT_TIMEOUT_MS = 15000;
const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MiB max article HTML
const ALLOWED_COPILOT_ACTIONS = new Set(['chat', 'plan', 'draft', 'rewrite', 'propose_schedule']);
const COPILOT_CHAT_PROVIDER = 'ollama';
const COPILOT_CHAT_HISTORY_TURNS = 8;
const COPILOT_CHAT_HISTORY_BUDGET = 6000;
const COPILOT_CHAT_TURN_LIMIT = 1500;
const COPILOT_CHAT_RESPONSE_LIMIT = 8000;
const COPILOT_CHAT_SYSTEM_PROMPT =
  'You are OmniSocial Copilot in chat-only mode. Answer the conversation directly. ' +
  'You have no tools, account access, or ability to create drafts, publish, schedule, approve, or send messages. ' +
  'Do not claim that you checked private data or completed an action. Offer guidance or text in the chat only. ' +
  'Use the language the user writes in. Be clear about uncertainty.';

const ALLOWED_FORMATS = new Set(['one_short', 'one_long', 'thread_short', 'thread_long']);
const ALLOWED_VOICES = new Set(['personal', 'company']);

// Curated zero-slop hook library for PZ-072 Research-to-Post
const HOOK_LIBRARY = Object.freeze([
  {
    id: 'hk_lessons_personal',
    category: 'lessons',
    voice: 'personal',
    keywords: ['build', 'ship', 'launch', 'mistake', 'learn', 'engineering', 'product'],
    template: 'Three practical takeaways from working closely on {{topic}}:',
  },
  {
    id: 'hk_lessons_company',
    category: 'lessons',
    voice: 'company',
    keywords: ['build', 'ship', 'launch', 'team', 'workflow', 'product'],
    template: 'What our team learned after auditing {{topic}}:',
  },
  {
    id: 'hk_breakdown_personal',
    category: 'breakdown',
    voice: 'personal',
    keywords: ['how', 'guide', 'architecture', 'system', 'process', 'ai', 'agent', 'social'],
    template: 'A plain-English breakdown of {{topic}} without the hype:',
  },
  {
    id: 'hk_breakdown_company',
    category: 'breakdown',
    voice: 'company',
    keywords: ['how', 'guide', 'architecture', 'system', 'process', 'ai', 'agent', 'social'],
    template: 'How we approach {{topic}} step by step:',
  },
  {
    id: 'hk_checklist_any',
    category: 'checklist',
    voice: 'both',
    keywords: ['check', 'audit', 'security', 'review', 'plan', 'schedule', 'growth'],
    template: 'A short checklist before you ship anything around {{topic}}:',
  },
  {
    id: 'hk_question_any',
    category: 'question',
    voice: 'both',
    keywords: ['compare', 'debate', 'choice', 'trend', 'strategy', 'content'],
    template: 'What is the biggest bottleneck your team hits with {{topic}}?',
  },
  {
    id: 'hk_direct_any',
    category: 'direct',
    voice: 'both',
    keywords: [],
    template: 'Field notes on {{topic}}:',
  },
]);

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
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

function makeError(message, { code = 'COPILOT_ERROR', statusCode = 400 } = {}) {
  const err = new Error(message);
  err.code = code;
  err.statusCode = statusCode;
  return err;
}

function ensureSocialOsTables(db) {
  if (!db || typeof db.exec !== 'function') return;
  try {
    db.exec(SOCIAL_OS_MIGRATION_SQL);
  } catch { /* ignore if read-only */ }
}

function resolveCanonicalPlatform(platform) {
  const norm = normalizePlatformName(platform);
  if (norm) return norm;
  const raw = String(platform || '').trim();
  if (!raw) return 'Bluesky';
  const lower = raw.toLowerCase();
  if (lower === 'x' || lower === 'twitter' || lower === 'x (twitter)') return 'X (Twitter)';
  return raw;
}

function getEffectivePlatformLimit(platform, overrideMaxChars = null) {
  if (Number.isFinite(Number(overrideMaxChars)) && Number(overrideMaxChars) >= 40) {
    const info = resolvePlatformLimit(platform);
    return {
      ...info,
      maxChars: Math.min(50000, Math.floor(Number(overrideMaxChars))),
    };
  }
  return resolvePlatformLimit(platform);
}

function measureTextForPlatform(text, platform, overrideMaxChars = null) {
  const limitInfo = getEffectivePlatformLimit(platform, overrideMaxChars);
  const measured = measurePlatformLength(text, limitInfo);
  const graphemes = countGraphemes(text);
  const weighted = limitInfo.isX ? measured.length : graphemes;
  const effectiveLen = limitInfo.isX ? weighted : graphemes;
  return {
    length: effectiveLen,
    graphemes,
    weighted,
    maxChars: limitInfo.maxChars,
    withinLimit: effectiveLen > 0 && effectiveLen <= limitInfo.maxChars,
    isX: limitInfo.isX,
  };
}

function trimToPlatformLimit(text, platform, maxCharsOverride = null) {
  const limitInfo = getEffectivePlatformLimit(platform, maxCharsOverride);
  const max = limitInfo.maxChars;
  let candidate = String(text || '').trim();
  if (!candidate) return '';
  let m = measureTextForPlatform(candidate, platform, max);
  if (m.withinLimit) return candidate;

  // Binary search / word-boundary trim so weighted X lengths & graphemes always fit strictly
  const words = candidate.split(/\s+/);
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (measureTextForPlatform(`${next}…`, platform, max).withinLimit) {
      out = next;
    } else {
      break;
    }
  }
  if (out) return `${out}…`;

  // Single long token fallback
  let chars = [...candidate];
  while (chars.length > 1 && !measureTextForPlatform(`${chars.join('')}…`, platform, max).withinLimit) {
    chars.pop();
  }
  return chars.length ? `${chars.join('')}…` : candidate.slice(0, Math.max(1, max));
}

function stripAiSlopPhrases(text) {
  return String(text || '')
    .replace(/\bgame[\s-]changer\b/gi, 'practical shift')
    .replace(/\brevolutionize\b/gi, 'improve')
    .replace(/\bdelve into\b/gi, 'examine')
    .replace(/\bin today'?s fast[\s-]paced world\b/gi, 'today')
    .replace(/\bunlock the power of\b/gi, 'use')
    .replace(/\bskyrocket your\b/gi, 'grow your')
    .replace(/\bunleash the beast\b/gi, 'build momentum')
    .replace(/\btapestry of\b/gi, 'mix of')
    .replace(/\btestament to\b/gi, 'evidence of')
    .replace(/\belevate your journey\b/gi, 'improve your workflow')
    .replace(/\bsupercharge your workflow\b/gi, 'speed up your workflow')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// PZ-073: AI Thread Splitter (280c X / 300c Bluesky / 500c Threads/Mastodon)
// ---------------------------------------------------------------------------
function deterministicSplitIntoChunks(text, platform, maxChars, {
  includeHook = false,
  includeCta = false,
  ctaText = '',
  numbering = 'fraction',
} = {}) {
  const clean = stripAiSlopPhrases(String(text || '').replace(/\r\n?/g, '\n').trim());
  if (!clean) return [];

  // Reserve room for numbering prefix like "12/12 " (up to 7 chars)
  const reserve = numbering === 'none' ? 0 : 8;
  const bodyLimit = Math.max(40, maxChars - reserve);

  // Split by paragraphs first, then sentences, then words
  const paragraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const atomicUnits = [];
  for (const para of paragraphs) {
    if (measureTextForPlatform(para, platform, bodyLimit).withinLimit) {
      atomicUnits.push(para);
      continue;
    }
    const sentences = para.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    for (const s of sentences) {
      if (measureTextForPlatform(s, platform, bodyLimit).withinLimit) {
        atomicUnits.push(s);
      } else {
        // Hard word-level split for very long sentences
        const words = s.split(/\s+/);
        let cur = '';
        for (const w of words) {
          const next = cur ? `${cur} ${w}` : w;
          if (measureTextForPlatform(next, platform, bodyLimit).withinLimit) {
            cur = next;
          } else {
            if (cur) atomicUnits.push(cur);
            // If single word exceeds limit, slice cleanly
            if (!measureTextForPlatform(w, platform, bodyLimit).withinLimit) {
              cur = trimToPlatformLimit(w, platform, bodyLimit);
            } else {
              cur = w;
            }
          }
        }
        if (cur) atomicUnits.push(cur);
      }
    }
  }

  const rawSegments = [];
  let current = '';
  for (const unit of atomicUnits) {
    if (!current) {
      current = unit;
    } else {
      const joined = `${current}\n\n${unit}`;
      if (measureTextForPlatform(joined, platform, bodyLimit).withinLimit) {
        current = joined;
      } else {
        const inlineJoined = `${current} ${unit}`;
        if (measureTextForPlatform(inlineJoined, platform, bodyLimit).withinLimit) {
          current = inlineJoined;
        } else {
          rawSegments.push(current);
          current = unit;
        }
      }
    }
  }
  if (current) rawSegments.push(current);

  const items = rawSegments.map((body, idx) => ({
    role: idx === 0 && includeHook ? 'hook' : 'body',
    body,
  }));

  if (includeHook && items.length > 0) {
    const firstSentence = items[0].body.split(/(?<=[.!?])\s+/)[0] || items[0].body;
    const hookLead = `Thread: ${firstSentence.slice(0, Math.max(40, bodyLimit - 24))}`;
    if (items.length === 1 || items[0].body.length > Math.floor(bodyLimit * 0.7)) {
      if (measureTextForPlatform(hookLead, platform, bodyLimit).withinLimit && items[0].body !== hookLead) {
        items[0].role = 'hook';
      }
    }
  }

  if (includeCta) {
    const finalCta = stripAiSlopPhrases(
      ctaText && String(ctaText).trim()
        ? String(ctaText).trim()
        : 'Follow for more practical notes, and reply with the workflow edge case you want broken down next.'
    );
    items.push({
      role: 'cta',
      body: trimToPlatformLimit(finalCta, platform, bodyLimit),
    });
  }

  const total = items.length;
  return items.map((item, idx) => {
    const prefix = numbering === 'none' ? '' : `${idx + 1}/${total} `;
    let combined = `${prefix}${item.body}`.trim();
    if (!measureTextForPlatform(combined, platform, maxChars).withinLimit) {
      const allowedBody = Math.max(20, maxChars - prefix.length);
      combined = `${prefix}${trimToPlatformLimit(item.body, platform, allowedBody)}`.trim();
    }
    const m = measureTextForPlatform(combined, platform, maxChars);
    return {
      index: idx + 1,
      total,
      role: item.role,
      text: combined,
      char_count: m.graphemes,
      weighted_length: m.weighted,
      within_limit: m.withinLimit,
    };
  });
}

async function splitThread({
  text,
  platform = 'X',
  maxChars = null,
  includeHook = true,
  includeCta = true,
  ctaText = '',
  numbering = 'fraction',
  provider = null,
  model = null,
  llmRouter = null,
} = {}) {
  const raw = String(text || '').trim();
  if (!raw) {
    throw makeError('text is required to split into a thread.', { code: 'INVALID_INPUT', statusCode: 400 });
  }

  const sanitized = sanitizeExternalContent(raw, { source: 'thread_split_input' });
  if (sanitized.quarantined) {
    return {
      ok: false,
      quarantined: true,
      code: 'INPUT_QUARANTINED',
      error: sanitized.trustWarning || 'Thread input quarantined due to prompt-injection patterns.',
      sanitization: {
        quarantined: true,
        flags: sanitized.flags,
        trust_warning: sanitized.trustWarning,
      },
      segments: [],
      thread_items: [],
    };
  }

  const canonicalPlatform = resolveCanonicalPlatform(platform);
  const limitInfo = getEffectivePlatformLimit(canonicalPlatform, maxChars);
  const targetMax = limitInfo.maxChars;
  let chosenProvider = 'rule_fallback';
  let chosenModel = 'rule-based/deterministic-v1';
  let degraded = false;
  let segments = null;

  // Attempt LLM context-aware split with up to 4 shrink-retry loops (Postiz PZ-073 parity)
  if (llmRouter && typeof llmRouter.complete === 'function') {
    let feedback = '';
    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = await llmRouter.complete({
        provider,
        model,
        taskType: 'thread_split',
        maxChars: targetMax,
        responseFormat: 'json',
        systemPrompt: [
          `Split the provided article into a coherent social thread for ${canonicalPlatform}.`,
          `Every segment MUST be <= ${targetMax} characters including numbering (${numbering === 'none' ? 'no numbering' : 'e.g. 1/N '}).`,
          includeHook ? 'Start segment 1 with a clear, non-hype hook.' : '',
          includeCta ? 'End the last segment with a clear, practical call to action.' : '',
          'Return strict JSON: {"segments":["..."]}. Preserve factual wording; do not use hype phrases.',
          feedback,
        ].filter(Boolean).join(' '),
        messages: [{ role: 'user', content: sanitized.cleanText }],
      });

      if (res) {
        chosenProvider = res.provider || chosenProvider;
        chosenModel = res.model || chosenModel;
        degraded = Boolean(res.degraded);
      }

      if (res && !res.degraded && res.json && Array.isArray(res.json.segments) && res.json.segments.length > 0) {
        const cleanedList = res.json.segments
          .map((s) => stripAiSlopPhrases(String(s || '').trim()))
          .filter(Boolean);
        if (cleanedList.length > 0) {
          const oversized = cleanedList.filter((s) => !measureTextForPlatform(s, canonicalPlatform, targetMax).withinLimit);
          if (oversized.length === 0) {
            const total = cleanedList.length;
            segments = cleanedList.map((segText, idx) => {
              const needsNum = numbering !== 'none' && !/^\d+\/\d+\s/.test(segText);
              const numbered = needsNum ? `${idx + 1}/${total} ${segText}` : segText;
              const finalText = measureTextForPlatform(numbered, canonicalPlatform, targetMax).withinLimit
                ? numbered
                : trimToPlatformLimit(numbered, canonicalPlatform, targetMax);
              const m = measureTextForPlatform(finalText, canonicalPlatform, targetMax);
              return {
                index: idx + 1,
                total,
                role: idx === 0 && includeHook ? 'hook' : (idx === total - 1 && includeCta ? 'cta' : 'body'),
                text: finalText,
                char_count: m.graphemes,
                weighted_length: m.weighted,
                within_limit: m.withinLimit,
              };
            });
            break;
          }
          feedback = `Attempt ${attempt} had ${oversized.length} segment(s) exceeding ${targetMax} chars. Shorten every segment strictly under ${targetMax - 12} chars.`;
        }
      } else {
        // Degraded or unreachable LLM -> fall straight through to deterministic splitter
        break;
      }
    }
  }

  if (!segments || !segments.length) {
    segments = deterministicSplitIntoChunks(sanitized.cleanText, canonicalPlatform, targetMax, {
      includeHook,
      includeCta,
      ctaText,
      numbering,
    });
  }

  return {
    ok: true,
    platform: canonicalPlatform,
    max_chars: targetMax,
    count: segments.length,
    provider: chosenProvider,
    model: chosenModel,
    degraded,
    segments,
    thread_items: segments.map((s) => s.text),
  };
}

// ---------------------------------------------------------------------------
// PZ-074: SSRF-Safe URL Article Extractor (zero external packages)
// ---------------------------------------------------------------------------
async function validateArticleUrl(rawUrl, lookupImpl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'URL is required.' };
  }
  const value = rawUrl.trim();
  if (value.length > 2048 || /[\u0000-\u001F\u007F\s\\]/.test(value)) {
    return { ok: false, error: 'URL contains disallowed whitespace or control characters.' };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: 'Invalid article URL.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Article URL must use http:// or https://.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Article URL must not embed credentials.' };
  }
  const strippedHost = parsed.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(strippedHost) && isPrivateOrSpecialIp(strippedHost)) {
    return { ok: false, error: `SSRF blocked: private or reserved IP "${parsed.hostname}" is disallowed.` };
  }
  const dnsCheck = await verifyPublicDnsHost(parsed.href, lookupImpl);
  if (!dnsCheck.ok) {
    return { ok: false, error: `SSRF blocked: ${dnsCheck.error}` };
  }
  return { ok: true, url: parsed.href };
}

function decodeHtmlEntities(raw) {
  return String(raw || '')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0x20 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp >= 0x20 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function extractMetaContent(html, attrName, attrVal) {
  const re1 = new RegExp(`<meta\\b[^>]*\\b${attrName}\\s*=\\s*["']${attrVal}["'][^>]*\\bcontent\\s*=\\s*["']([^"']*)["'][^>]*>`, 'i');
  const m1 = re1.exec(html);
  if (m1 && m1[1]) return decodeHtmlEntities(m1[1]).trim();
  const re2 = new RegExp(`<meta\\b[^>]*\\bcontent\\s*=\\s*["']([^"']*)["'][^>]*\\b${attrName}\\s*=\\s*["']${attrVal}["'][^>]*>`, 'i');
  const m2 = re2.exec(html);
  if (m2 && m2[1]) return decodeHtmlEntities(m2[1]).trim();
  return '';
}

function extractArticleFromHtml(rawHtml, sourceUrl = '') {
  const html = String(rawHtml || '');
  const ogTitle = extractMetaContent(html, 'property', 'og:title');
  const titleTag = (/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '';
  const h1Tag = (/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || [])[1] || '';
  const title = decodeHtmlEntities(ogTitle || h1Tag.replace(/<[^>]+>/g, ' ') || titleTag)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);

  const description = (
    extractMetaContent(html, 'property', 'og:description')
    || extractMetaContent(html, 'name', 'description')
    || ''
  ).replace(/\s+/g, ' ').trim().slice(0, 600);

  const byline = (
    extractMetaContent(html, 'name', 'author')
    || extractMetaContent(html, 'property', 'article:author')
    || ''
  ).replace(/\s+/g, ' ').trim().slice(0, 160);

  let siteName = extractMetaContent(html, 'property', 'og:site_name');
  if (!siteName && sourceUrl) {
    try { siteName = new URL(sourceUrl).hostname.replace(/^www\./, ''); } catch { /* ignore */ }
  }

  // Prefer <article> or <main> region when present
  const articleMatch = /<article\b[^>]*>([\s\S]*?)<\/article>/i.exec(html)
    || /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  let bodyRegion = articleMatch ? articleMatch[1] : html;

  // Strip non-content elements and hidden CSS blocks
  bodyRegion = bodyRegion
    .replace(/<(script|style|noscript|svg|iframe|nav|footer|aside|form)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[a-z0-9]+\b[^>]*style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\D|$))[^"']*["'][^>]*>[\s\S]*?<\/[a-z0-9]+>/gi, ' ');

  // Extract structured headings + paragraphs
  const blocks = [];
  const blockRe = /<(h[1-4]|p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = blockRe.exec(bodyRegion)) !== null && blocks.length < 120) {
    const cleaned = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length >= 20 || /^h[1-4]$/i.test(m[1])) {
      if (cleaned) blocks.push(cleaned);
    }
  }

  const body = (blocks.length
    ? blocks.join('\n\n')
    : decodeHtmlEntities(bodyRegion.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
  ).slice(0, 16000);

  const summary = description || blocks.slice(0, 2).join(' ').slice(0, 420) || body.slice(0, 420);
  const words = body ? body.split(/\s+/).filter(Boolean).length : 0;

  return {
    title: title || 'Untitled Article',
    description,
    summary,
    body,
    word_count: words,
    byline,
    site_name: siteName || '',
  };
}

function saveDraftPosts(db, { userId, workspaceId, drafts, creationMethod = 'copilot', sourceMeta = {} }) {
  if (!db || !Number.isInteger(userId) || userId <= 0 || !Array.isArray(drafts) || !drafts.length) {
    return [];
  }
  const postGroupId = makeId('pgrp');
  const stmt = db.prepare(
    `INSERT INTO posts (
       user_id, workspace_id, author_id, platform, text, status, post_type,
       thread_items, platform_meta, creation_method, post_group_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const saved = [];
  for (const draft of drafts) {
    // HARD INVARIANT: Copilot / AI Suite NEVER writes 'ready' or 'posted'! Strictly 'draft' or 'review'.
    const safeStatus = draft.status === 'review' ? 'review' : 'draft';
    const platform = resolveCanonicalPlatform(draft.platform);
    const threadItems = Array.isArray(draft.thread_items) ? draft.thread_items : [];
    const postType = draft.post_type || 'post';
    const meta = JSON.stringify({
      ...sourceMeta,
      ...(draft.platform_meta && typeof draft.platform_meta === 'object' ? draft.platform_meta : {}),
      evaluator_score: draft.evaluator?.score ?? draft.evaluator_score ?? null,
    });
    const info = stmt.run(
      userId,
      workspaceId ?? null,
      userId,
      platform,
      String(draft.text || '').slice(0, 100000),
      safeStatus,
      postType,
      JSON.stringify(threadItems),
      meta,
      creationMethod,
      postGroupId
    );
    const id = Number(info.lastInsertRowid);
    draft.id = id;
    draft.status = safeStatus;
    saved.push({
      id,
      platform,
      status: safeStatus,
      text: draft.text,
      thread_items: threadItems,
      post_group_id: postGroupId,
    });
  }
  return saved;
}

async function extractUrlToPosts({
  url,
  htmlOverride = null,
  platforms = ['Bluesky', 'X', 'LinkedIn Profile'],
  variations = 3,
  saveDrafts = false,
  brandVoice = {},
  provider = null,
  model = null,
  workspaceId = null,
  userId = null,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  llmRouter = null,
  db = null,
} = {}) {
  const effectiveLookup = lookupImpl !== undefined ? lookupImpl : (fetchImpl === globalThis.fetch ? dns.promises.lookup : null);
  const urlCheck = await validateArticleUrl(url, effectiveLookup);
  if (!urlCheck.ok) {
    throw makeError(urlCheck.error, { code: 'SSRF_BLOCKED', statusCode: 400 });
  }

  let rawHtml = htmlOverride;
  if (rawHtml === null || rawHtml === undefined) {
    if (typeof fetchImpl !== 'function') {
      throw makeError('No fetch implementation available.', { code: 'FETCH_UNAVAILABLE', statusCode: 503 });
    }
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS) : null;
    try {
      const resp = await fetchImpl(urlCheck.url, {
        method: 'GET',
        redirect: 'error',
        headers: {
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.8',
          'User-Agent': 'OmniSocial-ArticleExtractor/1.0 (+https://omnisocial.local)',
        },
        signal: controller ? controller.signal : undefined,
      });
      if (!resp.ok) {
        throw makeError(`Failed to fetch article URL (HTTP ${resp.status}).`, { code: 'ARTICLE_FETCH_FAILED', statusCode: 502 });
      }
      rawHtml = typeof resp.text === 'function' ? await resp.text() : '';
      if (Buffer.byteLength(rawHtml, 'utf8') > MAX_HTML_BYTES) {
        throw makeError('Article HTML exceeds 2 MiB safety limit.', { code: 'ARTICLE_TOO_LARGE', statusCode: 413 });
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // First inspect raw HTML through Sanitizer to catch hidden CSS/HTML-comment prompt injections!
  const rawSanitized = sanitizeExternalContent(rawHtml, { source: 'web_url_html', stripHtml: true });
  const article = extractArticleFromHtml(rawHtml, urlCheck.url);
  const bodySanitized = sanitizeExternalContent(
    `${article.title}\n\n${article.summary}\n\n${article.body}`,
    { source: 'web_url' }
  );

  const combinedFlags = [...rawSanitized.flags, ...bodySanitized.flags];
  const quarantined = Boolean(rawSanitized.quarantined || bodySanitized.quarantined);
  const trustWarning = rawSanitized.trustWarning || bodySanitized.trustWarning || null;

  if (quarantined) {
    return {
      ok: false,
      quarantined: true,
      code: 'URL_CONTENT_QUARANTINED',
      error: trustWarning || 'Extracted webpage contained hostile prompt-injection payload and was quarantined.',
      url: urlCheck.url,
      article: {
        title: article.title,
        description: article.description,
        summary: bodySanitized.cleanText.slice(0, 300),
        word_count: article.word_count,
        byline: article.byline,
        site_name: article.site_name,
      },
      sanitization: {
        quarantined: true,
        flags: combinedFlags,
        trust_warning: trustWarning,
      },
      drafts: [],
      saved_posts: [],
      provider: 'sanitizer',
      model: 'deterministic/sanitizer',
      degraded: false,
    };
  }

  const cleanTitle = sanitizeExternalContent(article.title, { source: 'web_url' }).cleanText || article.title;
  const cleanSummary = sanitizeExternalContent(article.summary, { source: 'web_url' }).cleanText || article.summary;
  const cleanBody = bodySanitized.cleanText;

  const targetPlatforms = (Array.isArray(platforms) && platforms.length ? platforms : ['Bluesky', 'X', 'LinkedIn Profile'])
    .slice(0, Math.max(1, Math.min(10, Number(variations) || 3)))
    .map(resolveCanonicalPlatform);

  let chosenProvider = 'rule_fallback';
  let chosenModel = 'rule-based/deterministic-v1';
  let degraded = false;
  const drafts = [];

  for (const platform of targetPlatforms) {
    const limitInfo = getEffectivePlatformLimit(platform);
    let draftText = '';
    let threadItems = [];
    let kind = 'single';

    if (llmRouter && typeof llmRouter.complete === 'function') {
      const llmRes = await llmRouter.complete({
        provider,
        model,
        taskType: 'url_extract',
        systemPrompt: `Write a factual, concise ${platform} post summarizing the article below. Strictly <= ${limitInfo.maxChars} chars. Include the source URL ${urlCheck.url}. Never invent statistics or use hype phrases.`,
        messages: [{ role: 'user', content: `Title: ${cleanTitle}\nSummary: ${cleanSummary}\nExcerpt: ${cleanBody.slice(0, 1500)}` }],
      });
      if (llmRes) {
        chosenProvider = llmRes.provider || chosenProvider;
        chosenModel = llmRes.model || chosenModel;
        degraded = Boolean(llmRes.degraded);
        if (!llmRes.degraded && llmRes.text) {
          draftText = stripAiSlopPhrases(llmRes.text);
        }
      }
    }

    if (!draftText) {
      const base = `${cleanTitle}\n\n${cleanSummary}\n\n${urlCheck.url}`;
      draftText = stripAiSlopPhrases(base);
    }

    // If platform is short-form and body is rich, also produce thread items when appropriate
    if (limitInfo.maxChars <= 500 && cleanBody.length > limitInfo.maxChars) {
      const splitRes = await splitThread({
        text: `${cleanTitle}. ${cleanBody.slice(0, 900)} Read more: ${urlCheck.url}`,
        platform,
        includeHook: true,
        includeCta: false,
        llmRouter: null, // deterministic guaranteed limits
      });
      if (splitRes.ok && splitRes.thread_items.length > 1) {
        kind = 'thread';
        threadItems = splitRes.thread_items.slice(0, 6);
        draftText = threadItems[0];
      }
    }

    draftText = trimToPlatformLimit(draftText, platform);
    const candidate = {
      platform,
      text: draftText,
      status: 'draft',
      thread_items: threadItems,
      platform_meta: {},
      confidence: degraded ? 0.68 : 0.86,
    };
    const ev = evaluateCandidate(candidate, {
      platform,
      brandVoice,
      briefText: cleanBody,
      allowedUrls: [urlCheck.url],
      degraded,
    });
    const schemaCheck = validateStructuredOutput(candidate, CANDIDATE_DRAFT_SCHEMA);

    drafts.push({
      ...candidate,
      kind,
      char_count: countGraphemes(draftText),
      max_chars: limitInfo.maxChars,
      schema_valid: schemaCheck.valid,
      evaluator: {
        score: ev.score,
        pass: ev.pass,
        confidence: ev.confidence,
        failure_reasons: ev.failure_reasons,
      },
    });
  }

  const savedPosts = saveDrafts
    ? saveDraftPosts(db, { userId, workspaceId, drafts, creationMethod: 'copilot', sourceMeta: { source: 'url_extractor', source_url: urlCheck.url } })
    : [];

  return {
    ok: true,
    url: urlCheck.url,
    article: {
      title: cleanTitle,
      description: article.description,
      summary: cleanSummary,
      word_count: article.word_count,
      byline: article.byline,
      site_name: article.site_name,
    },
    sanitization: {
      quarantined: false,
      flags: combinedFlags,
      trust_warning: trustWarning,
    },
    drafts,
    saved_posts: savedPosts,
    provider: chosenProvider,
    model: chosenModel,
    degraded,
  };
}

// ---------------------------------------------------------------------------
// PZ-072: Multi-Step Research-to-Post Generator
// (topic brief -> optional BYOK Tavily/Brave search -> Sanitizer -> Hook matching -> Drafts + Evaluator)
// ---------------------------------------------------------------------------
async function runOptionalWebSearch(topic, {
  searchProvider = 'none',
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  apiKey = '',
} = {}) {
  const provider = String(searchProvider || 'none').toLowerCase();
  if (provider === 'none' || !provider) {
    return { status: 'skipped', provider: 'none', sources: [], detail: 'Local $0 mode (no external web search requested).' };
  }
  const effectiveLookup = lookupImpl !== undefined ? lookupImpl : (fetchImpl === globalThis.fetch ? dns.promises.lookup : null);

  if (provider === 'tavily') {
    const key = apiKey || env.TAVILY_API_KEY || '';
    if (!key) {
      return { status: 'skipped', provider: 'tavily', sources: [], detail: 'TAVILY_API_KEY not configured (opt-in BYOK).' };
    }
    const endpoint = 'https://api.tavily.com/search';
    await assertSafeProviderEndpoint(endpoint, { allowLoopback: false, lookupImpl: effectiveLookup });
    try {
      const resp = await fetchImpl(endpoint, {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: key, query: topic.slice(0, 300), max_results: 3, search_depth: 'basic' }),
      });
      const raw = await resp.text();
      if (!resp.ok) {
        return { status: 'degraded', provider: 'tavily', sources: [], detail: redactSecrets(`Tavily HTTP ${resp.status}: ${raw.slice(0, 160)}`, [key]) };
      }
      const data = JSON.parse(raw || '{}');
      const sources = (Array.isArray(data.results) ? data.results : []).slice(0, 3).map((r) => ({
        title: String(r.title || '').slice(0, 200),
        url: String(r.url || '').slice(0, 500),
        snippet: String(r.content || r.snippet || '').slice(0, 600),
      }));
      return { status: 'ok', provider: 'tavily', sources, detail: `Fetched ${sources.length} Tavily source(s).` };
    } catch (err) {
      return { status: 'degraded', provider: 'tavily', sources: [], detail: redactSecrets(err.message || String(err), [key]) };
    }
  }

  if (provider === 'brave') {
    const key = apiKey || env.BRAVE_API_KEY || env.BRAVE_SEARCH_API_KEY || '';
    if (!key) {
      return { status: 'skipped', provider: 'brave', sources: [], detail: 'BRAVE_API_KEY not configured (opt-in BYOK).' };
    }
    const endpoint = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(topic.slice(0, 300))}&count=3`;
    await assertSafeProviderEndpoint(endpoint, { allowLoopback: false, lookupImpl: effectiveLookup });
    try {
      const resp = await fetchImpl(endpoint, {
        method: 'GET',
        redirect: 'error',
        headers: { Accept: 'application/json', 'X-Subscription-Token': key },
      });
      const raw = await resp.text();
      if (!resp.ok) {
        return { status: 'degraded', provider: 'brave', sources: [], detail: redactSecrets(`Brave HTTP ${resp.status}: ${raw.slice(0, 160)}`, [key]) };
      }
      const data = JSON.parse(raw || '{}');
      const results = data.web?.results || [];
      const sources = results.slice(0, 3).map((r) => ({
        title: String(r.title || '').slice(0, 200),
        url: String(r.url || '').slice(0, 500),
        snippet: String(r.description || '').slice(0, 600),
      }));
      return { status: 'ok', provider: 'brave', sources, detail: `Fetched ${sources.length} Brave source(s).` };
    } catch (err) {
      return { status: 'degraded', provider: 'brave', sources: [], detail: redactSecrets(err.message || String(err), [key]) };
    }
  }

  return { status: 'skipped', provider, sources: [], detail: `Unsupported search provider "${provider}"; continued locally.` };
}

function matchHooksForTopic(topic, voice = 'personal') {
  const lower = String(topic || '').toLowerCase();
  const cleanTopic = String(topic || 'this workflow').trim().slice(0, 90);
  const scored = HOOK_LIBRARY
    .filter((h) => h.voice === 'both' || h.voice === voice)
    .map((h) => {
      const hits = h.keywords.reduce((acc, kw) => acc + (lower.includes(kw) ? 1 : 0), 0);
      return { hook: h, score: hits + (h.voice === voice ? 0.5 : 0) };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map(({ hook }) => ({
    id: hook.id,
    category: hook.category,
    template: hook.template,
    adapted: hook.template.replace(/\{\{topic\}\}/g, cleanTopic),
  }));
}

async function researchToPost({
  topic,
  brief = '',
  platforms = ['Bluesky', 'LinkedIn Profile'],
  voice = 'personal',
  format = 'one_short',
  searchProvider = 'none',
  searchApiKey = '',
  saveDrafts = false,
  brandVoice = {},
  provider = null,
  model = null,
  workspaceId = null,
  userId = null,
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  llmRouter = null,
  db = null,
} = {}) {
  const rawTopic = String(topic || brief || '').trim();
  if (!rawTopic || rawTopic.length > 4000) {
    throw makeError('topic (or brief) is required (1–4000 chars).', { code: 'INVALID_TOPIC', statusCode: 400 });
  }
  const cleanVoice = ALLOWED_VOICES.has(voice) ? voice : 'personal';
  const cleanFormat = ALLOWED_FORMATS.has(format) ? format : 'one_short';
  const traceId = makeId('tr');
  const steps = [];

  // Step 1: Topic brief sanitization
  const topicSanitized = sanitizeExternalContent(rawTopic, { source: 'research_topic' });
  steps.push({
    step: 'topic_brief',
    status: topicSanitized.quarantined ? 'quarantined' : 'ok',
    detail: topicSanitized.quarantined
      ? topicSanitized.trustWarning
      : `Prepared ${cleanVoice}-voice ${cleanFormat} brief.`,
  });

  if (topicSanitized.quarantined) {
    return {
      ok: false,
      quarantined: true,
      trace_id: traceId,
      topic: topicSanitized.cleanText,
      provider: 'sanitizer',
      model: 'deterministic/sanitizer',
      degraded: false,
      steps,
      sources: [],
      sanitization: {
        quarantined: true,
        flags: topicSanitized.flags,
        trust_warning: topicSanitized.trustWarning,
      },
      matched_hooks: [],
      drafts: [],
      saved_posts: [],
      evaluator: { score: 0, pass: false, confidence: 0.98, failure_reasons: ['INPUT_QUARANTINED'] },
      cost_usd: 0,
    };
  }

  // Step 2: Optional BYOK web search (Tavily / Brave)
  const searchRes = await runOptionalWebSearch(topicSanitized.cleanText, {
    searchProvider,
    env,
    fetchImpl,
    lookupImpl,
    apiKey: searchApiKey,
  });
  steps.push({ step: 'web_search', status: searchRes.status, detail: searchRes.detail });

  // Step 3: Sanitize every external web search snippet (blocks indirect injection!)
  const cleanSources = [];
  const sourceFlags = [...topicSanitized.flags];
  for (const src of searchRes.sources) {
    const sCheck = sanitizeExternalContent(`${src.title}\n${src.snippet}`, { source: 'web_search_result' });
    if (sCheck.flags.length) sourceFlags.push(...sCheck.flags);
    if (!sCheck.quarantined) {
      cleanSources.push({
        title: sanitizeExternalContent(src.title, { source: 'web_search_result' }).cleanText,
        url: src.url,
        snippet: sanitizeExternalContent(src.snippet, { source: 'web_search_result' }).cleanText,
      });
    }
  }
  steps.push({
    step: 'sanitizer',
    status: 'ok',
    detail: `Validated topic + ${cleanSources.length}/${searchRes.sources.length} external search source(s).`,
  });

  // Step 4: Hook Library Matching
  const matchedHooks = matchHooksForTopic(topicSanitized.cleanText, cleanVoice);
  steps.push({
    step: 'hook_matching',
    status: 'ok',
    detail: `Matched ${matchedHooks.length} hook templates (${matchedHooks.map((h) => h.category).join(', ')}).`,
  });

  // Step 5: Platform-adapted draft generation
  const targetPlatforms = (Array.isArray(platforms) && platforms.length ? platforms : ['Bluesky', 'LinkedIn Profile'])
    .slice(0, 10)
    .map(resolveCanonicalPlatform);

  let chosenProvider = 'rule_fallback';
  let chosenModel = 'rule-based/deterministic-v1';
  let degraded = false;
  let totalCostUsd = 0;

  let researchInsights = null;
  if (llmRouter && typeof llmRouter.complete === 'function') {
    const res = await llmRouter.complete({
      provider,
      model,
      taskType: 'research',
      responseFormat: 'json',
      systemPrompt: [
        `You are a social media researcher writing in ${cleanVoice} voice (${cleanFormat} format).`,
        'Synthesize the sanitized topic and sources into grounded social insights. Never fabricate statistics or use hype phrases.',
        'Return strict JSON: {"hook":"...","summary":"...","key_points":["..."],"cta":"..."}.',
      ].join(' '),
      messages: [{
        role: 'user',
        content: JSON.stringify({
          topic: topicSanitized.cleanText,
          suggested_hook: matchedHooks[0]?.adapted || '',
          sources: cleanSources,
        }),
      }],
    });
    if (res) {
      chosenProvider = res.provider || chosenProvider;
      chosenModel = res.model || chosenModel;
      degraded = Boolean(res.degraded);
      totalCostUsd += Number(res.costUsd || 0);
      if (res.json) researchInsights = res.json;
    }
  }

  const leadHook = stripAiSlopPhrases(
    (researchInsights && researchInsights.hook) || matchedHooks[0]?.adapted || `Notes on ${topicSanitized.cleanText.slice(0, 80)}:`
  );
  const keyPoints = (researchInsights && Array.isArray(researchInsights.key_points) && researchInsights.key_points.length)
    ? researchInsights.key_points.map((p) => stripAiSlopPhrases(String(p)))
    : [
        `Clarify the concrete workflow impact of ${topicSanitized.cleanText.slice(0, 60)}.`,
        cleanSources[0]?.snippet
          ? cleanSources[0].snippet.slice(0, 140)
          : 'Focus on verifiable lessons and keep unknown metrics marked as —.',
        'Keep the next step simple so readers can act immediately.',
      ];
  const cta = stripAiSlopPhrases(
    (researchInsights && researchInsights.cta) || 'What edge case have you run into with this?'
  );

  const drafts = [];
  const isThread = cleanFormat === 'thread_short' || cleanFormat === 'thread_long';
  const isLong = cleanFormat === 'one_long' || cleanFormat === 'thread_long';

  for (const platform of targetPlatforms) {
    const limitInfo = getEffectivePlatformLimit(platform);
    const fullCopy = isLong
      ? `${leadHook}\n\n${keyPoints.map((kp, i) => `${i + 1}. ${kp}`).join('\n')}\n\n${cta}`
      : `${leadHook}\n\n- ${keyPoints[0]}\n- ${keyPoints[1] || keyPoints[0]}\n\n${cta}`;

    let finalText = trimToPlatformLimit(fullCopy, platform);
    let threadItems = [];

    if (isThread) {
      const splitRes = await splitThread({
        text: `${leadHook} ${keyPoints.join(' ')} ${cta}`,
        platform,
        includeHook: true,
        includeCta: false,
        llmRouter: null,
      });
      if (splitRes.ok && splitRes.thread_items.length > 0) {
        threadItems = splitRes.thread_items;
        finalText = threadItems[0];
      }
    }

    const candidate = {
      platform,
      text: finalText,
      status: 'draft',
      thread_items: threadItems,
      platform_meta: {},
      confidence: degraded ? 0.68 : 0.87,
    };

    const ev = evaluateCandidate(candidate, {
      platform,
      brandVoice,
      briefText: topicSanitized.cleanText,
      degraded,
    });
    const schemaCheck = validateStructuredOutput(candidate, CANDIDATE_DRAFT_SCHEMA);

    drafts.push({
      ...candidate,
      format: cleanFormat,
      hook: leadHook,
      char_count: countGraphemes(finalText),
      max_chars: limitInfo.maxChars,
      schema_valid: schemaCheck.valid,
      evaluator: {
        score: ev.score,
        pass: ev.pass,
        confidence: ev.confidence,
        failure_reasons: ev.failure_reasons,
        actionable_feedback: ev.actionable_feedback,
      },
    });
  }

  steps.push({
    step: 'draft_generation',
    status: degraded ? 'degraded' : 'ok',
    detail: `Generated ${drafts.length} platform-adapted draft(s) via ${chosenModel}.`,
  });

  const avgScore = drafts.length
    ? Number((drafts.reduce((s, d) => s + d.evaluator.score, 0) / drafts.length).toFixed(4))
    : 0;
  const avgConfidence = drafts.length
    ? Number((drafts.reduce((s, d) => s + d.evaluator.confidence, 0) / drafts.length).toFixed(4))
    : 0;
  const allPass = drafts.length > 0 && drafts.every((d) => d.evaluator.pass);
  const allReasons = [...new Set(drafts.flatMap((d) => d.evaluator.failure_reasons || []))];

  steps.push({
    step: 'evaluator',
    status: allPass ? 'ok' : 'degraded',
    detail: `Policy Evaluator average score ${avgScore} (pass=${allPass}).`,
  });

  const savedPosts = saveDrafts
    ? saveDraftPosts(db, {
        userId,
        workspaceId,
        drafts,
        creationMethod: 'copilot',
        sourceMeta: { source: 'research_to_post', trace_id: traceId, voice: cleanVoice, format: cleanFormat },
      })
    : [];

  return {
    ok: true,
    trace_id: traceId,
    topic: topicSanitized.cleanText,
    voice: cleanVoice,
    format: cleanFormat,
    provider: chosenProvider,
    model: chosenModel,
    degraded,
    steps,
    sources: cleanSources,
    sanitization: {
      quarantined: false,
      flags: sourceFlags,
      trust_warning: topicSanitized.trustWarning,
    },
    matched_hooks: matchedHooks,
    drafts,
    saved_posts: savedPosts,
    evaluator: {
      score: avgScore,
      pass: allPass,
      confidence: avgConfidence,
      failure_reasons: allReasons,
    },
    cost_usd: Number(totalCostUsd.toFixed(8)),
  };
}

// ---------------------------------------------------------------------------
// PZ-071: Persistent Multi-Turn Copilot Service (copilot_threads + copilot_messages)
// ---------------------------------------------------------------------------
function hydrateThreadRow(row, messageCount = null) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id ?? null,
    user_id: row.user_id ?? null,
    title: row.title || 'New Copilot Thread',
    channel_scope: safeJsonParse(row.channel_scope, []),
    provider: row.provider || 'ollama',
    model: row.model || 'ollama/llama3.2',
    context: safeJsonParse(row.context_json, {}),
    status: row.status || 'active',
    ...(messageCount !== null ? { message_count: Number(messageCount) || 0 } : {}),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function hydrateMessageRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    thread_id: row.thread_id,
    workspace_id: row.workspace_id ?? null,
    role: row.role,
    content: row.content || '',
    trace_id: row.trace_id || null,
    provider: row.provider || '',
    model: row.model || '',
    degraded: Boolean(row.degraded),
    pipeline_stages: safeJsonParse(row.pipeline_stages_json, []),
    drafts: safeJsonParse(row.drafts_json, []),
    hitl_approval_id: row.hitl_approval_id || null,
    metadata: safeJsonParse(row.metadata_json, {}),
    created_at: row.created_at,
  };
}

function buildPipelineStagesFromRun(runResult) {
  const spans = Array.isArray(runResult.spans) ? runResult.spans : [];
  const findLatency = (prefix) => spans
    .filter((s) => String(s.step || '').startsWith(prefix))
    .reduce((acc, s) => acc + (Number(s.latency_ms) || 0), 0);

  const stages = [
    {
      stage: 'sanitizer',
      status: runResult.sanitized?.quarantined ? 'quarantined' : 'ok',
      latency_ms: findLatency('1_sanitizer'),
    },
    {
      stage: 'orchestrator',
      status: runResult.haltedReason === 'TOKEN_BUDGET_REQUIRED_EXCEEDED' ? 'halted' : 'ok',
      latency_ms: findLatency('0_orchestrator') || findLatency('2_'),
    },
    {
      stage: 'fan_out',
      status: (runResult.degradedBranches && runResult.degradedBranches.length) ? 'degraded' : 'ok',
      latency_ms: findLatency('3_'),
    },
    {
      stage: 'evaluator_optimizer',
      status: runResult.evaluation?.pass ? 'ok' : (runResult.evalLoop ? 'escalated' : 'skipped'),
      latency_ms: findLatency('4_') + findLatency('5_'),
      score: runResult.evaluation?.score ?? null,
      iterations: runResult.evalLoop?.iterations ?? 0,
    },
    {
      stage: 'hitl',
      status: runResult.hitl?.required ? 'pending_review' : 'advisory_draft',
      approval_id: runResult.hitl?.approvalId || null,
    },
  ];
  return stages;
}

function createCopilotService(db, deps = {}) {
  const llmRouter = deps.llmRouter || createLlmRouter({
    env: deps.env || process.env,
    fetchImpl: deps.fetchImpl,
    lookupImpl: deps.lookupImpl,
  });
  const orchestrator = deps.orchestrator || createSocialOsOrchestrator({
    db,
    llmRouter,
    costCeilingUsd: deps.costCeilingUsd,
  });
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const lookupImpl = deps.lookupImpl;

  ensureSocialOsTables(db);

  // A conversation belongs to its creator in exactly one scope. Team
  // membership lets the caller use that scope, not read a colleague's chat.
  // Shared drafts and review records have their own permissions.
  function threadScope(workspaceId, userId) {
    const user = Number(userId);
    if (!Number.isSafeInteger(user) || user < 1) return null;
    if (workspaceId === null || workspaceId === undefined) {
      return { where: 't.workspace_id IS NULL AND t.user_id = ?', params: [user] };
    }
    const workspace = Number(workspaceId);
    if (!Number.isSafeInteger(workspace) || workspace < 1) return null;
    return { where: 't.workspace_id = ? AND t.user_id = ?', params: [workspace, user] };
  }

  function listThreads({ workspaceId = null, userId = null, limit = 50, offset = 0 } = {}) {
    ensureSocialOsTables(db);
    const scope = threadScope(workspaceId, userId);
    if (!scope) return [];
    const cap = Math.max(1, Math.min(200, Number(limit) || 50));
    const off = Math.max(0, Number(offset) || 0);
    const rows = db.prepare(
      `SELECT t.*, (SELECT COUNT(*) FROM copilot_messages m WHERE m.thread_id = t.id) AS message_count
       FROM copilot_threads t
       WHERE t.status = 'active' AND ${scope.where}
       ORDER BY t.updated_at DESC
       LIMIT ? OFFSET ?`
    ).all(...scope.params, cap, off);
    return rows.map((r) => hydrateThreadRow(r, r.message_count));
  }

  function createThread({
    workspaceId = null,
    userId = null,
    title = 'New Copilot Thread',
    channelScope = ['Bluesky'],
    provider = 'ollama',
    model = null,
    context = {},
  } = {}) {
    ensureSocialOsTables(db);
    const id = makeId('cth');
    const nowIso = new Date().toISOString();
    const cleanTitle = String(title || 'New Copilot Thread').trim().slice(0, 160) || 'New Copilot Thread';
    const channels = Array.isArray(channelScope) && channelScope.length
      ? channelScope.slice(0, 20).map(resolveCanonicalPlatform)
      : ['Bluesky'];
    const prov = String(provider || 'ollama').toLowerCase();
    const chosenModel = String(model || `${prov}/${prov === 'ollama' ? 'llama3.2' : 'default'}`).slice(0, 120);

    db.prepare(
      `INSERT INTO copilot_threads (
         id, workspace_id, user_id, title, channel_scope, provider, model, context_json, status, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
    ).run(
      id,
      workspaceId ?? null,
      userId ?? null,
      cleanTitle,
      JSON.stringify(channels),
      prov,
      chosenModel,
      JSON.stringify(context && typeof context === 'object' ? context : {}),
      nowIso,
      nowIso
    );
    return hydrateThreadRow(db.prepare('SELECT * FROM copilot_threads WHERE id = ?').get(id), 0);
  }

  function getThread({ threadId, workspaceId = null, userId = null } = {}) {
    ensureSocialOsTables(db);
    const scope = threadScope(workspaceId, userId);
    if (!scope) return null;
    const row = db.prepare(`SELECT t.* FROM copilot_threads t WHERE t.id = ? AND ${scope.where}`)
      .get(String(threadId || ''), ...scope.params);
    if (!row) return null;
    const cnt = db.prepare('SELECT COUNT(*) AS c FROM copilot_messages WHERE thread_id = ?').get(row.id);
    return hydrateThreadRow(row, cnt ? cnt.c : 0);
  }

  function listMessages({ threadId, workspaceId = null, userId = null, limit = 100, chatOnly = false } = {}) {
    const thread = getThread({ threadId, workspaceId, userId });
    if (!thread) return null;
    const cap = Math.max(1, Math.min(500, Number(limit) || 100));
    const rows = chatOnly ? db.prepare(
      `SELECT * FROM copilot_messages
       WHERE thread_id = ? AND workspace_id IS ? AND role IN ('user', 'assistant')
         AND CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.action') END = 'chat'
       ORDER BY created_at DESC, rowid DESC LIMIT ?`
    ).all(thread.id, thread.workspace_id, cap).reverse() : db.prepare(
      `SELECT * FROM copilot_messages WHERE thread_id = ? AND workspace_id IS ?
       ORDER BY created_at ASC, rowid ASC LIMIT ?`
    ).all(thread.id, thread.workspace_id, cap);
    return {
      thread,
      messages: rows.map(hydrateMessageRow),
    };
  }

  function canUseChatThread(thread, workspaceId, userId) {
    if (!thread || thread.status !== 'active' || !Number.isSafeInteger(userId) || userId <= 0 || thread.user_id !== userId) return false;
    if (workspaceId == null) return thread.workspace_id == null && thread.user_id === userId;
    if (thread.workspace_id !== workspaceId) return false;
    const access = db.prepare(
      `SELECT w.owner_id, m.role FROM workspaces w
       LEFT JOIN workspace_members m ON m.workspace_id = w.id AND m.user_id = ? AND m.status = 'active'
       WHERE w.id = ?`
    ).get(userId, workspaceId);
    return access?.owner_id === userId || ['owner', 'admin', 'editor'].includes(access?.role);
  }

  async function sendChatTurn(thread, workspaceId, userId, content) {
    if (!canUseChatThread(thread, workspaceId, userId)) {
      throw makeError('Copilot thread not found.', { code: 'THREAD_NOT_FOUND', statusCode: 404 });
    }
    const lastMessage = db.prepare('SELECT id FROM copilot_messages WHERE thread_id = ? ORDER BY rowid DESC LIMIT 1');
    const startingTail = lastMessage.get(thread.id)?.id;
    const rows = db.prepare(
      `SELECT role, content FROM copilot_messages
       WHERE thread_id = ? AND workspace_id IS ? AND role IN ('user', 'assistant')
         AND CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.action') END = 'chat'
       ORDER BY created_at DESC, rowid DESC LIMIT ?`
    ).all(thread.id, thread.workspace_id, COPILOT_CHAT_HISTORY_TURNS);
    const history = [];
    let remaining = COPILOT_CHAT_HISTORY_BUDGET;
    for (const row of rows) {
      if (!remaining) break;
      const text = row.content.slice(0, Math.min(remaining, COPILOT_CHAT_TURN_LIMIT));
      remaining -= text.length;
      if (text.trim()) history.push({ role: row.role, content: text });
    }

    const unavailable = () => makeError(
      'Copilot chat is unavailable. The server needs a running local Ollama model. Nothing was saved or sent to another provider.',
      { code: 'COPILOT_CHAT_UNAVAILABLE', statusCode: 503 }
    );
    let result;
    try {
      result = await llmRouter.complete({
        provider: COPILOT_CHAT_PROVIDER,
        allowFallback: false,
        localOnly: true,
        taskType: 'chat',
        systemPrompt: COPILOT_CHAT_SYSTEM_PROMPT,
        messages: [...history.reverse(), { role: 'user', content }],
        maxTokens: 768,
      });
    } catch {
      // Do not expose provider error bodies, network configuration, model diagnostics or secrets.
      throw unavailable();
    }
    if (result?.ok !== true || result.degraded || result.provider !== COPILOT_CHAT_PROVIDER ||
        typeof result.text !== 'string' || !result.text.trim() ||
        typeof result.model !== 'string' || !/^ollama\/[a-zA-Z0-9._:/-]{1,112}$/.test(result.model)) {
      throw unavailable();
    }
    const answer = result.text.trim().slice(0, COPILOT_CHAT_RESPONSE_LIMIT);
    const readMessage = db.prepare('SELECT * FROM copilot_messages WHERE id = ?');
    const insertChat = db.prepare(
      `INSERT INTO copilot_messages (
         id, thread_id, workspace_id, role, content, provider, model, metadata_json, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const userMessageId = makeId('cmsg'), assistantMessageId = makeId('cmsg');
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const current = db.prepare('SELECT workspace_id, user_id, status FROM copilot_threads WHERE id = ?').get(thread.id);
      if (!canUseChatThread(current, workspaceId, userId)) {
        throw makeError('Copilot thread not found.', { code: 'THREAD_NOT_FOUND', statusCode: 404 });
      }
      if (lastMessage.get(thread.id)?.id !== startingTail) {
        throw makeError('The conversation changed. Review the latest messages and try again.', {
          code: 'COPILOT_CHAT_STALE', statusCode: 409,
        });
      }
      const metadata = '{"action":"chat"}';
      insertChat.run(userMessageId, thread.id, thread.workspace_id, 'user', content, '', '', metadata, now);
      insertChat.run(assistantMessageId, thread.id, thread.workspace_id, 'assistant', answer,
        COPILOT_CHAT_PROVIDER, result.model, metadata, now);
      // Chat is read-only outside its own transcript; do not change the thread's draft provider preference.
      db.prepare('UPDATE copilot_threads SET updated_at = ? WHERE id = ?').run(now, thread.id);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return {
      ok: true,
      quarantined: false,
      thread_id: thread.id,
      trace_id: null,
      status: 'completed',
      user_message: hydrateMessageRow(readMessage.get(userMessageId)),
      assistant_message: hydrateMessageRow(readMessage.get(assistantMessageId)),
      provider: COPILOT_CHAT_PROVIDER,
      model: result.model,
      degraded: false,
      pipeline_stages: [],
      drafts: [],
      saved_posts: [],
      evaluator: null,
      hitl_approval: null,
      cost_usd: 0,
    };
  }

  async function sendMessage({
    threadId,
    workspaceId = null,
    userId = null,
    content,
    platforms = null,
    action = 'draft',
    provider = null,
    model = null,
    saveDrafts = true,
    brandVoice = {},
  } = {}) {
    const thread = getThread({ threadId, workspaceId, userId });
    if (!thread) {
      throw makeError('Copilot thread not found.', { code: 'THREAD_NOT_FOUND', statusCode: 404 });
    }
    const cleanContent = String(content || '').trim();
    if (!cleanContent || cleanContent.length > 16000) {
      throw makeError('Message content is required (1–16000 characters).', { code: 'INVALID_MESSAGE', statusCode: 400 });
    }

    const chosenAction = ALLOWED_COPILOT_ACTIONS.has(String(action || 'draft').toLowerCase())
      ? String(action || 'draft').toLowerCase()
      : 'draft';
    if (chosenAction === 'chat') return sendChatTurn(thread, workspaceId, userId, cleanContent);
    const targetPlatforms = (Array.isArray(platforms) && platforms.length ? platforms : thread.channel_scope)
      .slice(0, 10)
      .map(resolveCanonicalPlatform);
    if (!targetPlatforms.length) targetPlatforms.push('Bluesky');

    const nowUser = new Date().toISOString();
    const userMsgId = makeId('cmsg');
    db.prepare(
      `INSERT INTO copilot_messages (id, thread_id, workspace_id, role, content, created_at)
       VALUES (?, ?, ?, 'user', ?, ?)`
    ).run(userMsgId, thread.id, thread.workspace_id, cleanContent, nowUser);

    // Load brief recent conversation history as optional context (never secrets)
    const recentRows = db.prepare(
      `SELECT role, content FROM copilot_messages WHERE thread_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 6`
    ).all(thread.id).reverse();

    // NEVER let copilot auto-publish! If user requests propose_schedule or mentions publish,
    // request HITL blocking gate while forcing saved posts into draft/review only.
    const wantsScheduleOrPublish = chosenAction === 'propose_schedule'
      || /\b(publish\s+now|post\s+immediately|auto[\s-]?publish|schedule\s+live)\b/i.test(cleanContent);

    const runResult = await orchestrator.runPipeline({
      workspaceId: thread.workspace_id,
      userId: userId ?? thread.user_id,
      pipelineType: `copilot_${chosenAction}`,
      rawInput: cleanContent,
      source: 'copilot_user_message',
      targetChannels: targetPlatforms,
      requestedAction: wantsScheduleOrPublish ? 'propose_schedule' : chosenAction,
      publishMode: wantsScheduleOrPublish, // Forces Blocking HITL Gate if proposing live publish/schedule!
      brandVoice,
      optionalContext: {
        thread_title: thread.title,
        recent_turns: recentRows.slice(0, -1).map((r) => `${r.role}: ${String(r.content || '').slice(0, 200)}`),
      },
    });

    const stages = buildPipelineStagesFromRun(runResult);
    const activeProvider = provider || thread.provider || 'ollama';
    let usedProvider = activeProvider;
    let usedModel = model || thread.model || 'ollama/llama3.2';
    let degraded = runResult.fallbackLevel > 1 || runResult.status === 'degraded';

    // Build platform-adapted drafts (guaranteed draft/review status, NEVER ready/posted!)
    const drafts = [];
    if (!runResult.sanitized?.quarantined && runResult.status !== 'halted' && runResult.status !== 'failed') {
      const baseDraft = runResult.draft;
      const baseText = stripAiSlopPhrases(baseDraft?.text || '');
      const forcedStatus = runResult.hitl?.required ? 'review' : 'draft';

      for (let i = 0; i < targetPlatforms.length; i++) {
        const plat = targetPlatforms[i];
        let text = i === 0 && baseText ? trimToPlatformLimit(baseText, plat) : '';

        if (!text && llmRouter && typeof llmRouter.complete === 'function') {
          const llmRes = await llmRouter.complete({
            provider: activeProvider,
            model: model || undefined,
            taskType: 'draft',
            systemPrompt: `Adapt this social draft for ${plat} within ${getEffectivePlatformLimit(plat).maxChars} characters. Plain, direct English; no hype phrases.`,
            messages: [{ role: 'user', content: baseText || runResult.sanitized?.cleanText || cleanContent }],
          });
          if (llmRes) {
            usedProvider = llmRes.provider || usedProvider;
            usedModel = llmRes.model || usedModel;
            degraded = degraded || Boolean(llmRes.degraded);
            if (!llmRes.degraded && llmRes.text) {
              text = trimToPlatformLimit(stripAiSlopPhrases(llmRes.text), plat);
            }
          }
        }
        if (!text) {
          text = trimToPlatformLimit(baseText || runResult.sanitized?.cleanText || cleanContent, plat);
        }

        const spec = getChannelSpec(plat);
        const ev = evaluateCandidate({ platform: plat, text, status: forcedStatus }, {
          platform: plat,
          brandVoice,
          briefText: runResult.sanitized?.cleanText || cleanContent,
          degraded,
        });

        drafts.push({
          platform: plat,
          text,
          status: forcedStatus, // Strictly 'draft' or 'review' — NEVER bypasses Trust Gate!
          thread_items: Array.isArray(baseDraft?.thread_items) && i === 0 ? baseDraft.thread_items : [],
          suggested_time: spec?.bestTime || '10:00',
          timezone: 'UTC',
          evaluator_score: ev.score,
          confidence: ev.confidence,
        });
      }
    }

    const savedPosts = (saveDrafts && drafts.length > 0 && Number.isInteger(userId ?? thread.user_id))
      ? saveDraftPosts(db, {
          userId: userId ?? thread.user_id,
          workspaceId: thread.workspace_id,
          drafts,
          creationMethod: 'copilot',
          sourceMeta: { source: 'copilot_chat', thread_id: thread.id, trace_id: runResult.traceId },
        })
      : [];

    // Link primary draft post_id to HITL approval record if created
    if (runResult.hitl?.approvalId && savedPosts[0]?.id) {
      try {
        db.prepare('UPDATE hitl_approvals SET post_id = ? WHERE id = ? AND post_id IS NULL')
          .run(savedPosts[0].id, runResult.hitl.approvalId);
        if (runResult.hitl.record) runResult.hitl.record.post_id = savedPosts[0].id;
      } catch { /* non-fatal */ }
    }

    let replyContent;
    if (runResult.sanitized?.quarantined) {
      replyContent = `Input quarantined by Content Sanitizer: ${runResult.error || 'Potential prompt injection detected.'} No drafts were created; a Blocking HITL review record was logged.`;
    } else if (runResult.status === 'halted' || runResult.status === 'failed') {
      replyContent = `Pipeline halted (${runResult.haltedReason || runResult.status}): ${runResult.error || 'Escalated for human review.'}`;
    } else if (runResult.hitl?.required) {
      replyContent = `Prepared ${drafts.length} draft(s) in review status (${targetPlatforms.join(', ')}). Blocking HITL approval (${runResult.hitl.triggerReason}) is required before scheduling or publishing.`;
    } else {
      replyContent = `Prepared ${drafts.length} draft(s) for ${targetPlatforms.join(', ')} (score ${runResult.evaluation?.score ?? '—'}). Saved strictly in draft status for your review.`;
    }

    const assistantMsgId = makeId('cmsg');
    const nowAsst = new Date().toISOString();
    db.prepare(
      `INSERT INTO copilot_messages (
         id, thread_id, workspace_id, role, content, trace_id, provider, model,
         degraded, pipeline_stages_json, drafts_json, hitl_approval_id, metadata_json, created_at
       ) VALUES (?, ?, ?, 'assistant', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      assistantMsgId,
      thread.id,
      thread.workspace_id,
      replyContent,
      runResult.traceId,
      usedProvider,
      usedModel,
      degraded ? 1 : 0,
      JSON.stringify(stages),
      JSON.stringify(drafts),
      runResult.hitl?.approvalId || null,
      JSON.stringify({
        status: runResult.status,
        cost_usd: runResult.costSummary?.totalCostUsd || 0,
        action: chosenAction,
      }),
      nowAsst
    );

    db.prepare('UPDATE copilot_threads SET updated_at = ?, provider = ?, model = ? WHERE id = ?')
      .run(nowAsst, usedProvider, usedModel, thread.id);

    const userMessage = hydrateMessageRow(db.prepare('SELECT * FROM copilot_messages WHERE id = ?').get(userMsgId));
    const assistantMessage = hydrateMessageRow(db.prepare('SELECT * FROM copilot_messages WHERE id = ?').get(assistantMsgId));

    return {
      ok: !runResult.sanitized?.quarantined && runResult.status !== 'failed',
      quarantined: Boolean(runResult.sanitized?.quarantined),
      thread_id: thread.id,
      trace_id: runResult.traceId,
      status: runResult.status,
      user_message: userMessage,
      assistant_message: assistantMessage,
      provider: usedProvider,
      model: usedModel,
      degraded,
      pipeline_stages: stages,
      drafts,
      saved_posts: savedPosts,
      evaluator: runResult.evaluation
        ? {
            score: runResult.evaluation.score,
            pass: runResult.evaluation.pass,
            confidence: runResult.evaluation.confidence,
            iterations: runResult.evalLoop?.iterations ?? 1,
            failure_reasons: runResult.evaluation.failure_reasons || [],
          }
        : null,
      hitl_approval: runResult.hitl?.record || null,
      cost_usd: runResult.costSummary?.totalCostUsd || 0,
    };
  }

  return {
    listThreads,
    createThread,
    getThread,
    listMessages,
    sendMessage,
    researchToPost: (opts = {}) => researchToPost({
      ...opts,
      env,
      fetchImpl,
      lookupImpl,
      llmRouter: opts.llmRouter || llmRouter,
      db: opts.db !== undefined ? opts.db : db,
    }),
    splitThread: (opts = {}) => splitThread({
      ...opts,
      llmRouter: opts.llmRouter !== undefined ? opts.llmRouter : llmRouter,
    }),
    extractUrlToPosts: (opts = {}) => extractUrlToPosts({
      ...opts,
      fetchImpl,
      lookupImpl,
      llmRouter: opts.llmRouter !== undefined ? opts.llmRouter : llmRouter,
      db: opts.db !== undefined ? opts.db : db,
    }),
    orchestrator,
    llmRouter,
  };
}

module.exports = {
  HOOK_LIBRARY,
  createCopilotService,
  researchToPost,
  splitThread,
  extractUrlToPosts,
  extractArticleFromHtml,
  validateArticleUrl,
  matchHooksForTopic,
  deterministicSplitIntoChunks,
  trimToPlatformLimit,
  measureTextForPlatform,
};
