'use strict';

// OmniSocial n8n / Make.com / Zapier compatible node definition and zero-dep executor.
const crypto = require('node:crypto');

const NODE_DESCRIPTION = Object.freeze({
  displayName: 'OmniSocial',
  name: 'omniSocial',
  group: ['transform'],
  version: 1,
  subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
  description: 'Draft, schedule, inspect slots, manage RSS feeds/shortlinks, and verify signed webhooks via OmniSocial Public API v1.',
  defaults: { name: 'OmniSocial' },
  inputs: ['main'],
  outputs: ['main'],
  credentials: [
    { name: 'omniSocialApi', required: true },
  ],
  properties: [
    {
      displayName: 'Resource',
      name: 'resource',
      type: 'options',
      noDataExpression: true,
      default: 'post',
      options: [
        { name: 'Post', value: 'post' },
        { name: 'Channel', value: 'channel' },
        { name: 'Slot', value: 'slot' },
        { name: 'RSS Feed', value: 'rss' },
        { name: 'Shortlink', value: 'shortlink' },
        { name: 'MCP Tool', value: 'mcp' },
      ],
    },
    {
      displayName: 'Operation',
      name: 'operation',
      type: 'options',
      noDataExpression: true,
      default: 'create',
      options: [
        { name: 'Create', value: 'create' },
        { name: 'List', value: 'list' },
        { name: 'Schedule', value: 'schedule' },
        { name: 'Find Next Slot', value: 'findNext' },
        { name: 'Poll Feed', value: 'poll' },
        { name: 'Call MCP Tool', value: 'callTool' },
      ],
    },
  ],
});

function verifyOmniWebhook(secret, signatureHeader, rawBody, maxSkewSec = 300) {
  if (!secret || typeof signatureHeader !== 'string') return false;
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((p) => {
      const i = p.indexOf('=');
      return i > 0 ? [p.slice(0, i).trim(), p.slice(i + 1).trim()] : ['', ''];
    })
  );
  if (!parts.t || !parts.v1 || !/^\d+$/.test(parts.t) || !/^[0-9a-f]{64}$/i.test(parts.v1)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(parts.t)) > maxSkewSec) return false;
  const body = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody ?? {});
  const expected = crypto.createHmac('sha256', String(secret)).update(`${parts.t}.${body}`, 'utf8').digest('hex');
  const a = Buffer.from(parts.v1.toLowerCase(), 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

class OmniSocial {
  constructor() {
    this.description = NODE_DESCRIPTION;
  }

  async execute(context, fetchImpl = globalThis.fetch) {
    const ctx = context || this;
    const creds = await ctx.getCredentials('omniSocialApi');
    const baseUrl = String(creds.baseUrl || 'http://127.0.0.1:3000').replace(/\/+$/, '');
    const apiKey = String(creds.apiKey || '').trim();
    const items = ctx.getInputData();
    const output = [];

    for (let i = 0; i < items.length; i++) {
      const resource = ctx.getNodeParameter('resource', i, 'post');
      const operation = ctx.getNodeParameter('operation', i, 'list');
      const payload = ctx.getNodeParameter('payload', i, items[i].json || {});
      let method = 'GET';
      let endpoint = '/api/v1/posts';
      let body;

      if (resource === 'post' && operation === 'create') {
        method = 'POST';
        endpoint = '/api/v1/posts';
        body = payload;
      } else if (resource === 'post' && operation === 'schedule') {
        method = 'POST';
        endpoint = `/api/v1/posts/${encodeURIComponent(payload.id)}/schedule`;
        body = payload;
      } else if (resource === 'channel' && operation === 'list') {
        method = 'GET';
        endpoint = '/api/v1/channels';
      } else if (resource === 'slot' && operation === 'findNext') {
        method = 'POST';
        endpoint = '/api/v1/slots/find-next';
        body = payload;
      } else if (resource === 'rss' && operation === 'poll') {
        method = 'POST';
        endpoint = `/api/v1/rss-feeds/${encodeURIComponent(payload.id)}/poll`;
        body = {};
      } else if (resource === 'shortlink' && operation === 'create') {
        method = 'POST';
        endpoint = '/api/v1/short-links';
        body = payload;
      } else if (resource === 'mcp' && operation === 'callTool') {
        method = 'POST';
        endpoint = '/api/v1/mcp/tools/call';
        body = { name: payload.name, arguments: payload.arguments || {} };
      }

      const res = await fetchImpl(`${baseUrl}${endpoint}`, {
        method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${apiKey}`,
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => ({ ok: false, status: res.status }));
      if (!res.ok) {
        throw new Error(json.error || `OmniSocial API returned HTTP ${res.status}`);
      }
      output.push({ json });
    }

    return [output];
  }
}

const MAKE_ZAPIER_TEMPLATES = Object.freeze({
  make_create_draft: {
    module: 'http:ActionSendData',
    url: '{{baseUrl}}/api/v1/posts',
    method: 'POST',
    headers: { Authorization: 'Bearer {{omni_api_key}}', 'Content-Type': 'application/json' },
    body: { platform: '{{platform}}', text: '{{text}}', status: 'draft' },
  },
  zapier_webhook_trigger: {
    events: ['post.published', 'post.failed', 'post.review_requested', 'post.approved', 'rss.item_imported', 'agent.trust_alert'],
    signature_header: 'X-Omni-Signature-256',
    signature_format: 't=<unix_seconds>,v1=<hex_hmac_sha256(secret, t + "." + raw_body)>',
  },
});

module.exports = {
  OmniSocial,
  NODE_DESCRIPTION,
  MAKE_ZAPIER_TEMPLATES,
  verifyOmniWebhook,
};
