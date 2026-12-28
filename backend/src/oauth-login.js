'use strict';

// PZ-113, PZ-114: Opt-In Multi-Provider SSO & Generic OIDC Login
// Supports Google, GitHub, Apple, and Generic OIDC (Authentik/Keycloak/Okta/etc.)
// Pure Node built-ins only; PKCE S256, CSRF state, OIDC nonce, JWS/JWKS verification,
// SSRF-validated discovery & token fetches, and injectable fetchImpl/lookupImpl for tests.

const crypto = require('node:crypto');
const dns = require('node:dns');
const { encryptToken, decryptToken } = require('./crypto-box');
const { hashPasswordAsync, signToken } = require('./auth');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('./direct-publishers');
const { safeFetch } = require('./pinned-fetch');
const { ensureWorkspace } = require('./connect-team');
const { rollbackIfActive } = require('./sqlite-transactions');

const SUPPORTED_SSO_PROVIDERS = Object.freeze(['google', 'github', 'apple', 'oidc']);
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const DISCOVERY_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_UPSTREAM_BYTES = 256 * 1024; // 256 KiB cap
const FETCH_TIMEOUT_MS = 10000;

const EMAIL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

// Cache discovery docs keyed weakly by fetchImpl so isolated tests never share cache state.
const discoveryCacheByFetch = new WeakMap();

const STATIC_PROVIDERS = Object.freeze({
  google: Object.freeze({
    id: 'google',
    label: 'Google',
    protocol: 'oidc',
    issuer: 'https://accounts.google.com',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    userinfoEndpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
    jwksUri: 'https://www.googleapis.com/oauth2/v3/certs',
    defaultScopes: 'openid email profile',
    supportsPkce: true,
    requiresNonce: true,
  }),
  github: Object.freeze({
    id: 'github',
    label: 'GitHub',
    protocol: 'oauth2',
    issuer: 'https://github.com',
    authorizationEndpoint: 'https://github.com/login/oauth/authorize',
    tokenEndpoint: 'https://github.com/login/oauth/access_token',
    userinfoEndpoint: 'https://api.github.com/user',
    emailsEndpoint: 'https://api.github.com/user/emails',
    jwksUri: null,
    defaultScopes: 'read:user user:email',
    supportsPkce: true,
    requiresNonce: false,
  }),
  apple: Object.freeze({
    id: 'apple',
    label: 'Apple',
    protocol: 'oidc',
    issuer: 'https://appleid.apple.com',
    authorizationEndpoint: 'https://appleid.apple.com/auth/authorize',
    tokenEndpoint: 'https://appleid.apple.com/auth/token',
    userinfoEndpoint: null,
    jwksUri: 'https://appleid.apple.com/auth/keys',
    defaultScopes: 'openid email name',
    supportsPkce: true,
    requiresNonce: true,
  }),
});

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function timingSafeEqualHex(aHex, bHex) {
  if (typeof aHex !== 'string' || typeof bHex !== 'string') return false;
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function generatePkcePair() {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier, 'utf8').digest('base64url');
  return {
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: 'S256',
  };
}

function verifyPkceS256(codeVerifier, codeChallenge) {
  if (typeof codeVerifier !== 'string' || codeVerifier.length < 43 || codeVerifier.length > 128) return false;
  if (typeof codeChallenge !== 'string' || !/^[A-Za-z0-9_-]{43,128}$/.test(codeChallenge)) return false;
  const expected = crypto.createHash('sha256').update(codeVerifier, 'utf8').digest('base64url');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(codeChallenge, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function normalizeEmail(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().toLowerCase();
  if (!clean || clean.length > 254 || !EMAIL_RE.test(clean)) return '';
  const at = clean.lastIndexOf('@');
  const labels = clean.slice(at + 1).split('.');
  const tld = labels[labels.length - 1];
  if (at > 64 || !labels.every((l) => l.length <= 63)) return '';
  if (!(/^[a-z]{2,63}$/.test(tld) || /^xn--[a-z0-9-]{2,59}$/.test(tld))) return '';
  return clean;
}

function sanitizeReturnTo(raw) {
  if (typeof raw !== 'string') return '/';
  const clean = raw.trim();
  if (!clean || clean.length > 512) return '/';
  if (/[\u0000-\u001F\u007F\\]/.test(clean)) return '/';
  if (!clean.startsWith('/') || clean.startsWith('//') || clean.startsWith('/\\')) return '/';
  return clean;
}

function isValidCallbackRedirectUri(rawUri) {
  if (typeof rawUri !== 'string' || !rawUri.trim() || rawUri.length > 1024) return false;
  if (/[\u0000-\u001F\u007F\\]/.test(rawUri)) return false;
  let u;
  try { u = new URL(rawUri.trim()); } catch { return false; }
  if (u.username || u.password || u.hash) return false;
  if (u.protocol === 'https:') {
    const check = validatePublicHttpsUrl(u.href, { label: 'Redirect URI', maxLength: 1024 });
    return check.ok;
  }
  if (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname.toLowerCase())) {
    return true;
  }
  return false;
}

function getSsoProviderConfig(provider, env = process.env) {
  const id = String(provider || '').trim().toLowerCase();
  if (!SUPPORTED_SSO_PROVIDERS.includes(id)) return null;

  const baseRedirectOrigin = String(env.OMNI_OAUTH_REDIRECT_BASE || env.PUBLIC_ORIGIN || '').trim().replace(/\/+$/, '');
  const defaultRedirectUri = baseRedirectOrigin ? `${baseRedirectOrigin}/api/auth/sso/${id}/callback` : '';

  if (id === 'oidc') {
    const issuer = String(env.OMNI_OIDC_ISSUER || '').trim().replace(/\/+$/, '');
    const clientId = String(env.OMNI_OIDC_CLIENT_ID || env.CLIENT_ID || '').trim();
    const clientSecret = String(env.OMNI_OIDC_CLIENT_SECRET || env.CLIENT_SECRET || '').trim();
    const scopes = String(env.OMNI_OIDC_SCOPES || 'openid email profile').trim();
    const label = String(env.OMNI_OIDC_DISPLAY_NAME || 'Enterprise OIDC').trim().slice(0, 80) || 'Enterprise OIDC';
    const configured = Boolean(issuer && clientId);
    return {
      id: 'oidc',
      label,
      protocol: 'oidc',
      issuer,
      clientId,
      clientSecret,
      scopes,
      defaultRedirectUri,
      supportsPkce: true,
      requiresNonce: true,
      configured,
    };
  }

  const base = STATIC_PROVIDERS[id];
  const upper = id.toUpperCase();
  const clientId = String(env[`OMNI_OAUTH_${upper}_CLIENT_ID`] || '').trim();
  const clientSecret = String(env[`OMNI_OAUTH_${upper}_CLIENT_SECRET`] || '').trim();
  const scopes = String(env[`OMNI_OAUTH_${upper}_SCOPES`] || base.defaultScopes).trim();
  const configured = Boolean(clientId && (id === 'apple' ? true : clientSecret));

  return {
    ...base,
    clientId,
    clientSecret,
    scopes,
    defaultRedirectUri,
    configured,
  };
}

function listConfiguredSsoProviders(env = process.env) {
  return SUPPORTED_SSO_PROVIDERS.map((id) => {
    const cfg = getSsoProviderConfig(id, env);
    return {
      provider: cfg.id,
      label: cfg.label,
      protocol: cfg.protocol,
      configured: cfg.configured,
      supports_pkce: cfg.supportsPkce,
      ...(cfg.id === 'oidc' && cfg.configured ? { issuer: cfg.issuer } : {}),
    };
  });
}

async function readJsonCapped(response, maxBytes = MAX_UPSTREAM_BYTES) {
  if (!response) throw new Error('Empty upstream response.');
  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error('Upstream SSO response exceeded size limit.');
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    const text = Buffer.concat(chunks).toString('utf8');
    try { return JSON.parse(text); } catch { throw new Error('Upstream SSO response was not valid JSON.'); }
  }
  const text = typeof response.text === 'function' ? await response.text() : JSON.stringify(await response.json());
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw new Error('Upstream SSO response exceeded size limit.');
  }
  try { return JSON.parse(text); } catch { throw new Error('Upstream SSO response was not valid JSON.'); }
}

async function ssrfSafeFetchJson(rawUrl, {
  label = 'SSO endpoint',
  method = 'GET',
  headers = {},
  body,
  fetchImpl = globalThis.fetch,
  lookupImpl = dns.promises.lookup,
} = {}) {
  const urlCheck = validatePublicHttpsUrl(rawUrl, { label, maxLength: 2048 });
  if (!urlCheck.ok) {
    const err = new Error(urlCheck.error);
    err.code = 'SSRF_BLOCKED';
    throw err;
  }
  const dnsCheck = await verifyPublicDnsHost(urlCheck.url, lookupImpl);
  if (!dnsCheck.ok) {
    const err = new Error(dnsCheck.error);
    err.code = 'SSRF_BLOCKED';
    throw err;
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('No fetch implementation available for SSO requests.');
  }
  const res = await safeFetch(fetchImpl)(urlCheck.url, {
    method,
    headers: {
      Accept: 'application/json',
      ...headers,
    },
    body,
    redirect: 'error',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    if (res.body && typeof res.body.cancel === 'function') {
      await res.body.cancel().catch(() => {});
    }
    const err = new Error(`${label} returned HTTP ${res.status}.`);
    err.status = res.status;
    err.code = 'UPSTREAM_HTTP_ERROR';
    throw err;
  }
  return readJsonCapped(res);
}

async function discoverOidcProvider(issuerUrl, {
  fetchImpl = globalThis.fetch,
  lookupImpl = dns.promises.lookup,
  bypassCache = false,
  now = () => new Date(),
} = {}) {
  const cleanIssuer = String(issuerUrl || '').trim().replace(/\/+$/, '');
  const issuerCheck = validatePublicHttpsUrl(cleanIssuer, { label: 'OIDC issuer URL', maxLength: 1024 });
  if (!issuerCheck.ok) {
    const err = new Error(issuerCheck.error);
    err.code = 'SSRF_BLOCKED';
    throw err;
  }

  let cacheMap = discoveryCacheByFetch.get(fetchImpl);
  if (!cacheMap) {
    cacheMap = new Map();
    discoveryCacheByFetch.set(fetchImpl, cacheMap);
  }
  const nowMs = now().getTime();
  if (!bypassCache && cacheMap.has(cleanIssuer)) {
    const entry = cacheMap.get(cleanIssuer);
    if (entry.expiresAt > nowMs) return entry.doc;
    cacheMap.delete(cleanIssuer);
  }

  const discoveryUrl = `${cleanIssuer}/.well-known/openid-configuration`;
  const raw = await ssrfSafeFetchJson(discoveryUrl, {
    label: 'OIDC discovery endpoint',
    fetchImpl,
    lookupImpl,
  });

  if (!raw || typeof raw !== 'object') {
    throw new Error('OIDC discovery metadata is invalid.');
  }
  const discoveredIssuer = String(raw.issuer || '').trim().replace(/\/+$/, '');
  if (discoveredIssuer !== cleanIssuer) {
    const err = new Error('OIDC discovery issuer mismatch.');
    err.code = 'OIDC_ISSUER_MISMATCH';
    throw err;
  }

  // Validate every endpoint URL discovered from the provider against SSRF rules.
  const endpoints = {
    authorizationEndpoint: raw.authorization_endpoint,
    tokenEndpoint: raw.token_endpoint,
    userinfoEndpoint: raw.userinfo_endpoint || null,
    jwksUri: raw.jwks_uri || null,
  };
  for (const [key, value] of Object.entries(endpoints)) {
    if (!value) {
      if (key === 'authorizationEndpoint' || key === 'tokenEndpoint') {
        throw new Error(`OIDC discovery metadata missing required ${key}.`);
      }
      continue;
    }
    const check = validatePublicHttpsUrl(value, { label: `OIDC ${key}`, maxLength: 2048 });
    if (!check.ok) {
      const err = new Error(check.error);
      err.code = 'SSRF_BLOCKED';
      throw err;
    }
    const dnsOk = await verifyPublicDnsHost(check.url, lookupImpl);
    if (!dnsOk.ok) {
      const err = new Error(dnsOk.error);
      err.code = 'SSRF_BLOCKED';
      throw err;
    }
  }

  const doc = Object.freeze({
    issuer: cleanIssuer,
    authorizationEndpoint: endpoints.authorizationEndpoint,
    tokenEndpoint: endpoints.tokenEndpoint,
    userinfoEndpoint: endpoints.userinfoEndpoint,
    jwksUri: endpoints.jwksUri,
    codeChallengeMethodsSupported: Array.isArray(raw.code_challenge_methods_supported)
      ? raw.code_challenge_methods_supported
      : ['S256'],
  });
  cacheMap.set(cleanIssuer, { doc, expiresAt: nowMs + DISCOVERY_CACHE_TTL_MS });
  return doc;
}

function parseJwtSegment(segment) {
  if (typeof segment !== 'string' || !segment) return null;
  const buf = Buffer.from(segment, 'base64url');
  if (buf.toString('base64url') !== segment) return null;
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    return null;
  }
}

function verifyJwsSignatureWithJwk(alg, signingInput, sigBuf, jwk) {
  if (!jwk || typeof jwk !== 'object') return false;
  let pubKey;
  try {
    pubKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  } catch {
    return false;
  }
  if (alg === 'EdDSA') {
    return crypto.verify(null, Buffer.from(signingInput, 'utf8'), pubKey, sigBuf);
  }
  const map = {
    RS256: { digest: 'sha256', opts: {} },
    RS384: { digest: 'sha384', opts: {} },
    RS512: { digest: 'sha512', opts: {} },
    PS256: { digest: 'sha256', opts: { padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 } },
    ES256: { digest: 'sha256', opts: { dsaEncoding: 'ieee-p1363' } },
    ES384: { digest: 'sha384', opts: { dsaEncoding: 'ieee-p1363' } },
    ES512: { digest: 'sha512', opts: { dsaEncoding: 'ieee-p1363' } },
  };
  const spec = map[alg];
  if (!spec) return false;
  try {
    return crypto.verify(
      spec.digest,
      Buffer.from(signingInput, 'utf8'),
      { key: pubKey, ...spec.opts },
      sigBuf
    );
  } catch {
    return false;
  }
}

async function verifyOidcIdToken(idToken, {
  expectedIssuer,
  expectedAudience,
  expectedNonceHash,
  clientSecret = '',
  jwks = null,
  jwksUri = null,
  fetchImpl = globalThis.fetch,
  lookupImpl = dns.promises.lookup,
  nowSec = Math.floor(Date.now() / 1000),
} = {}) {
  if (typeof idToken !== 'string' || !idToken.trim()) {
    return { valid: false, reason: 'missing_id_token' };
  }
  const parts = idToken.trim().split('.');
  if (parts.length !== 3) return { valid: false, reason: 'malformed_id_token' };
  const header = parseJwtSegment(parts[0]);
  const payload = parseJwtSegment(parts[1]);
  const sigBuf = Buffer.from(parts[2], 'base64url');
  if (!header || !payload || !parts[2] || sigBuf.toString('base64url') !== parts[2]) {
    return { valid: false, reason: 'malformed_id_token' };
  }
  const alg = String(header.alg || '');
  if (!alg || alg.toLowerCase() === 'none') {
    return { valid: false, reason: 'disallowed_alg' };
  }
  if (header.crit !== undefined) {
    return { valid: false, reason: 'unsupported_crit_header' };
  }

  // A provider that publishes its keys signs with them. A token signed with the shared secret is then not from it.
  const publishesKeys = Boolean(jwksUri || (Array.isArray(jwks) ? jwks.length : jwks && Array.isArray(jwks.keys) && jwks.keys.length));
  if (alg === 'HS256' && publishesKeys) {
    return { valid: false, reason: 'disallowed_alg' };
  }

  const signingInput = `${parts[0]}.${parts[1]}`;
  let sigValid = false;

  if (alg === 'HS256') {
    if (!clientSecret) return { valid: false, reason: 'missing_hs256_secret' };
    const expected = crypto.createHmac('sha256', clientSecret).update(signingInput, 'utf8').digest();
    sigValid = expected.length === sigBuf.length && crypto.timingSafeEqual(expected, sigBuf);
  } else {
    let keySet = jwks;
    if (!keySet && jwksUri) {
      const fetched = await ssrfSafeFetchJson(jwksUri, {
        label: 'OIDC JWKS endpoint',
        fetchImpl,
        lookupImpl,
      });
      keySet = fetched && Array.isArray(fetched.keys) ? fetched.keys : [];
    }
    const keys = Array.isArray(keySet) ? keySet : (keySet && Array.isArray(keySet.keys) ? keySet.keys : []);
    if (!keys.length) return { valid: false, reason: 'missing_jwks_keys' };
    const candidates = header.kid
      ? keys.filter((k) => k && k.kid === header.kid)
      : keys.filter((k) => k && (!k.use || k.use === 'sig'));
    for (const jwk of candidates) {
      if (verifyJwsSignatureWithJwk(alg, signingInput, sigBuf, jwk)) {
        sigValid = true;
        break;
      }
    }
  }

  if (!sigValid) {
    return { valid: false, reason: 'invalid_signature' };
  }

  const cleanIss = String(payload.iss || '').trim().replace(/\/+$/, '');
  const wantIss = String(expectedIssuer || '').trim().replace(/\/+$/, '');
  if (!wantIss || cleanIss !== wantIss) {
    return { valid: false, reason: 'issuer_mismatch' };
  }

  const aud = payload.aud;
  const audList = Array.isArray(aud) ? aud.map(String) : (aud ? [String(aud)] : []);
  if (!expectedAudience || !audList.includes(String(expectedAudience))) {
    return { valid: false, reason: 'audience_mismatch' };
  }
  if (audList.length > 1 && String(payload.azp || '') !== String(expectedAudience)) {
    return { valid: false, reason: 'azp_mismatch' };
  }

  if (!Number.isFinite(payload.exp) || payload.exp <= nowSec - 60) {
    return { valid: false, reason: 'token_expired' };
  }
  if (payload.nbf !== undefined && (!Number.isFinite(payload.nbf) || payload.nbf > nowSec + 60)) {
    return { valid: false, reason: 'token_not_yet_valid' };
  }
  if (payload.iat !== undefined && (!Number.isFinite(payload.iat) || payload.iat > nowSec + 300)) {
    return { valid: false, reason: 'invalid_iat' };
  }

  if (expectedNonceHash) {
    const tokenNonce = typeof payload.nonce === 'string' ? payload.nonce : '';
    if (!tokenNonce) {
      return { valid: false, reason: 'missing_nonce' };
    }
    const tokenNonceHash = sha256Hex(tokenNonce);
    // Support both raw nonce (standard OIDC) and pre-hashed hex nonce (Apple native clients)
    const directMatch = timingSafeEqualHex(tokenNonceHash, expectedNonceHash);
    const hexMatch = /^[0-9a-f]{64}$/i.test(tokenNonce) && timingSafeEqualHex(tokenNonce.toLowerCase(), expectedNonceHash);
    if (!directMatch && !hexMatch) {
      return { valid: false, reason: 'nonce_mismatch' };
    }
  }

  return { valid: true, claims: payload };
}

function cleanupExpiredOidcStates(db, now = new Date()) {
  try {
    db.prepare('DELETE FROM oidc_states WHERE expires_at <= ?').run(now.toISOString());
  } catch { /* ignore */ }
}

async function resolveProviderEndpoints(cfg, { fetchImpl, lookupImpl, now }) {
  if (cfg.id === 'oidc') {
    const discovered = await discoverOidcProvider(cfg.issuer, { fetchImpl, lookupImpl, now });
    return {
      issuer: discovered.issuer,
      authorizationEndpoint: discovered.authorizationEndpoint,
      tokenEndpoint: discovered.tokenEndpoint,
      userinfoEndpoint: discovered.userinfoEndpoint,
      jwksUri: discovered.jwksUri,
    };
  }
  return {
    issuer: cfg.issuer,
    authorizationEndpoint: cfg.authorizationEndpoint,
    tokenEndpoint: cfg.tokenEndpoint,
    userinfoEndpoint: cfg.userinfoEndpoint,
    emailsEndpoint: cfg.emailsEndpoint || null,
    jwksUri: cfg.jwksUri || null,
  };
}

async function startSsoLogin(db, {
  provider,
  redirectUri,
  returnTo = '/',
  workspaceId = null,
  encryptionKey,
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl = dns.promises.lookup,
  now = () => new Date(),
} = {}) {
  const cfg = getSsoProviderConfig(provider, env);
  if (!cfg) {
    const err = new Error(`Unsupported SSO provider "${provider}".`);
    err.status = 400;
    err.code = 'UNSUPPORTED_SSO_PROVIDER';
    throw err;
  }
  if (!cfg.configured) {
    const err = new Error(`SSO provider "${cfg.id}" is not configured on this server.`);
    err.status = 403;
    err.code = 'SSO_PROVIDER_NOT_CONFIGURED';
    throw err;
  }

  const effectiveRedirect = String(redirectUri || cfg.defaultRedirectUri || '').trim();
  if (!isValidCallbackRedirectUri(effectiveRedirect)) {
    const err = new Error('A valid HTTPS (or localhost) redirect_uri is required for SSO login.');
    err.status = 400;
    err.code = 'INVALID_REDIRECT_URI';
    throw err;
  }

  const endpoints = await resolveProviderEndpoints(cfg, { fetchImpl, lookupImpl, now });
  const pkce = generatePkcePair();
  const state = crypto.randomBytes(32).toString('base64url');
  const nonce = crypto.randomBytes(24).toString('base64url');
  const safeReturnTo = sanitizeReturnTo(returnTo);

  const nowDate = now();
  const expiresAt = new Date(nowDate.getTime() + STATE_TTL_MS).toISOString();
  cleanupExpiredOidcStates(db, nowDate);

  const codeVerifierEnc = encryptToken(pkce.codeVerifier, encryptionKey);
  db.prepare(
    `INSERT INTO oidc_states (
       state_hash, provider, nonce_hash, code_verifier_enc,
       redirect_uri, return_to, workspace_id, expires_at, consumed_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
  ).run(
    sha256Hex(state),
    cfg.id,
    sha256Hex(nonce),
    codeVerifierEnc,
    effectiveRedirect,
    safeReturnTo,
    workspaceId || null,
    expiresAt,
    nowDate.toISOString()
  );

  const authUrl = new URL(endpoints.authorizationEndpoint);
  authUrl.searchParams.set('client_id', cfg.clientId);
  authUrl.searchParams.set('redirect_uri', effectiveRedirect);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', cfg.scopes);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', pkce.codeChallenge);
  authUrl.searchParams.set('code_challenge_method', pkce.codeChallengeMethod);
  if (cfg.requiresNonce) {
    authUrl.searchParams.set('nonce', nonce);
  }
  if (cfg.id === 'apple') {
    authUrl.searchParams.set('response_mode', 'form_post');
  }

  return {
    ok: true,
    provider: cfg.id,
    label: cfg.label,
    authorization_url: authUrl.toString(),
    state,
    nonce,
    code_challenge: pkce.codeChallenge,
    code_challenge_method: pkce.codeChallengeMethod,
    expires_at: expiresAt,
  };
}

async function fetchGitHubProfile(accessToken, endpoints, { fetchImpl, lookupImpl }) {
  const userProfile = await ssrfSafeFetchJson(endpoints.userinfoEndpoint, {
    label: 'GitHub userinfo endpoint',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'User-Agent': 'OmniSocial-SSO',
    },
    fetchImpl,
    lookupImpl,
  });

  let email = normalizeEmail(userProfile && userProfile.email);
  let emailVerified = false;

  if (endpoints.emailsEndpoint) {
    const emails = await ssrfSafeFetchJson(endpoints.emailsEndpoint, {
      label: 'GitHub emails endpoint',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': 'OmniSocial-SSO',
      },
      fetchImpl,
      lookupImpl,
    });
    if (Array.isArray(emails)) {
      const primaryVerified = emails.find((e) => e && e.primary && e.verified && normalizeEmail(e.email));
      const anyVerified = emails.find((e) => e && e.verified && normalizeEmail(e.email));
      const picked = primaryVerified || anyVerified;
      if (picked) {
        email = normalizeEmail(picked.email);
        emailVerified = true;
      }
    }
  } else if (email) {
    emailVerified = true;
  }

  return {
    sub: String((userProfile && userProfile.id) || ''),
    email,
    emailVerified,
    name: String((userProfile && (userProfile.name || userProfile.login)) || '').trim().slice(0, 120),
  };
}

async function completeSsoCallback(db, {
  provider,
  code,
  state,
  redirectUri,
  encryptionKey,
  jwtSecret,
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl = dns.promises.lookup,
  registrationOpen = true,
  now = () => new Date(),
} = {}) {
  const cfg = getSsoProviderConfig(provider, env);
  if (!cfg) {
    const err = new Error(`Unsupported SSO provider "${provider}".`);
    err.status = 400;
    err.code = 'UNSUPPORTED_SSO_PROVIDER';
    throw err;
  }
  if (!cfg.configured) {
    const err = new Error(`SSO provider "${cfg.id}" is not configured on this server.`);
    err.status = 403;
    err.code = 'SSO_PROVIDER_NOT_CONFIGURED';
    throw err;
  }
  if (typeof code !== 'string' || !code.trim() || code.length > 2048) {
    const err = new Error('Authorization code is required.');
    err.status = 400;
    err.code = 'MISSING_CODE';
    throw err;
  }
  if (typeof state !== 'string' || !state.trim() || state.length > 512) {
    const err = new Error('SSO state parameter is required.');
    err.status = 400;
    err.code = 'INVALID_STATE';
    throw err;
  }

  const nowDate = now();
  const nowIso = nowDate.toISOString();
  const stateHash = sha256Hex(state.trim());

  const stateRow = db.prepare('SELECT * FROM oidc_states WHERE state_hash = ?').get(stateHash);
  if (!stateRow || stateRow.provider !== cfg.id) {
    const err = new Error('Invalid or unknown SSO state (possible CSRF attempt).');
    err.status = 400;
    err.code = 'INVALID_STATE';
    throw err;
  }
  if (stateRow.consumed_at) {
    const err = new Error('SSO state has already been consumed (replay blocked).');
    err.status = 400;
    err.code = 'STATE_REPLAYED';
    throw err;
  }
  if (Date.parse(stateRow.expires_at) <= nowDate.getTime()) {
    const err = new Error('SSO login state has expired. Please start again.');
    err.status = 400;
    err.code = 'STATE_EXPIRED';
    throw err;
  }
  if (redirectUri && String(redirectUri).trim() !== stateRow.redirect_uri) {
    const err = new Error('SSO redirect_uri does not match the authorization request.');
    err.status = 400;
    err.code = 'REDIRECT_URI_MISMATCH';
    throw err;
  }

  // Atomic single-use state consumption to prevent race-condition replay.
  const consume = db.prepare(
    `UPDATE oidc_states
     SET consumed_at = ?
     WHERE state_hash = ? AND provider = ? AND consumed_at IS NULL AND expires_at > ?`
  ).run(nowIso, stateHash, cfg.id, nowIso);
  if (consume.changes !== 1) {
    const err = new Error('SSO state could not be consumed (replayed or expired).');
    err.status = 400;
    err.code = 'STATE_REPLAYED';
    throw err;
  }

  const codeVerifier = decryptToken(stateRow.code_verifier_enc, encryptionKey);
  if (!codeVerifier) {
    const err = new Error('Failed to decrypt PKCE verifier.');
    err.status = 500;
    err.code = 'PKCE_DECRYPT_FAILED';
    throw err;
  }

  const endpoints = await resolveProviderEndpoints(cfg, { fetchImpl, lookupImpl, now });

  const form = new URLSearchParams();
  form.set('grant_type', 'authorization_code');
  form.set('code', code.trim());
  form.set('redirect_uri', stateRow.redirect_uri);
  form.set('client_id', cfg.clientId);
  if (cfg.clientSecret) form.set('client_secret', cfg.clientSecret);
  form.set('code_verifier', codeVerifier);

  const tokenResp = await ssrfSafeFetchJson(endpoints.tokenEndpoint, {
    label: `${cfg.label} token endpoint`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: form.toString(),
    fetchImpl,
    lookupImpl,
  });

  if (tokenResp.error) {
    const err = new Error(`SSO token exchange failed: ${String(tokenResp.error)}`);
    err.status = 401;
    err.code = 'TOKEN_EXCHANGE_FAILED';
    throw err;
  }

  let identity;
  if (cfg.protocol === 'oidc') {
    if (!tokenResp.id_token) {
      const err = new Error('OIDC provider did not return an id_token.');
      err.status = 401;
      err.code = 'MISSING_ID_TOKEN';
      throw err;
    }
    const verified = await verifyOidcIdToken(tokenResp.id_token, {
      expectedIssuer: endpoints.issuer,
      expectedAudience: cfg.clientId,
      expectedNonceHash: stateRow.nonce_hash,
      clientSecret: cfg.clientSecret,
      jwksUri: endpoints.jwksUri,
      fetchImpl,
      lookupImpl,
      nowSec: Math.floor(nowDate.getTime() / 1000),
    });
    if (!verified.valid) {
      const err = new Error(`OIDC ID token verification failed: ${verified.reason}`);
      err.status = 401;
      err.code = `OIDC_${String(verified.reason || 'INVALID').toUpperCase()}`;
      throw err;
    }
    const claims = verified.claims;
    let email = normalizeEmail(claims.email);
    let emailVerified = claims.email_verified === true || claims.email_verified === 'true';
    let name = String(claims.name || [claims.given_name, claims.family_name].filter(Boolean).join(' ') || '').trim();

    if ((!email || !name) && endpoints.userinfoEndpoint && tokenResp.access_token) {
      const info = await ssrfSafeFetchJson(endpoints.userinfoEndpoint, {
        label: `${cfg.label} userinfo endpoint`,
        headers: { Authorization: `Bearer ${tokenResp.access_token}` },
        fetchImpl,
        lookupImpl,
      });
      if (!email && info && info.email) email = normalizeEmail(info.email);
      if (!emailVerified && info && (info.email_verified === true || info.email_verified === 'true')) {
        emailVerified = true;
      }
      if (!name && info && info.name) name = String(info.name).trim();
    }

    identity = {
      sub: String(claims.sub || ''),
      email,
      emailVerified,
      name: name.slice(0, 120),
    };
  } else {
    if (!tokenResp.access_token) {
      const err = new Error(`${cfg.label} did not return an access_token.`);
      err.status = 401;
      err.code = 'MISSING_ACCESS_TOKEN';
      throw err;
    }
    identity = await fetchGitHubProfile(tokenResp.access_token, endpoints, { fetchImpl, lookupImpl });
  }

  if (!identity.email) {
    const err = new Error('SSO provider did not supply a valid email address.');
    err.status = 400;
    err.code = 'MISSING_EMAIL';
    throw err;
  }
  if (!identity.emailVerified) {
    const err = new Error('SSO account email must be verified before signing in.');
    err.status = 403;
    err.code = 'EMAIL_NOT_VERIFIED';
    throw err;
  }

  let user = db.prepare('SELECT id, email, name, token_version, email_verified_at FROM users WHERE lower(email) = ?')
    .get(identity.email);
  let created = false;

  if (!user) {
    const autoProvisionAllowed = env.OMNI_SSO_AUTO_PROVISION === '1'
      || (env.OMNI_SSO_AUTO_PROVISION !== '0' && registrationOpen !== false);
    if (!autoProvisionAllowed) {
      const err = new Error('Account provisioning via SSO is disabled; contact your workspace admin.');
      err.status = 403;
      err.code = 'SSO_PROVISIONING_DISABLED';
      throw err;
    }
    const unguessable = crypto.randomBytes(32).toString('hex');
    const pwHash = await hashPasswordAsync(unguessable);
    const displayName = identity.name || identity.email.split('@')[0];
    const info = db.prepare(
      `INSERT INTO users (email, password_hash, name, email_verified_at)
       VALUES (?, ?, ?, datetime('now'))`
    ).run(identity.email, pwHash, displayName);
    const newId = Number(info.lastInsertRowid);
    ensureWorkspace(db, newId);
    user = db.prepare('SELECT id, email, name, token_version, email_verified_at FROM users WHERE id = ?').get(newId);
    created = true;
  } else if (!user.email_verified_at) {
    // Nobody proved this address before, so whoever made the account may not be this person.
    // The old password, sessions and keys end here.
    const pwHash = await hashPasswordAsync(crypto.randomBytes(32).toString('hex'));
    db.exec('BEGIN IMMEDIATE');
    try {
      const claimed = db.prepare(`UPDATE users SET email_verified_at = datetime('now'), password_hash = ?, token_version = token_version + 1,
        reset_token_hash = NULL, reset_expires_at = NULL, verify_token_hash = NULL, verify_expires_at = NULL
        WHERE id = ? AND email_verified_at IS NULL`).run(pwHash, user.id);
      if (claimed.changes) {
        const at = new Date().toISOString();
        db.prepare('UPDATE api_keys SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(at, user.id);
        db.prepare('UPDATE oauth_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(at, user.id);
      }
      db.exec('COMMIT');
    } catch (err) { rollbackIfActive(db); throw err; }
    user = db.prepare('SELECT id, email, name, token_version, email_verified_at FROM users WHERE id = ?').get(user.id);
  }

  const token = signToken({ sub: user.id, tv: user.token_version || 0, sso: cfg.id }, jwtSecret);
  return {
    ok: true,
    provider: cfg.id,
    created,
    token,
    return_to: stateRow.return_to || '/',
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  };
}

module.exports = {
  SUPPORTED_SSO_PROVIDERS,
  STATE_TTL_MS,
  getSsoProviderConfig,
  listConfiguredSsoProviders,
  generatePkcePair,
  verifyPkceS256,
  discoverOidcProvider,
  verifyOidcIdToken,
  startSsoLogin,
  completeSsoCallback,
  cleanupExpiredOidcStates,
};
