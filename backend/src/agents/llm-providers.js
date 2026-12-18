'use strict';

// Phase 5 AI Creation Suite — Unified Pure-Node LLM Provider Router
// Default $0 Local Ollama + Opt-In BYOK Cloud (OpenAI, Anthropic, Google Gemini, Groq)
// + Deterministic Zero-Cost Rule-Based Fallback Provider.
// Pure Node built-ins only (injectable fetchImpl & lookupImpl, SSRF-hardened, secret-redacting).

const dns = require('node:dns');
const net = require('node:net');
const {
  validatePublicHttpsUrl,
  isPrivateOrSpecialIp,
  verifyPublicDnsHost,
} = require('../direct-publishers');

const DEFAULT_TIMEOUT_MS = 30000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MiB safety cap
const DEFAULT_OLLAMA_URL = 'http://127.0.0.1:11434';

const DEFAULT_MODELS = Object.freeze({
  ollama: 'llama3.2',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  gemini: 'gemini-2.5-flash',
  groq: 'llama-3.3-70b-versatile',
  rule_fallback: 'rule-based/deterministic-v1',
});

// Pricing in USD per 1,000,000 tokens (input / output).
// Local Ollama and deterministic rule-based fallback are always $0.00.
const MODEL_PRICING = Object.freeze({
  // OpenAI
  'gpt-4o': { inputPer1M: 2.50, outputPer1M: 10.00 },
  'gpt-4o-mini': { inputPer1M: 0.15, outputPer1M: 0.60 },
  'gpt-4.1': { inputPer1M: 2.00, outputPer1M: 8.00 },
  'gpt-4.1-mini': { inputPer1M: 0.40, outputPer1M: 1.60 },
  'gpt-4.1-nano': { inputPer1M: 0.10, outputPer1M: 0.40 },
  'o3-mini': { inputPer1M: 1.10, outputPer1M: 4.40 },
  // Anthropic
  'claude-sonnet-4-6': { inputPer1M: 3.00, outputPer1M: 15.00 },
  'claude-3-7-sonnet': { inputPer1M: 3.00, outputPer1M: 15.00 },
  'claude-3-5-sonnet': { inputPer1M: 3.00, outputPer1M: 15.00 },
  'claude-3-5-haiku': { inputPer1M: 0.80, outputPer1M: 4.00 },
  'claude-3-5-haiku-latest': { inputPer1M: 0.80, outputPer1M: 4.00 },
  'claude-opus-4': { inputPer1M: 15.00, outputPer1M: 75.00 },
  // Google Gemini
  'gemini-2.5-flash': { inputPer1M: 0.15, outputPer1M: 0.60 },
  'gemini-2.5-pro': { inputPer1M: 1.25, outputPer1M: 10.00 },
  'gemini-2.0-flash': { inputPer1M: 0.10, outputPer1M: 0.40 },
  'gemini-1.5-flash': { inputPer1M: 0.075, outputPer1M: 0.30 },
  'gemini-1.5-pro': { inputPer1M: 1.25, outputPer1M: 5.00 },
  // Groq
  'llama-3.3-70b-versatile': { inputPer1M: 0.59, outputPer1M: 0.79 },
  'llama-3.1-8b-instant': { inputPer1M: 0.05, outputPer1M: 0.08 },
  'mixtral-8x7b-32768': { inputPer1M: 0.24, outputPer1M: 0.24 },
  // Free local & deterministic
  'ollama': { inputPer1M: 0, outputPer1M: 0 },
  'rule-based/deterministic-v1': { inputPer1M: 0, outputPer1M: 0 },
});

const PROVIDER_ENDPOINTS = Object.freeze({
  openai: 'https://api.openai.com/v1/chat/completions',
  anthropic: 'https://api.anthropic.com/v1/messages',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/models',
  groq: 'https://api.groq.com/openai/v1/chat/completions',
});

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function redactSecrets(text, extraSecrets = []) {
  let out = String(text ?? '');
  const list = [...new Set(extraSecrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const secret of list) {
    if (out.includes(secret)) {
      out = out.split(secret).join('[redacted]');
    }
  }
  out = out
    .replace(/\b(sk-(?:proj-|ant-)?[A-Za-z0-9_-]{8,})\b/g, '[redacted]')
    .replace(/\b(gsk_[A-Za-z0-9_-]{8,})\b/g, '[redacted]')
    .replace(/\b(AIza[0-9A-Za-z_-]{16,})\b/g, '[redacted]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[redacted]');
  return out;
}

function estimateTokens(input) {
  if (input === null || input === undefined) return 0;
  const text = typeof input === 'string' ? input : JSON.stringify(input);
  if (!text) return 0;
  const utf8Bytes = Buffer.byteLength(text, 'utf8');
  return Math.max(1, Math.ceil(utf8Bytes / 4));
}

function resolveModelPricing(provider, model) {
  const prov = String(provider || '').toLowerCase();
  if (prov === 'ollama' || prov === 'rule_fallback' || prov === 'local') {
    return { inputPer1M: 0, outputPer1M: 0 };
  }
  const cleanModel = String(model || '').trim().toLowerCase().replace(/^(openai|anthropic|gemini|groq|ollama)\//, '');
  if (cleanModel.startsWith('rule-based')) {
    return { inputPer1M: 0, outputPer1M: 0 };
  }
  if (Object.hasOwn(MODEL_PRICING, cleanModel)) {
    return MODEL_PRICING[cleanModel];
  }
  // Prefix match for dated snapshots (e.g. gpt-4o-mini-2024-07-18, claude-3-5-sonnet-20241022)
  const keys = Object.keys(MODEL_PRICING).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (key !== 'ollama' && cleanModel.startsWith(key)) {
      return MODEL_PRICING[key];
    }
  }
  // Conservative non-zero fallback estimate for unknown cloud models
  return { inputPer1M: 1.00, outputPer1M: 3.00 };
}

function calculateTokenCost({ provider, model, inputTokens = 0, outputTokens = 0 } = {}) {
  const inTok = Math.max(0, Number(inputTokens) || 0);
  const outTok = Math.max(0, Number(outputTokens) || 0);
  const pricing = resolveModelPricing(provider, model);
  const inputCostUsd = (inTok / 1_000_000) * pricing.inputPer1M;
  const outputCostUsd = (outTok / 1_000_000) * pricing.outputPer1M;
  const totalCostUsd = Number((inputCostUsd + outputCostUsd).toFixed(8));
  return {
    inputTokens: inTok,
    outputTokens: outTok,
    totalTokens: inTok + outTok,
    inputCostUsd: Number(inputCostUsd.toFixed(8)),
    outputCostUsd: Number(outputCostUsd.toFixed(8)),
    totalCostUsd,
    pricing,
  };
}

function validateOllamaBaseUrl(rawUrl) {
  const raw = String(rawUrl || DEFAULT_OLLAMA_URL).trim().replace(/\/+$/, '');
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, error: 'Ollama URL is not a valid URL.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Ollama URL must not embed credentials.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (LOOPBACK_HOSTS.has(host)) {
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Local Ollama URL must use http:// or https://.' };
    }
    return { ok: true, isLoopback: true, baseUrl: `${parsed.protocol}//${parsed.host}` };
  }
  // Remote Ollama must pass strict public HTTPS SSRF checks (blocking LAN/metadata IPs)
  const pubCheck = validatePublicHttpsUrl(raw, { label: 'Remote Ollama URL' });
  if (!pubCheck.ok) return pubCheck;
  return { ok: true, isLoopback: false, baseUrl: `${parsed.protocol}//${parsed.host}${parsed.pathname.replace(/\/+$/, '')}` };
}

async function assertSafeProviderEndpoint(url, { allowLoopback = false, lookupImpl } = {}) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Provider endpoint URL is invalid.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Provider endpoint URL must not contain credentials.');
  }
  const host = parsed.hostname.toLowerCase();
  if (allowLoopback && LOOPBACK_HOSTS.has(host)) {
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Local provider URL must use http:// or https://.');
    }
    return parsed.href;
  }
  const strippedHost = host.replace(/^\[|\]$/g, '');
  if (net.isIP(strippedHost) && isPrivateOrSpecialIp(strippedHost)) {
    throw new Error(`SSRF blocked: private or reserved IP "${host}" is not allowed.`);
  }
  const check = validatePublicHttpsUrl(url, { label: 'LLM Provider Endpoint' });
  if (!check.ok) {
    throw new Error(`SSRF blocked: ${check.error}`);
  }
  const dnsCheck = await verifyPublicDnsHost(url, lookupImpl);
  if (!dnsCheck.ok) {
    throw new Error(`SSRF blocked: ${dnsCheck.error}`);
  }
  return parsed.href;
}

async function readBoundedResponseText(resp, maxBytes = MAX_RESPONSE_BYTES) {
  if (!resp) return '';
  if (typeof resp.text === 'function') {
    const text = await resp.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error(`LLM response exceeded ${maxBytes} bytes safety cap.`);
    }
    return text;
  }
  return '';
}

function normalizeMessages(messages, systemPrompt) {
  const out = [];
  if (typeof systemPrompt === 'string' && systemPrompt.trim()) {
    out.push({ role: 'system', content: systemPrompt.trim() });
  }
  if (Array.isArray(messages)) {
    for (const msg of messages) {
      if (!msg || typeof msg !== 'object') continue;
      const role = ['system', 'user', 'assistant'].includes(msg.role) ? msg.role : 'user';
      const content = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content ?? '');
      if (content.trim()) out.push({ role, content });
    }
  } else if (typeof messages === 'string' && messages.trim()) {
    out.push({ role: 'user', content: messages.trim() });
  }
  if (!out.length) {
    out.push({ role: 'user', content: '' });
  }
  return out;
}

function extractJsonFromText(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch { /* fall through */ }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced && fenced[1]) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch { /* fall through */ }
  }
  const firstObj = trimmed.indexOf('{');
  const lastObj = trimmed.lastIndexOf('}');
  if (firstObj >= 0 && lastObj > firstObj) {
    try {
      return JSON.parse(trimmed.slice(firstObj, lastObj + 1));
    } catch { /* fall through */ }
  }
  const firstArr = trimmed.indexOf('[');
  const lastArr = trimmed.lastIndexOf(']');
  if (firstArr >= 0 && lastArr > firstArr) {
    try {
      return JSON.parse(trimmed.slice(firstArr, lastArr + 1));
    } catch { /* fall through */ }
  }
  return null;
}

function buildDeterministicRuleResponse(request) {
  const messages = normalizeMessages(request.messages, request.systemPrompt);
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const taskType = String(request.taskType || '').toLowerCase();
  const cleanSnippet = lastUser.replace(/\s+/g, ' ').trim();
  const topic = cleanSnippet.slice(0, 120) || 'your upcoming update';

  if (request.responseFormat === 'json' || taskType === 'thread_split' || taskType === 'research' || taskType === 'clip_select' || taskType === 'slides') {
    let payload;
    if (taskType === 'thread_split') {
      const limit = Math.max(120, Math.min(2000, Number(request.maxChars) || 280));
      const sentences = cleanSnippet.split(/(?<=[.!?])\s+/).filter(Boolean);
      const chunks = [];
      let current = '';
      for (const s of sentences) {
        if (!current) {
          current = s;
        } else if ((current.length + 1 + s.length) <= (limit - 12)) {
          current = `${current} ${s}`;
        } else {
          chunks.push(current);
          current = s;
        }
      }
      if (current) chunks.push(current);
      if (!chunks.length) chunks.push(topic);
      payload = {
        mode: 'deterministic_rule_fallback',
        segments: chunks.map((text, i) => `${i + 1}/${chunks.length} ${text}`.slice(0, limit)),
      };
    } else if (taskType === 'research') {
      payload = {
        mode: 'deterministic_rule_fallback',
        hook: `What most teams miss about ${topic.slice(0, 60)}:`,
        summary: cleanSnippet.slice(0, 240),
        key_points: [
          `Focus on concrete, verifiable outcomes around ${topic.slice(0, 50)}.`,
          'Keep claims grounded in evidence; mark unknown figures as —.',
          'Invite readers to reply with their workflow edge cases.',
        ],
        cta: 'Save this breakdown for your next campaign review.',
      };
    } else if (taskType === 'clip_select') {
      payload = {
        mode: 'deterministic_rule_fallback',
        clips: [
          { startSec: 0, endSec: 30, title: 'Opening Hook', caption: `Key highlight: ${topic.slice(0, 90)}`, score: 0.72 },
        ],
      };
    } else if (taskType === 'slides') {
      payload = {
        mode: 'deterministic_rule_fallback',
        slides: [
          { index: 1, headline: topic.slice(0, 60), caption: 'The core insight in one line.', imagePrompt: `Clean editorial graphic for ${topic.slice(0, 80)}` },
          { index: 2, headline: 'Why it matters now', caption: 'Concrete shift teams can apply today.', imagePrompt: 'Minimalist workspace workflow diagram, crisp white aesthetic' },
          { index: 3, headline: 'Next step', caption: 'Review and schedule directly from your draft queue.', imagePrompt: 'Editorial summary card with subtle typography' },
        ],
      };
    } else {
      payload = {
        mode: 'deterministic_rule_fallback',
        reply: `Draft prepared via local deterministic fallback for: ${topic}. Review and refine before scheduling.`,
        drafts: [
          {
            platform: 'Bluesky',
            text: `${topic.slice(0, 220)}\n\nWhat is your team testing this week?`,
            status: 'draft',
          },
        ],
      };
    }
    const text = JSON.stringify(payload);
    return { text, json: payload };
  }

  const text = [
    `Draft brief (deterministic $0 local mode): ${topic}`,
    '',
    'Key takeaways:',
    `- Lead with a concrete observation tied to ${topic.slice(0, 60)}.`,
    '- Keep formatting crisp and platform-native without unverified metrics.',
    '- Saved in draft/review mode for human sign-off before scheduling.',
  ].join('\n');
  return { text, json: null };
}

function createLlmRouter(options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const lookupImpl = options.lookupImpl !== undefined
    ? options.lookupImpl
    : (options.fetchImpl ? null : dns.promises.lookup);
  const timeoutMs = Math.max(200, Math.min(120000, Number(options.timeoutMs) || DEFAULT_TIMEOUT_MS));
  const costTracker = options.costTracker || null;

  const config = {
    ollamaUrl: options.ollamaUrl || env.OMNI_OLLAMA_URL || env.OLLAMA_HOST || DEFAULT_OLLAMA_URL,
    ollamaModel: options.ollamaModel || env.OMNI_OLLAMA_MODEL || DEFAULT_MODELS.ollama,
    openaiApiKey: options.openaiApiKey ?? env.OPENAI_API_KEY ?? '',
    openaiBaseUrl: options.openaiBaseUrl || env.OPENAI_BASE_URL || PROVIDER_ENDPOINTS.openai,
    openaiModel: options.openaiModel || env.OMNI_OPENAI_MODEL || DEFAULT_MODELS.openai,
    anthropicApiKey: options.anthropicApiKey ?? env.ANTHROPIC_API_KEY ?? '',
    anthropicBaseUrl: options.anthropicBaseUrl || env.ANTHROPIC_BASE_URL || PROVIDER_ENDPOINTS.anthropic,
    anthropicModel: options.anthropicModel || env.OMNI_ANTHROPIC_MODEL || DEFAULT_MODELS.anthropic,
    geminiApiKey: options.geminiApiKey ?? env.GEMINI_API_KEY ?? env.GOOGLE_API_KEY ?? '',
    geminiBaseUrl: options.geminiBaseUrl || env.GEMINI_BASE_URL || PROVIDER_ENDPOINTS.gemini,
    geminiModel: options.geminiModel || env.OMNI_GEMINI_MODEL || DEFAULT_MODELS.gemini,
    groqApiKey: options.groqApiKey ?? env.GROQ_API_KEY ?? '',
    groqBaseUrl: options.groqBaseUrl || env.GROQ_BASE_URL || PROVIDER_ENDPOINTS.groq,
    groqModel: options.groqModel || env.OMNI_GROQ_MODEL || DEFAULT_MODELS.groq,
    defaultProvider: String(options.defaultProvider || env.OMNI_LLM_PROVIDER || 'ollama').toLowerCase(),
  };

  function allSecrets(overrideKeys = {}) {
    return [
      config.openaiApiKey,
      config.anthropicApiKey,
      config.geminiApiKey,
      config.groqApiKey,
      overrideKeys.apiKey,
      overrideKeys.openaiApiKey,
      overrideKeys.anthropicApiKey,
      overrideKeys.geminiApiKey,
      overrideKeys.groqApiKey,
    ].filter(Boolean);
  }

  async function timedFetch(url, init, secrets) {
    if (typeof fetchImpl !== 'function') {
      throw new Error('No fetch implementation available.');
    }
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const resp = await fetchImpl(url, {
        ...init,
        redirect: 'error',
        signal: controller ? controller.signal : undefined,
      });
      const rawText = await readBoundedResponseText(resp);
      if (!resp.ok) {
        throw new Error(redactSecrets(`HTTP ${resp.status}: ${rawText.slice(0, 300)}`, secrets));
      }
      return rawText;
    } catch (err) {
      const msg = err && err.name === 'AbortError'
        ? `Provider request timed out after ${timeoutMs}ms`
        : redactSecrets(err && err.message ? err.message : String(err), secrets);
      const wrapped = new Error(msg);
      wrapped.code = err && err.code ? err.code : 'LLM_PROVIDER_ERROR';
      throw wrapped;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function recordCost(tracker, usageResult, meta) {
    const activeTracker = tracker || costTracker;
    if (!activeTracker) return;
    if (typeof activeTracker.recordSpan === 'function') {
      activeTracker.recordSpan({
        spanId: (meta && meta.spanId) || '',
        agentId: (meta && meta.agentId) || (meta && meta.step) || 'llm_router',
        model: (meta && meta.model) || usageResult.model || '',
        inputTokens: usageResult.inputTokens || 0,
        outputTokens: usageResult.outputTokens || 0,
        costUsd: usageResult.totalCostUsd,
      });
    } else if (typeof activeTracker.recordUsage === 'function') {
      activeTracker.recordUsage({
        ...usageResult,
        ...meta,
      });
    } else if (typeof activeTracker.record === 'function') {
      activeTracker.record(usageResult.totalCostUsd, meta);
    } else if (typeof activeTracker.add === 'function') {
      activeTracker.add(usageResult.inputTokens, usageResult.outputTokens, usageResult.totalCostUsd, meta);
    }
  }

  async function invokeOllama(req) {
    const baseCheck = validateOllamaBaseUrl(req.localOnly ? config.ollamaUrl : req.baseUrl || config.ollamaUrl);
    if (!baseCheck.ok) {
      throw new Error(`SSRF blocked: ${baseCheck.error}`);
    }
    const model = (req.localOnly ? config.ollamaModel : req.model || config.ollamaModel) || DEFAULT_MODELS.ollama;
    if (req.localOnly && (!baseCheck.isLoopback || /[:\-]cloud(?:$|[:\-])/i.test(model))) {
      throw new Error('Chat requires a loopback Ollama endpoint and an installed local model.');
    }
    const endpoint = `${baseCheck.baseUrl}/api/chat`;
    await assertSafeProviderEndpoint(endpoint, { allowLoopback: baseCheck.isLoopback, lookupImpl });
    const messages = normalizeMessages(req.messages, req.systemPrompt);
    const body = {
      model,
      messages,
      stream: false,
      options: {
        temperature: typeof req.temperature === 'number' ? req.temperature : 0.4,
        ...(Number.isFinite(Number(req.maxTokens)) ? { num_predict: Math.max(16, Math.floor(Number(req.maxTokens))) } : {}),
      },
      ...(req.responseFormat === 'json' ? { format: 'json' } : {}),
    };
    const started = Date.now();
    const rawText = await timedFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }, allSecrets(req));
    const data = JSON.parse(rawText || '{}');
    const text = String((data.message && data.message.content) ?? data.response ?? '').trim();
    const inputTokens = Number.isFinite(Number(data.prompt_eval_count))
      ? Number(data.prompt_eval_count)
      : estimateTokens(messages);
    const outputTokens = Number.isFinite(Number(data.eval_count))
      ? Number(data.eval_count)
      : estimateTokens(text);
    const cost = calculateTokenCost({ provider: 'ollama', model, inputTokens, outputTokens });
    return {
      ok: true,
      provider: 'ollama',
      model: `ollama/${model}`,
      text,
      json: req.responseFormat === 'json' ? extractJsonFromText(text) : null,
      ...cost,
      costUsd: cost.totalCostUsd,
      latencyMs: Date.now() - started,
      degraded: false,
    };
  }

  async function invokeOpenAiCompatible(providerName, req) {
    const isGroq = providerName === 'groq';
    const apiKey = req.apiKey || (isGroq ? config.groqApiKey : config.openaiApiKey);
    if (!apiKey) {
      const err = new Error(`${isGroq ? 'GROQ_API_KEY' : 'OPENAI_API_KEY'} is not configured (opt-in BYOK).`);
      err.code = 'PROVIDER_NOT_CONFIGURED';
      throw err;
    }
    const endpoint = req.baseUrl || (isGroq ? config.groqBaseUrl : config.openaiBaseUrl);
    await assertSafeProviderEndpoint(endpoint, { allowLoopback: false, lookupImpl });
    const model = req.model || (isGroq ? config.groqModel : config.openaiModel);
    const messages = normalizeMessages(req.messages, req.systemPrompt);
    const body = {
      model,
      messages,
      temperature: typeof req.temperature === 'number' ? req.temperature : 0.4,
      ...(Number.isFinite(Number(req.maxTokens)) ? { max_tokens: Math.max(16, Math.floor(Number(req.maxTokens))) } : {}),
      ...(req.responseFormat === 'json' ? { response_format: { type: 'json_object' } } : {}),
    };
    const started = Date.now();
    const rawText = await timedFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    }, allSecrets({ ...req, apiKey }));
    const data = JSON.parse(rawText || '{}');
    const text = String(data.choices?.[0]?.message?.content ?? '').trim();
    const inputTokens = Number.isFinite(Number(data.usage?.prompt_tokens))
      ? Number(data.usage.prompt_tokens)
      : estimateTokens(messages);
    const outputTokens = Number.isFinite(Number(data.usage?.completion_tokens))
      ? Number(data.usage.completion_tokens)
      : estimateTokens(text);
    const cost = calculateTokenCost({ provider: providerName, model, inputTokens, outputTokens });
    return {
      ok: true,
      provider: providerName,
      model: `${providerName}/${model}`,
      text,
      json: req.responseFormat === 'json' ? extractJsonFromText(text) : null,
      ...cost,
      costUsd: cost.totalCostUsd,
      latencyMs: Date.now() - started,
      degraded: false,
    };
  }

  async function invokeAnthropic(req) {
    const apiKey = req.apiKey || config.anthropicApiKey;
    if (!apiKey) {
      const err = new Error('ANTHROPIC_API_KEY is not configured (opt-in BYOK).');
      err.code = 'PROVIDER_NOT_CONFIGURED';
      throw err;
    }
    const endpoint = req.baseUrl || config.anthropicBaseUrl;
    await assertSafeProviderEndpoint(endpoint, { allowLoopback: false, lookupImpl });
    const model = req.model || config.anthropicModel;
    const allMsgs = normalizeMessages(req.messages, req.systemPrompt);
    const systemParts = allMsgs.filter((m) => m.role === 'system').map((m) => m.content);
    const convMsgs = allMsgs
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));
    if (!convMsgs.length) convMsgs.push({ role: 'user', content: 'Respond concisely.' });
    const body = {
      model,
      max_tokens: Number.isFinite(Number(req.maxTokens)) ? Math.max(16, Math.floor(Number(req.maxTokens))) : 1024,
      temperature: typeof req.temperature === 'number' ? req.temperature : 0.4,
      ...(systemParts.length ? { system: systemParts.join('\n\n') } : {}),
      messages: convMsgs,
    };
    const started = Date.now();
    const rawText = await timedFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    }, allSecrets({ ...req, apiKey }));
    const data = JSON.parse(rawText || '{}');
    const text = Array.isArray(data.content)
      ? data.content.filter((b) => b && b.type === 'text').map((b) => b.text).join('\n').trim()
      : String(data.completion ?? '').trim();
    const inputTokens = Number.isFinite(Number(data.usage?.input_tokens))
      ? Number(data.usage.input_tokens)
      : estimateTokens(allMsgs);
    const outputTokens = Number.isFinite(Number(data.usage?.output_tokens))
      ? Number(data.usage.output_tokens)
      : estimateTokens(text);
    const cost = calculateTokenCost({ provider: 'anthropic', model, inputTokens, outputTokens });
    return {
      ok: true,
      provider: 'anthropic',
      model: `anthropic/${model}`,
      text,
      json: req.responseFormat === 'json' ? extractJsonFromText(text) : null,
      ...cost,
      costUsd: cost.totalCostUsd,
      latencyMs: Date.now() - started,
      degraded: false,
    };
  }

  async function invokeGemini(req) {
    const apiKey = req.apiKey || config.geminiApiKey;
    if (!apiKey) {
      const err = new Error('GEMINI_API_KEY is not configured (opt-in BYOK).');
      err.code = 'PROVIDER_NOT_CONFIGURED';
      throw err;
    }
    const model = String(req.model || config.geminiModel).replace(/[^a-zA-Z0-9._-]/g, '');
    const base = String(req.baseUrl || config.geminiBaseUrl).replace(/\/+$/, '');
    const endpoint = `${base}/${encodeURIComponent(model)}:generateContent`;
    await assertSafeProviderEndpoint(endpoint, { allowLoopback: false, lookupImpl });
    const allMsgs = normalizeMessages(req.messages, req.systemPrompt);
    const systemParts = allMsgs.filter((m) => m.role === 'system').map((m) => m.content);
    const contents = allMsgs
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
    if (!contents.length) contents.push({ role: 'user', parts: [{ text: '' }] });
    const body = {
      contents,
      ...(systemParts.length ? { systemInstruction: { parts: [{ text: systemParts.join('\n\n') }] } } : {}),
      generationConfig: {
        temperature: typeof req.temperature === 'number' ? req.temperature : 0.4,
        ...(Number.isFinite(Number(req.maxTokens)) ? { maxOutputTokens: Math.max(16, Math.floor(Number(req.maxTokens))) } : {}),
        ...(req.responseFormat === 'json' ? { responseMimeType: 'application/json' } : {}),
      },
    };
    const started = Date.now();
    const rawText = await timedFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    }, allSecrets({ ...req, apiKey }));
    const data = JSON.parse(rawText || '{}');
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('\n').trim();
    const inputTokens = Number.isFinite(Number(data.usageMetadata?.promptTokenCount))
      ? Number(data.usageMetadata.promptTokenCount)
      : estimateTokens(allMsgs);
    const outputTokens = Number.isFinite(Number(data.usageMetadata?.candidatesTokenCount))
      ? Number(data.usageMetadata.candidatesTokenCount)
      : estimateTokens(text);
    const cost = calculateTokenCost({ provider: 'gemini', model, inputTokens, outputTokens });
    return {
      ok: true,
      provider: 'gemini',
      model: `gemini/${model}`,
      text,
      json: req.responseFormat === 'json' ? extractJsonFromText(text) : null,
      ...cost,
      costUsd: cost.totalCostUsd,
      latencyMs: Date.now() - started,
      degraded: false,
    };
  }

  function invokeRuleFallback(req, fallbackReason = '') {
    const started = Date.now();
    const messages = normalizeMessages(req.messages, req.systemPrompt);
    const { text, json } = buildDeterministicRuleResponse(req);
    const inputTokens = estimateTokens(messages);
    const outputTokens = estimateTokens(text);
    const cost = calculateTokenCost({
      provider: 'rule_fallback',
      model: DEFAULT_MODELS.rule_fallback,
      inputTokens,
      outputTokens,
    });
    return {
      ok: true,
      provider: 'rule_fallback',
      model: DEFAULT_MODELS.rule_fallback,
      text,
      json,
      ...cost,
      costUsd: 0,
      latencyMs: Date.now() - started,
      degraded: true,
      fallbackReason: fallbackReason || 'Deterministic zero-cost local rule provider',
    };
  }

  async function callProvider(providerName, req = {}) {
    const prov = String(providerName || config.defaultProvider || 'ollama').toLowerCase();
    let result;
    switch (prov) {
      case 'ollama':
        result = await invokeOllama(req);
        break;
      case 'openai':
        result = await invokeOpenAiCompatible('openai', req);
        break;
      case 'groq':
        result = await invokeOpenAiCompatible('groq', req);
        break;
      case 'anthropic':
        result = await invokeAnthropic(req);
        break;
      case 'gemini':
      case 'google':
        result = await invokeGemini(req);
        break;
      case 'rule_fallback':
      case 'deterministic':
        result = invokeRuleFallback(req, req.fallbackReason || '');
        break;
      default:
        throw new Error(`Unsupported LLM provider "${prov}". Supported: ollama, openai, anthropic, gemini, groq, rule_fallback.`);
    }
    recordCost(req.costTracker, result, { provider: result.provider, model: result.model, step: req.step || 'llm_call' });
    return result;
  }

  function resolveProviderOrder(preferred) {
    const order = [];
    const add = (p) => {
      const clean = String(p || '').toLowerCase();
      if (clean && !order.includes(clean)) order.push(clean);
    };
    if (preferred) add(preferred);
    add(config.defaultProvider);
    // Default $0 local Ollama before optional cloud BYOK unless explicitly chosen
    add('ollama');
    if (config.openaiApiKey) add('openai');
    if (config.anthropicApiKey) add('anthropic');
    if (config.geminiApiKey) add('gemini');
    if (config.groqApiKey) add('groq');
    add('rule_fallback');
    return order;
  }

  async function complete(req = {}) {
    const allowFallback = req.allowFallback !== false;
    const requestedProvider = req.provider ? String(req.provider).toLowerCase() : null;

    if (!allowFallback) {
      return callProvider(requestedProvider || config.defaultProvider, req);
    }

    const order = Array.isArray(req.providerOrder) && req.providerOrder.length
      ? req.providerOrder
      : resolveProviderOrder(requestedProvider);
    const errors = [];

    for (const providerName of order) {
      if (providerName === 'rule_fallback') {
        const res = invokeRuleFallback(
          req,
          errors.length ? errors.map((e) => `${e.provider}: ${e.error}`).join('; ') : 'Local zero-cost rule mode'
        );
        res.attempts = errors;
        recordCost(req.costTracker, res, { provider: res.provider, model: res.model, step: req.step || 'llm_call' });
        return res;
      }
      try {
        const res = await callProvider(providerName, req);
        res.attempts = errors;
        return res;
      } catch (err) {
        errors.push({
          provider: providerName,
          code: err && err.code ? err.code : 'LLM_PROVIDER_ERROR',
          error: redactSecrets(err && err.message ? err.message : String(err), allSecrets(req)),
        });
      }
    }

    const fallback = invokeRuleFallback(req, errors.map((e) => `${e.provider}: ${e.error}`).join('; '));
    fallback.attempts = errors;
    return fallback;
  }

  function listProviders() {
    return [
      {
        id: 'ollama',
        label: 'Local Ollama ($0)',
        costTier: '$0_local',
        configured: true,
        defaultModel: config.ollamaModel,
        endpoint: validateOllamaBaseUrl(config.ollamaUrl).baseUrl || DEFAULT_OLLAMA_URL,
      },
      {
        id: 'openai',
        label: 'OpenAI (BYOK)',
        costTier: 'byok_cloud',
        configured: Boolean(config.openaiApiKey),
        defaultModel: config.openaiModel,
      },
      {
        id: 'anthropic',
        label: 'Anthropic Claude (BYOK)',
        costTier: 'byok_cloud',
        configured: Boolean(config.anthropicApiKey),
        defaultModel: config.anthropicModel,
      },
      {
        id: 'gemini',
        label: 'Google Gemini (BYOK)',
        costTier: 'byok_cloud',
        configured: Boolean(config.geminiApiKey),
        defaultModel: config.geminiModel,
      },
      {
        id: 'groq',
        label: 'Groq (BYOK)',
        costTier: 'byok_cloud',
        configured: Boolean(config.groqApiKey),
        defaultModel: config.groqModel,
      },
      {
        id: 'rule_fallback',
        label: 'Deterministic Rule Engine ($0)',
        costTier: '$0_deterministic',
        configured: true,
        defaultModel: DEFAULT_MODELS.rule_fallback,
      },
    ];
  }

  return {
    complete,
    callProvider,
    listProviders,
    estimateTokens,
    calculateTokenCost,
    resolveModelPricing,
    extractJsonFromText,
    redactSecrets,
  };
}

module.exports = {
  DEFAULT_MODELS,
  DEFAULT_OLLAMA_URL,
  MODEL_PRICING,
  PROVIDER_ENDPOINTS,
  createLlmRouter,
  estimateTokens,
  calculateTokenCost,
  resolveModelPricing,
  validateOllamaBaseUrl,
  assertSafeProviderEndpoint,
  extractJsonFromText,
  redactSecrets,
};
