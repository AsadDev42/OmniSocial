'use strict';

// PZ-119: Headless Embedding JWT Issuance & Self-Hosted White-Label Tenant Config
// - Embed tokens are gated behind OMNI_ENTERPRISE_EMBED=1 and use a domain-separated
//   HMAC key + distinct typ ('OMNI-EMBED+JWT') so they can NEVER impersonate user JWTs.
// - White-label config is stored purely in SQLite (tenant_branding) and NEVER mutates
//   frozen brand/* files on disk.

const crypto = require('node:crypto');

const EMBED_SCOPES = Object.freeze([
  'embed.composer',
  'embed.calendar',
  'embed.queue',
  'embed.analytics',
  'embed.connect',
  'embed.inbox',
]);

const DEFAULT_EMBED_SCOPES = Object.freeze(['embed.composer', 'embed.calendar', 'embed.queue']);
const MIN_EMBED_TTL_SECONDS = 60;
const MAX_EMBED_TTL_SECONDS = 3600;
const DEFAULT_EMBED_TTL_SECONDS = 900;

const EMBED_JWT_TYP = 'OMNI-EMBED+JWT';
const EMBED_JWT_ISS = 'omnisocial-embed';
const EMBED_JWT_AUD = 'omnisocial-embed';

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/;
const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const DOMAIN_RE = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;

function isEnterpriseEmbedEnabled(env = process.env) {
  return String((env && env.OMNI_ENTERPRISE_EMBED) || '').trim() === '1';
}

function deriveEmbedSigningKey(jwtSecret) {
  if (!jwtSecret || typeof jwtSecret !== 'string') {
    throw Object.assign(new Error('JWT signing secret is required for headless embed token operations.'), { status: 503 });
  }
  return crypto.createHmac('sha256', jwtSecret).update('omnisocial-enterprise-embed-v1', 'utf8').digest();
}

function b64urlJson(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

function isValidOrigin(raw) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 256 || CONTROL_CHARS_RE.test(raw)) return false;
  let u;
  try { u = new URL(raw.trim()); } catch { return false; }
  if (u.origin !== raw.trim()) return false;
  if (u.username || u.password) return false;
  if (u.protocol === 'https:') {
    const h = u.hostname.toLowerCase();
    return Boolean(h && !h.endsWith('.internal') && !h.endsWith('.local'));
  }
  if (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname.toLowerCase())) {
    return true;
  }
  return false;
}

function validateSupportUrl(raw) {
  if (raw === '' || raw === null || raw === undefined) return { ok: true, value: '' };
  if (typeof raw !== 'string') return { ok: false, error: 'support_url must be a string.' };
  const s = raw.trim();
  if (!s) return { ok: true, value: '' };
  if (s.length > 512 || CONTROL_CHARS_RE.test(s) || /\s/.test(s)) {
    return { ok: false, error: 'support_url contains disallowed characters or exceeds 512 chars.' };
  }
  let u;
  try { u = new URL(s); } catch { return { ok: false, error: 'support_url must be a valid URL.' }; }
  if (u.protocol !== 'https:' || u.username || u.password) {
    return { ok: false, error: 'support_url must be a clean https:// URL.' };
  }
  return { ok: true, value: u.href };
}

function validateLogoUrl(raw) {
  if (raw === '' || raw === null || raw === undefined) return { ok: true, value: '' };
  if (typeof raw !== 'string') return { ok: false, error: 'logo_url must be a string.' };
  const s = raw.trim();
  if (!s) return { ok: true, value: '' };
  if (s.length > 512 || CONTROL_CHARS_RE.test(s) || /\s/.test(s)) {
    return { ok: false, error: 'logo_url contains disallowed characters or exceeds 512 chars.' };
  }
  if (s.startsWith('/') && !s.startsWith('//') && !s.includes('\\') && !s.includes('..')) {
    return { ok: true, value: s };
  }
  let u;
  try { u = new URL(s); } catch { return { ok: false, error: 'logo_url must be a valid https:// URL or relative path.' }; }
  if (u.protocol !== 'https:' || u.username || u.password) {
    return { ok: false, error: 'logo_url must be a clean https:// URL or relative path.' };
  }
  return { ok: true, value: u.href };
}

function validateCustomDomain(raw) {
  if (raw === '' || raw === null || raw === undefined) return { ok: true, value: '' };
  if (typeof raw !== 'string') return { ok: false, error: 'custom_domain must be a hostname string.' };
  const s = raw.trim().toLowerCase();
  if (!s) return { ok: true, value: '' };
  if (s.includes('://') || s.includes('/') || s.includes(':')) {
    return { ok: false, error: 'custom_domain must be a bare hostname without protocol, port, or path.' };
  }
  if (s === 'localhost' || s.endsWith('.local') || s.endsWith('.internal') || s.endsWith('.localhost')) {
    return { ok: false, error: 'custom_domain must be a public FQDN.' };
  }
  if (!DOMAIN_RE.test(s)) {
    return { ok: false, error: 'custom_domain is not a valid domain name.' };
  }
  return { ok: true, value: s };
}

function hydrateTenantBranding(workspaceId, row) {
  let embedAllowedOrigins = [];
  if (row && row.embed_allowed_origins_json) {
    try {
      const parsed = JSON.parse(row.embed_allowed_origins_json);
      if (Array.isArray(parsed)) embedAllowedOrigins = parsed.filter((o) => typeof o === 'string');
    } catch { embedAllowedOrigins = []; }
  }
  return {
    workspace_id: Number(workspaceId),
    brand_name: (row && row.brand_name) || 'OmniSocial',
    support_url: (row && row.support_url) || '',
    custom_domain: (row && row.custom_domain) || '',
    logo_url: (row && row.logo_url) || '',
    accent_color: (row && row.accent_color) || '#6938dc',
    hide_powered_by: row ? Boolean(row.hide_powered_by) : false,
    embed_allowed_origins: embedAllowedOrigins,
    is_custom: Boolean(row),
    frozen_brand_assets_untouched: true,
    updated_at: (row && row.updated_at) || null,
  };
}

function getTenantBranding(db, workspaceId) {
  const row = db.prepare('SELECT * FROM tenant_branding WHERE workspace_id = ?').get(workspaceId);
  return hydrateTenantBranding(workspaceId, row);
}

function resolveTenantBrandingByDomain(db, rawDomain) {
  const check = validateCustomDomain(rawDomain);
  if (!check.ok || !check.value) return null;
  const row = db.prepare('SELECT * FROM tenant_branding WHERE lower(custom_domain) = ?').get(check.value);
  if (!row) return null;
  const hydrated = hydrateTenantBranding(row.workspace_id, row);
  return {
    workspace_id: hydrated.workspace_id,
    brand_name: hydrated.brand_name,
    support_url: hydrated.support_url,
    custom_domain: hydrated.custom_domain,
    logo_url: hydrated.logo_url,
    accent_color: hydrated.accent_color,
    hide_powered_by: hydrated.hide_powered_by,
    frozen_brand_assets_untouched: true,
  };
}

function upsertTenantBranding(db, workspaceId, patch = {}, { updatedBy = null, now = new Date() } = {}) {
  const current = getTenantBranding(db, workspaceId);
  const next = { ...current };

  if (Object.hasOwn(patch, 'brand_name')) {
    const raw = typeof patch.brand_name === 'string' ? patch.brand_name.trim() : '';
    if (!raw || raw.length > 80 || CONTROL_CHARS_RE.test(raw) || /[<>]/.test(raw)) {
      throw new Error('brand_name must be 1-80 characters without HTML or control characters.');
    }
    next.brand_name = raw;
  }

  if (Object.hasOwn(patch, 'support_url')) {
    const res = validateSupportUrl(patch.support_url);
    if (!res.ok) throw new Error(res.error);
    next.support_url = res.value;
  }

  if (Object.hasOwn(patch, 'logo_url')) {
    const res = validateLogoUrl(patch.logo_url);
    if (!res.ok) throw new Error(res.error);
    next.logo_url = res.value;
  }

  if (Object.hasOwn(patch, 'custom_domain')) {
    const res = validateCustomDomain(patch.custom_domain);
    if (!res.ok) throw new Error(res.error);
    if (res.value) {
      const conflict = db.prepare(
        'SELECT workspace_id FROM tenant_branding WHERE lower(custom_domain) = ? AND workspace_id != ?'
      ).get(res.value, workspaceId);
      if (conflict) {
        const err = new Error(`custom_domain "${res.value}" is already claimed by another workspace.`);
        err.status = 409;
        throw err;
      }
    }
    next.custom_domain = res.value;
  }

  if (Object.hasOwn(patch, 'accent_color')) {
    const raw = typeof patch.accent_color === 'string' ? patch.accent_color.trim().toLowerCase() : '';
    if (!HEX_COLOR_RE.test(raw)) {
      throw new Error('accent_color must be a valid hex color (#rgb or #rrggbb).');
    }
    next.accent_color = raw;
  }

  if (Object.hasOwn(patch, 'hide_powered_by')) {
    if (typeof patch.hide_powered_by !== 'boolean') {
      throw new Error('hide_powered_by must be a boolean.');
    }
    next.hide_powered_by = patch.hide_powered_by;
  }

  if (Object.hasOwn(patch, 'embed_allowed_origins')) {
    if (!Array.isArray(patch.embed_allowed_origins) || patch.embed_allowed_origins.length > 10) {
      throw new Error('embed_allowed_origins must be an array of at most 10 origins.');
    }
    const cleanOrigins = [];
    for (const o of patch.embed_allowed_origins) {
      if (!isValidOrigin(o)) {
        throw new Error(`Invalid embed origin "${String(o)}". Use a canonical https:// origin.`);
      }
      if (!cleanOrigins.includes(o.trim())) cleanOrigins.push(o.trim());
    }
    next.embed_allowed_origins = cleanOrigins;
  }

  const nowIso = now.toISOString();
  db.prepare(
    `INSERT INTO tenant_branding (
       workspace_id, brand_name, support_url, custom_domain, logo_url,
       accent_color, hide_powered_by, embed_allowed_origins_json, updated_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(workspace_id) DO UPDATE SET
       brand_name = excluded.brand_name,
       support_url = excluded.support_url,
       custom_domain = excluded.custom_domain,
       logo_url = excluded.logo_url,
       accent_color = excluded.accent_color,
       hide_powered_by = excluded.hide_powered_by,
       embed_allowed_origins_json = excluded.embed_allowed_origins_json,
       updated_by = excluded.updated_by,
       updated_at = excluded.updated_at`
  ).run(
    workspaceId,
    next.brand_name,
    next.support_url,
    next.custom_domain,
    next.logo_url,
    next.accent_color,
    next.hide_powered_by ? 1 : 0,
    JSON.stringify(next.embed_allowed_origins),
    updatedBy,
    nowIso,
    nowIso
  );

  return getTenantBranding(db, workspaceId);
}

// ---- Headless Embedding Token Issuance & Verification ----

function issueEmbedToken(db, {
  workspaceId,
  issuedByUserId,
  scopes = DEFAULT_EMBED_SCOPES,
  ttlSeconds = DEFAULT_EMBED_TTL_SECONDS,
  origin = '',
  externalUserId = '',
  jwtSecret,
  env = process.env,
  now = () => new Date(),
} = {}) {
  if (!isEnterpriseEmbedEnabled(env)) {
    const err = new Error('Headless embedding is disabled (set OMNI_ENTERPRISE_EMBED=1 to enable).');
    err.status = 403;
    err.code = 'ENTERPRISE_EMBED_DISABLED';
    throw err;
  }

  const wsId = Number(workspaceId);
  if (!Number.isInteger(wsId) || wsId < 1) {
    const err = new Error('Valid workspace_id is required.');
    err.status = 400;
    throw err;
  }

  const rawScopes = Array.isArray(scopes) ? scopes : DEFAULT_EMBED_SCOPES;
  const cleanScopes = [...new Set(rawScopes.map((s) => String(s || '').trim()))]
    .filter((s) => EMBED_SCOPES.includes(s));
  if (!cleanScopes.length || cleanScopes.length !== rawScopes.length) {
    const err = new Error(`scopes must be a non-empty subset of: ${EMBED_SCOPES.join(', ')}`);
    err.status = 400;
    throw err;
  }

  const ttl = Number(ttlSeconds ?? DEFAULT_EMBED_TTL_SECONDS);
  if (!Number.isInteger(ttl) || ttl < MIN_EMBED_TTL_SECONDS || ttl > MAX_EMBED_TTL_SECONDS) {
    const err = new Error(`ttl_seconds must be an integer between ${MIN_EMBED_TTL_SECONDS} and ${MAX_EMBED_TTL_SECONDS}.`);
    err.status = 400;
    throw err;
  }

  const branding = getTenantBranding(db, wsId);
  const cleanOrigin = String(origin || '').trim();
  if (cleanOrigin) {
    if (!isValidOrigin(cleanOrigin)) {
      const err = new Error('origin must be a valid canonical https:// (or localhost) origin.');
      err.status = 400;
      throw err;
    }
    if (branding.embed_allowed_origins.length > 0 && !branding.embed_allowed_origins.includes(cleanOrigin)) {
      const err = new Error(`origin "${cleanOrigin}" is not in workspace embed_allowed_origins.`);
      err.status = 403;
      err.code = 'EMBED_ORIGIN_NOT_ALLOWED';
      throw err;
    }
  } else if (branding.embed_allowed_origins.length > 0) {
    const err = new Error('origin is required when workspace embed_allowed_origins is configured.');
    err.status = 400;
    throw err;
  }

  const cleanExternalUser = String(externalUserId || '').trim();
  if (cleanExternalUser.length > 128 || CONTROL_CHARS_RE.test(cleanExternalUser)) {
    const err = new Error('external_user_id must be <= 128 printable characters.');
    err.status = 400;
    throw err;
  }

  const nowSec = Math.floor(now().getTime() / 1000);
  const expSec = nowSec + ttl;
  const jti = `emb_${crypto.randomBytes(12).toString('hex')}`;
  const header = b64urlJson({ alg: 'HS256', typ: EMBED_JWT_TYP });
  const payload = b64urlJson({
    iss: EMBED_JWT_ISS,
    aud: EMBED_JWT_AUD,
    jti,
    sub: issuedByUserId || null,
    workspace_id: wsId,
    scopes: cleanScopes,
    origin: cleanOrigin || null,
    external_user_id: cleanExternalUser || null,
    iat: nowSec,
    exp: expSec,
  });

  const signingKey = deriveEmbedSigningKey(jwtSecret);
  const sig = crypto.createHmac('sha256', signingKey).update(`${header}.${payload}`, 'utf8').digest('base64url');
  const token = `${header}.${payload}.${sig}`;

  return {
    ok: true,
    token,
    token_type: 'Bearer',
    jti,
    workspace_id: wsId,
    scopes: cleanScopes,
    origin: cleanOrigin || null,
    external_user_id: cleanExternalUser || null,
    ttl_seconds: ttl,
    expires_at: new Date(expSec * 1000).toISOString(),
  };
}

function verifyEmbedToken(token, {
  jwtSecret,
  expectedWorkspaceId = null,
  requiredScope = null,
  origin = null,
  env = process.env,
  nowSec = Math.floor(Date.now() / 1000),
} = {}) {
  if (!isEnterpriseEmbedEnabled(env)) {
    return { valid: false, code: 'ENTERPRISE_EMBED_DISABLED', reason: 'Headless embedding is disabled.' };
  }
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 3) return { valid: false, reason: 'malformed_token' };
  if (parts.some((p) => !p || Buffer.from(p, 'base64url').toString('base64url') !== p)) {
    return { valid: false, reason: 'malformed_token' };
  }

  const signingKey = deriveEmbedSigningKey(jwtSecret);
  const expectedSig = crypto.createHmac('sha256', signingKey).update(`${parts[0]}.${parts[1]}`, 'utf8').digest();
  const actualSig = Buffer.from(parts[2], 'base64url');
  if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
    return { valid: false, reason: 'invalid_signature' };
  }

  let header;
  let payload;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    return { valid: false, reason: 'malformed_json' };
  }

  if (!header || header.alg !== 'HS256' || header.typ !== EMBED_JWT_TYP) {
    return { valid: false, reason: 'invalid_token_type' };
  }
  if (!payload || payload.iss !== EMBED_JWT_ISS || payload.aud !== EMBED_JWT_AUD) {
    return { valid: false, reason: 'invalid_issuer_or_audience' };
  }
  if (!Number.isInteger(payload.workspace_id) || payload.workspace_id < 1) {
    return { valid: false, reason: 'missing_workspace_id' };
  }
  if (!Number.isInteger(payload.exp) || payload.exp <= nowSec) {
    return { valid: false, reason: 'token_expired' };
  }
  if (Number.isInteger(payload.iat) && payload.iat > nowSec + 60) {
    return { valid: false, reason: 'invalid_iat' };
  }
  if (expectedWorkspaceId !== null && Number(expectedWorkspaceId) !== payload.workspace_id) {
    return { valid: false, reason: 'workspace_mismatch' };
  }
  const scopes = Array.isArray(payload.scopes) ? payload.scopes : [];
  if (requiredScope && !scopes.includes(requiredScope)) {
    return { valid: false, reason: 'missing_required_scope' };
  }
  if (payload.origin && origin && String(origin).trim() !== payload.origin) {
    return { valid: false, reason: 'origin_mismatch' };
  }

  return { valid: true, claims: payload };
}

module.exports = {
  EMBED_SCOPES,
  DEFAULT_EMBED_SCOPES,
  EMBED_JWT_TYP,
  isEnterpriseEmbedEnabled,
  getTenantBranding,
  resolveTenantBrandingByDomain,
  upsertTenantBranding,
  issueEmbedToken,
  verifyEmbedToken,
};
