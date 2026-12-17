'use strict';

// @omnisocial/sdk — Zero-dependency native-fetch SDK for OmniSocial Public REST API v1.
// Supports Bearer API Keys (omni_live_...), optional Ed25519 request signing, MCP tool calls,
// and constant-time HMAC-SHA256 webhook signature verification.

const crypto = require('node:crypto');

class OmniSocialError extends Error {
  constructor(message, { status = 0, code = 'request_failed', body = null } = {}) {
    super(message);
    this.name = 'OmniSocialError';
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

function verifyWebhookSignature(secret, signatureHeader, rawBody, maxSkewSeconds = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!secret || typeof signatureHeader !== 'string') return { valid: false, reason: 'missing_signature' };
  const parts = Object.create(null);
  for (const segment of signatureHeader.split(',')) {
    const idx = segment.indexOf('=');
    if (idx <= 0) continue;
    parts[segment.slice(0, idx).trim()] = segment.slice(idx + 1).trim();
  }
  if (!parts.t || !parts.v1 || !/^\d+$/.test(parts.t) || !/^[0-9a-f]{64}$/i.test(parts.v1)) {
    return { valid: false, reason: 'malformed_signature_header' };
  }
  const ts = Number(parts.t);
  if (Math.abs(nowSec - ts) > maxSkewSeconds) {
    return { valid: false, reason: 'timestamp_out_of_range' };
  }
  const body = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody ?? {});
  const expected = crypto
    .createHmac('sha256', String(secret))
    .update(`${parts.t}.${body}`, 'utf8')
    .digest('hex');
  const a = Buffer.from(parts.v1.toLowerCase(), 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  return { valid: true, timestamp: ts };
}

class OmniSocialClient {
  constructor({
    baseUrl = 'http://127.0.0.1:3000',
    apiKey = '',
    workspaceId = null,
    agentPrivateKeyPem = null,
    agentId = null,
    timeoutMs = 15000,
    fetchImpl = globalThis.fetch,
  } = {}) {
    if (typeof fetchImpl !== 'function') {
      throw new TypeError('OmniSocialClient requires a fetch implementation (Node 20+ native fetch or custom fetchImpl).');
    }
    this.baseUrl = String(baseUrl || 'http://127.0.0.1:3000').replace(/\/+$/, '');
    this.apiKey = String(apiKey || '').trim();
    this.workspaceId = workspaceId ?? null;
    this.agentPrivateKeyPem = agentPrivateKeyPem || null;
    this.agentId = agentId || null;
    this.timeoutMs = timeoutMs;
    this.fetchImpl = fetchImpl;
  }

  _qs(params = {}) {
    const qs = new URLSearchParams();
    const ws = params.workspace_id ?? this.workspaceId;
    if (ws !== null && ws !== undefined && ws !== '') qs.set('workspace_id', String(ws));
    for (const [k, v] of Object.entries(params)) {
      if (k === 'workspace_id' || v === undefined || v === null || v === '') continue;
      qs.set(k, String(v));
    }
    const str = qs.toString();
    return str ? `?${str}` : '';
  }

  async request(method, path, { query = null, body = undefined } = {}) {
    const queryStr = query ? this._qs(query) : '';
    const requestPath = `${path}${queryStr}`;
    const url = `${this.baseUrl}${requestPath}`;
    const rawBody = body !== undefined ? JSON.stringify(body) : undefined;
    const headers = {
      Accept: 'application/json',
      'User-Agent': '@omnisocial/sdk/1.0.0',
    };
    if (rawBody !== undefined) headers['Content-Type'] = 'application/json';
    if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
    if (this.agentPrivateKeyPem) {
      const nonce = crypto.randomBytes(16).toString('hex');
      const bodyHash = crypto.createHash('sha256').update(rawBody || '', 'utf8').digest('hex');
      const payload = `${String(method).toUpperCase()}\n${requestPath}\n${nonce}\n${bodyHash}`;
      headers['X-Omni-Nonce'] = nonce;
      headers['X-Omni-Agent-Sig'] = crypto
        .sign(null, Buffer.from(payload, 'utf8'), this.agentPrivateKeyPem)
        .toString('base64url');
      if (this.agentId) headers['X-Omni-Agent-Id'] = this.agentId;
    }

    const res = await this.fetchImpl(url, {
      method,
      headers,
      body: rawBody,
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const text = await res.text();
    let parsed = null;
    try { parsed = text ? JSON.parse(text) : {}; } catch { parsed = { raw: text }; }
    if (!res.ok) {
      throw new OmniSocialError(
        (parsed && (parsed.error || parsed.message)) || `HTTP ${res.status}`,
        { status: res.status, code: (parsed && parsed.code) || 'http_error', body: parsed }
      );
    }
    return parsed;
  }

  // OpenAPI & Channels
  getOpenApiSpec() { return this.request('GET', '/api/v1/openapi.json'); }
  listChannels() { return this.request('GET', '/api/v1/channels'); }
  getChannelSchema(platform) { return this.request('GET', `/api/v1/channels/${encodeURIComponent(platform)}/schema`); }
  listConnections(query = {}) { return this.request('GET', '/api/v1/connections', { query }); }

  // Posts Lifecycle
  listPosts(query = {}) { return this.request('GET', '/api/v1/posts', { query }); }
  getPost(id) { return this.request('GET', `/api/v1/posts/${encodeURIComponent(id)}`); }
  createPost(payload) {
    const body = this.workspaceId && payload.workspace_id === undefined
      ? { ...payload, workspace_id: this.workspaceId }
      : payload;
    return this.request('POST', '/api/v1/posts', { body });
  }
  updatePost(id, payload) { return this.request('PATCH', `/api/v1/posts/${encodeURIComponent(id)}`, { body: payload }); }
  deletePost(id) { return this.request('DELETE', `/api/v1/posts/${encodeURIComponent(id)}`); }
  schedulePost(id, payload) { return this.request('POST', `/api/v1/posts/${encodeURIComponent(id)}/schedule`, { body: payload }); }
  reschedulePost(id, payload) { return this.request('PATCH', `/api/v1/posts/${encodeURIComponent(id)}/reschedule`, { body: payload }); }
  submitPostForReview(id) { return this.request('POST', `/api/v1/posts/${encodeURIComponent(id)}/review`, { body: {} }); }
  approvePost(id) { return this.request('POST', `/api/v1/posts/${encodeURIComponent(id)}/approve`, { body: {} }); }

  // Slots & Agency Resources
  findNextSlot(payload) {
    const body = this.workspaceId && payload.workspace_id === undefined
      ? { ...payload, workspace_id: this.workspaceId }
      : payload;
    return this.request('POST', '/api/v1/slots/find-next', { body });
  }
  listCustomers(query = {}) { return this.request('GET', '/api/v1/customers', { query }); }
  listChannelSets(query = {}) { return this.request('GET', '/api/v1/channel-sets', { query }); }
  listSignatures(query = {}) { return this.request('GET', '/api/v1/signatures', { query }); }
  listTags(query = {}) { return this.request('GET', '/api/v1/tags', { query }); }

  // RSS, Webhooks & Shortlinks
  listRssFeeds(query = {}) { return this.request('GET', '/api/v1/rss-feeds', { query }); }
  createRssFeed(payload) { return this.request('POST', '/api/v1/rss-feeds', { body: payload }); }
  pollRssFeed(id) { return this.request('POST', `/api/v1/rss-feeds/${encodeURIComponent(id)}/poll`, { body: {} }); }
  listWebhooks(query = {}) { return this.request('GET', '/api/v1/webhooks', { query }); }
  createWebhook(payload) { return this.request('POST', '/api/v1/webhooks', { body: payload }); }
  testWebhook(id) { return this.request('POST', `/api/v1/webhooks/${encodeURIComponent(id)}/test`, { body: {} }); }
  listShortLinks(query = {}) { return this.request('GET', '/api/v1/short-links', { query }); }
  createShortLink(payload) { return this.request('POST', '/api/v1/short-links', { body: payload }); }
  getShortLinkStats(id) { return this.request('GET', `/api/v1/short-links/${encodeURIComponent(id)}/stats`); }

  // Analytics & Zero-Trust
  getAnalyticsSummary(query = {}) { return this.request('GET', '/api/v1/analytics/summary', { query }); }
  getPostingStreak(query = {}) { return this.request('GET', '/api/v1/analytics/streak', { query }); }
  listTrustIdentities(query = {}) { return this.request('GET', '/api/v1/trust/identities', { query }); }
  listDelegations(query = {}) { return this.request('GET', '/api/v1/trust/delegations', { query }); }
  listEvidence(query = {}) { return this.request('GET', '/api/v1/trust/evidence', { query }); }
  verifyEvidenceChain(query = {}) { return this.request('GET', '/api/v1/trust/evidence/verify', { query }); }
  exportEvidenceBundle(query = {}) { return this.request('GET', '/api/v1/trust/evidence/export', { query }); }
  listTraces(query = {}) { return this.request('GET', '/api/v1/trust/traces', { query }); }

  // MCP Tool Invocation over Public API v1
  callMcpTool(name, args = {}) {
    return this.request('POST', '/api/v1/mcp/tools/call', { body: { name, arguments: args } });
  }
}

module.exports = {
  OmniSocialClient,
  OmniSocialError,
  verifyWebhookSignature,
};
