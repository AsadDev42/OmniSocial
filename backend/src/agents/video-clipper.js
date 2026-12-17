'use strict';

// Phase 5 AI Creation Suite — AI Image Gen (PZ-075), AI Video Gen (PZ-076),
// Image Text Slideshow (PZ-077), YouTube-to-Shorts Clipper (PZ-078),
// and 3rd-Party BYOK Creative Connectors (HeyGen, Reel.Farm, HubSpot — PZ-081).
// Pure Node built-ins only (injectable fetchImpl, lookupImpl, execFileImpl, mediaStorage, jobStore).

const crypto = require('node:crypto');
const dns = require('node:dns');
const path = require('node:path');
const fs = require('node:fs');
const { execFile } = require('node:child_process');
const {
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../direct-publishers');
const { encryptToken, decryptToken, loadKey } = require('../crypto-box');
const { normalizePlatformName } = require('../channels/registry');
const { redactSecrets, assertSafeProviderEndpoint } = require('./llm-providers');

const DEFAULT_TIMEOUT_MS = 30000;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MiB cap for downloaded AI images
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_CLIP_DURATION_VIDEO_SEC = 180 * 60; // 180 minutes max source video

const ALLOWED_IMAGE_SIZES = new Set(['1024x1024', '1024x1536', '1536x1024', '512x512', '1024x1792', '1792x1024']);
const ALLOWED_ASPECT_RATIOS = new Set(['9:16', '16:9', '1:1']);
const ALLOWED_FIT_MODES = new Set(['blur', 'crop']);

const IMAGE_COSTS_USD = Object.freeze({
  'gpt-image-1': 0.04,
  'dall-e-3': 0.04,
  'dall-e-2': 0.02,
  'flux': 0.025,
  'fal-ai/flux/schnell': 0.015,
  'fal-ai/flux/dev': 0.025,
  'fal-ai/ideogram/v2': 0.04,
});

const CONNECTOR_SPECS = Object.freeze({
  heygen: {
    id: 'heygen',
    label: 'HeyGen (AI Avatar Video)',
    envVar: 'HEYGEN_API_KEY',
    baseUrl: 'https://api.heygen.com',
    capabilities: ['status', 'configure', 'list_avatars', 'generate_video', 'get_video_status'],
  },
  reelfarm: {
    id: 'reelfarm',
    label: 'Reel.Farm (UGC & Greenscreen Reels)',
    envVar: 'REELFARM_API_KEY',
    baseUrl: 'https://api.reel.farm',
    capabilities: ['status', 'configure', 'list_templates', 'create_reel', 'get_reel_status'],
  },
  hubspot: {
    id: 'hubspot',
    label: 'HubSpot (CRM Campaign Sync)',
    envVar: 'HUBSPOT_API_KEY',
    baseUrl: 'https://api.hubapi.com',
    capabilities: ['status', 'configure', 'list_campaigns', 'sync_campaign', 'list_contacts'],
  },
});

const AI_STUDIO_CONNECTOR_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS ai_connector_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id INTEGER NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('heygen','reelfarm','hubspot')),
  api_key_enc TEXT NOT NULL,
  updated_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (workspace_id, provider)
);
CREATE INDEX IF NOT EXISTS idx_ai_connector_keys_ws ON ai_connector_keys(workspace_id, provider);
`;

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

function isVoiceModuleEnabled(env = process.env) {
  return String(env.OMNI_VOICE_ENABLED || '0').trim() === '1';
}

function makeError(message, { code = 'AI_MEDIA_ERROR', statusCode = 400, provider = null } = {}) {
  const err = new Error(message);
  err.code = code;
  err.statusCode = statusCode;
  if (provider) err.provider = provider;
  return err;
}

function ensureConnectorTable(db) {
  if (!db || typeof db.exec !== 'function') return;
  try {
    db.exec(AI_STUDIO_CONNECTOR_MIGRATION_SQL);
  } catch { /* non-fatal if read-only */ }
}

function resolveEncryptionKey(explicitKey, env = process.env) {
  if (Buffer.isBuffer(explicitKey) && explicitKey.length === 32) return explicitKey;
  if (typeof explicitKey === 'string' && explicitKey.trim()) {
    return loadKey(explicitKey.trim());
  }
  return loadKey(env.TOKEN_ENCRYPTION_KEY || '', env.JWT_SECRET || 'omnisocial-dev-ai-connector-key');
}

async function safeFetchJson(url, init, { fetchImpl, lookupImpl, timeoutMs = DEFAULT_TIMEOUT_MS, secrets = [] }) {
  if (typeof fetchImpl !== 'function') {
    throw makeError('No fetch implementation available.', { code: 'FETCH_UNAVAILABLE', statusCode: 503 });
  }
  await assertSafeProviderEndpoint(url, { allowLoopback: false, lookupImpl });
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const resp = await fetchImpl(url, {
      ...init,
      redirect: 'error',
      signal: controller ? controller.signal : undefined,
    });
    const text = typeof resp.text === 'function' ? await resp.text() : '';
    if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) {
      throw makeError('Upstream API response exceeded safety size limit.', { code: 'RESPONSE_TOO_LARGE', statusCode: 502 });
    }
    if (!resp.ok) {
      throw makeError(
        redactSecrets(`Upstream HTTP ${resp.status}: ${text.slice(0, 300)}`, secrets),
        { code: 'UPSTREAM_HTTP_ERROR', statusCode: resp.status >= 500 ? 502 : resp.status }
      );
    }
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return { raw: text };
    }
  } catch (err) {
    if (err && err.code && err.statusCode) {
      err.message = redactSecrets(err.message, secrets);
      throw err;
    }
    const msg = err && err.name === 'AbortError'
      ? `Upstream request timed out after ${timeoutMs}ms`
      : redactSecrets(err && err.message ? err.message : String(err), secrets);
    throw makeError(msg, { code: 'UPSTREAM_REQUEST_FAILED', statusCode: 502 });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function safeFetchBinary(url, { fetchImpl, lookupImpl, timeoutMs = DEFAULT_TIMEOUT_MS, maxBytes = MAX_IMAGE_BYTES, secrets = [] }) {
  if (typeof fetchImpl !== 'function') {
    throw makeError('No fetch implementation available.', { code: 'FETCH_UNAVAILABLE', statusCode: 503 });
  }
  const urlCheck = validatePublicHttpsUrl(url, { label: 'Media Download URL' });
  if (!urlCheck.ok) {
    throw makeError(`SSRF blocked: ${urlCheck.error}`, { code: 'SSRF_BLOCKED', statusCode: 400 });
  }
  const dnsCheck = await verifyPublicDnsHost(url, lookupImpl);
  if (!dnsCheck.ok) {
    throw makeError(`SSRF blocked: ${dnsCheck.error}`, { code: 'SSRF_BLOCKED', statusCode: 400 });
  }
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const resp = await fetchImpl(url, {
      method: 'GET',
      redirect: 'error',
      signal: controller ? controller.signal : undefined,
    });
    if (!resp.ok) {
      throw makeError(redactSecrets(`Failed to download generated media (HTTP ${resp.status}).`, secrets), {
        code: 'MEDIA_DOWNLOAD_FAILED',
        statusCode: 502,
      });
    }
    const arrBuf = typeof resp.arrayBuffer === 'function'
      ? await resp.arrayBuffer()
      : Buffer.from(await resp.text(), 'binary');
    const buf = Buffer.from(arrBuf);
    if (buf.length > maxBytes) {
      throw makeError(`Downloaded media exceeds ${maxBytes} byte cap.`, { code: 'FILE_TOO_LARGE', statusCode: 413 });
    }
    const contentType = (resp.headers && typeof resp.headers.get === 'function' && resp.headers.get('content-type'))
      || 'image/png';
    return { buffer: buf, mimeType: String(contentType).split(';')[0].trim() || 'image/png' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function insertMediaAssetRowIfTableExists(db, asset) {
  if (!db || typeof db.prepare !== 'function') return;
  try {
    const hasTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='media_assets'").get();
    if (!hasTable) return;
    const cols = new Set(db.prepare('PRAGMA table_info(media_assets)').all().map((c) => c.name));
    const insertMap = {};
    const candidates = {
      id: asset.id,
      workspace_id: asset.workspace_id,
      user_id: asset.user_id,
      filename: asset.filename,
      mime_type: asset.mime_type,
      media_kind: asset.media_kind,
      size_bytes: asset.size_bytes,
      sha256: asset.sha256,
      width: asset.width,
      height: asset.height,
      duration_ms: asset.duration_ms,
      alt_text: asset.alt_text,
      source: asset.source,
      storage_driver: asset.storage_driver,
      object_key: asset.object_key,
      status: asset.status,
      created_at: asset.created_at,
      updated_at: asset.created_at,
    };
    for (const [k, v] of Object.entries(candidates)) {
      if (cols.has(k) && v !== undefined) insertMap[k] = v;
    }
    const keys = Object.keys(insertMap);
    if (keys.length) {
      db.prepare(
        `INSERT INTO media_assets (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`
      ).run(...keys.map((k) => insertMap[k]));
    }
  } catch { /* non-fatal when media_assets schema differs or absent */ }
}

// Save generated binary into injected Phase 3 MediaStorage (duck-typed across saveAsset / put / putObject / storeBuffer)
// or gracefully persist metadata in media_assets table if present.
async function persistToMediaStorage({
  buffer,
  filename,
  mimeType = 'image/png',
  mediaKind = 'image',
  width = null,
  height = null,
  durationMs = null,
  altText = '',
  source = 'ai',
  workspaceId = null,
  userId = null,
  mediaStorage = null,
  db = null,
  localFallbackDir = null,
}) {
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const sizeBytes = buffer.length;
  const cleanName = String(filename || `ai-${Date.now()}.png`).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);

  // 1. Prefer injected Phase 3 MediaStorage driver/service
  if (mediaStorage) {
    if (typeof mediaStorage.saveAsset === 'function') {
      const saved = await mediaStorage.saveAsset({
        buffer,
        filename: cleanName,
        mimeType,
        mime_type: mimeType,
        mediaKind,
        media_kind: mediaKind,
        width,
        height,
        durationMs,
        altText,
        alt_text: altText,
        source,
        workspaceId,
        workspace_id: workspaceId,
        userId,
        user_id: userId,
      });
      return saved && saved.item ? saved.item : saved;
    }
    if (typeof mediaStorage.put === 'function') {
      const id = makeId('med');
      const nowIso = new Date().toISOString();
      const objectKey = `ws-${workspaceId || 'personal'}/${id}-${cleanName}`;
      const putRes = await mediaStorage.put(objectKey, buffer, { contentType: mimeType, mimeType });
      let signedUrl = `/api/media/${id}/blob`;
      let signedExpiresAt = null;
      if (typeof mediaStorage.signUrl === 'function') {
        try {
          const signed = await mediaStorage.signUrl(putRes?.objectKey || objectKey, { assetId: id });
          if (typeof signed === 'string') signedUrl = signed;
          else if (signed && signed.url) {
            signedUrl = signed.url;
            signedExpiresAt = signed.expiresAt || null;
          }
        } catch { /* keep default blob route */ }
      }
      const asset = {
        id,
        workspace_id: workspaceId,
        user_id: userId,
        filename: cleanName,
        mime_type: mimeType,
        media_kind: mediaKind,
        size_bytes: putRes?.sizeBytes ?? sizeBytes,
        sha256: putRes?.sha256 || sha256,
        width,
        height,
        duration_ms: durationMs,
        alt_text: String(altText || '').slice(0, 1000),
        source,
        storage_driver: mediaStorage.driver || 'local_disk',
        status: 'ready',
        object_key: putRes?.objectKey || objectKey,
        url: signedUrl,
        ...(signedExpiresAt ? { signed_url_expires_at: signedExpiresAt } : {}),
        created_at: nowIso,
      };
      insertMediaAssetRowIfTableExists(db, asset);
      return asset;
    }
    if (typeof mediaStorage.putObject === 'function') {
      const id = makeId('med');
      const key = `${workspaceId || 'personal'}/${id}-${cleanName}`;
      const putRes = await mediaStorage.putObject({ key, buffer, contentType: mimeType, mimeType });
      const url = (putRes && putRes.url)
        || (typeof mediaStorage.getSignedUrl === 'function' ? await mediaStorage.getSignedUrl(key) : `/api/media/${id}/blob`);
      return {
        id,
        workspace_id: workspaceId,
        user_id: userId,
        filename: cleanName,
        mime_type: mimeType,
        media_kind: mediaKind,
        size_bytes: sizeBytes,
        sha256,
        width,
        height,
        duration_ms: durationMs,
        alt_text: String(altText || '').slice(0, 1000),
        source,
        storage_driver: mediaStorage.driver || 'local_disk',
        status: 'ready',
        object_key: key,
        url,
        created_at: new Date().toISOString(),
      };
    }
    if (typeof mediaStorage.storeBuffer === 'function') {
      return mediaStorage.storeBuffer(buffer, {
        filename: cleanName,
        mimeType,
        mediaKind,
        width,
        height,
        altText,
        source,
        workspaceId,
        userId,
      });
    }
  }

  // 2. Local fallback descriptor (+ optional disk write if localFallbackDir provided + optional media_assets row)
  const id = makeId('med');
  const nowIso = new Date().toISOString();
  let objectKey = `ai/${id}-${cleanName}`;
  if (localFallbackDir) {
    fs.mkdirSync(localFallbackDir, { recursive: true });
    const fullPath = path.join(localFallbackDir, `${id}-${cleanName}`);
    fs.writeFileSync(fullPath, buffer);
    objectKey = fullPath;
  }

  const asset = {
    id,
    workspace_id: workspaceId,
    user_id: userId,
    filename: cleanName,
    mime_type: mimeType,
    media_kind: mediaKind,
    size_bytes: sizeBytes,
    sha256,
    width,
    height,
    duration_ms: durationMs,
    alt_text: String(altText || '').slice(0, 1000),
    source,
    storage_driver: 'local_disk',
    status: 'ready',
    object_key: objectKey,
    url: `/api/media/${id}/blob`,
    created_at: nowIso,
  };

  if (db && typeof db.prepare === 'function') {
    try {
      const hasTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='media_assets'").get();
      if (hasTable) {
        const cols = new Set(db.prepare('PRAGMA table_info(media_assets)').all().map((c) => c.name));
        const insertMap = {};
        const candidates = {
          id: asset.id,
          workspace_id: workspaceId,
          user_id: userId,
          filename: asset.filename,
          mime_type: asset.mime_type,
          media_kind: asset.media_kind,
          size_bytes: asset.size_bytes,
          sha256: asset.sha256,
          width: asset.width,
          height: asset.height,
          duration_ms: asset.duration_ms,
          alt_text: asset.alt_text,
          source: asset.source,
          storage_driver: asset.storage_driver,
          object_key: asset.object_key,
          status: asset.status,
          created_at: asset.created_at,
          updated_at: asset.created_at,
        };
        for (const [k, v] of Object.entries(candidates)) {
          if (cols.has(k) && v !== undefined) insertMap[k] = v;
        }
        const keys = Object.keys(insertMap);
        if (keys.length) {
          db.prepare(
            `INSERT INTO media_assets (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`
          ).run(...keys.map((k) => insertMap[k]));
        }
      }
    } catch { /* non-fatal when media_assets schema differs or absent */ }
  }

  return asset;
}

// ---------------------------------------------------------------------------
// PZ-075: AI Image Generation (BYOK OpenAI gpt-image-1/dall-e-3 & Fal.ai flux)
// ---------------------------------------------------------------------------
async function generateAiImage({
  prompt,
  provider = 'openai',
  model,
  size = '1024x1024',
  expandPrompt = false,
  altText = '',
  workspaceId = null,
  userId = null,
  apiKey = '',
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  llmRouter = null,
  mediaStorage = null,
  db = null,
  localFallbackDir = null,
} = {}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt || cleanPrompt.length > 4000) {
    throw makeError('prompt is required (1–4000 characters).', { code: 'INVALID_PROMPT', statusCode: 400 });
  }
  const prov = String(provider || 'openai').toLowerCase();
  if (!['openai', 'fal'].includes(prov)) {
    throw makeError(`Unsupported image provider "${prov}". Supported: openai, fal.`, { code: 'UNSUPPORTED_PROVIDER', statusCode: 400 });
  }
  const cleanSize = ALLOWED_IMAGE_SIZES.has(size) ? size : '1024x1024';
  const [width, height] = cleanSize.split('x').map(Number);

  let finalPrompt = cleanPrompt;
  if (expandPrompt && llmRouter && typeof llmRouter.complete === 'function') {
    const exp = await llmRouter.complete({
      systemPrompt: 'Expand this social media visual prompt with crisp composition, natural lighting, and editorial photography style. Keep under 120 words, no markdown.',
      messages: [{ role: 'user', content: cleanPrompt }],
      maxTokens: 200,
    });
    if (exp && exp.ok && exp.text && !exp.degraded) {
      finalPrompt = exp.text.trim().slice(0, 3500);
    }
  }

  const effectiveLookup = lookupImpl !== undefined ? lookupImpl : (fetchImpl === globalThis.fetch ? dns.promises.lookup : null);

  if (prov === 'openai') {
    const key = apiKey || env.OPENAI_API_KEY || '';
    if (!key) {
      throw makeError('OPENAI_API_KEY is required for OpenAI image generation (opt-in BYOK).', {
        code: 'BYOK_KEY_REQUIRED',
        statusCode: 400,
        provider: 'openai',
      });
    }
    const chosenModel = String(model || 'gpt-image-1').trim();
    const isDalle3 = chosenModel === 'dall-e-3';
    const reqBody = {
      model: chosenModel,
      prompt: finalPrompt,
      n: 1,
      size: cleanSize,
      ...(isDalle3 ? { response_format: 'b64_json' } : {}),
    };
    const data = await safeFetchJson('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(reqBody),
    }, { fetchImpl, lookupImpl: effectiveLookup, secrets: [key] });

    const entry = data.data && data.data[0];
    let imgBuf;
    let mimeType = 'image/png';
    if (entry && entry.b64_json) {
      imgBuf = Buffer.from(entry.b64_json, 'base64');
    } else if (entry && entry.url) {
      const dl = await safeFetchBinary(entry.url, { fetchImpl, lookupImpl: effectiveLookup, secrets: [key] });
      imgBuf = dl.buffer;
      mimeType = dl.mimeType;
    } else {
      throw makeError('OpenAI returned neither image bytes nor image URL.', { code: 'EMPTY_IMAGE_RESPONSE', statusCode: 502, provider: 'openai' });
    }

    const mediaAsset = await persistToMediaStorage({
      buffer: imgBuf,
      filename: `openai-${chosenModel.replace(/[^a-z0-9-]/gi, '')}-${Date.now()}.png`,
      mimeType,
      mediaKind: 'image',
      width,
      height,
      altText: altText || cleanPrompt.slice(0, 240),
      source: 'ai',
      workspaceId,
      userId,
      mediaStorage,
      db,
      localFallbackDir,
    });

    return {
      ok: true,
      provider: 'openai',
      model: chosenModel,
      prompt_used: finalPrompt,
      media_asset: mediaAsset,
      cost_usd: IMAGE_COSTS_USD[chosenModel] ?? 0.04,
    };
  }

  // Fal.ai (flux / ideogram)
  const key = apiKey || env.FAL_API_KEY || env.FAL_KEY || '';
  if (!key) {
    throw makeError('FAL_API_KEY is required for Fal.ai image generation (opt-in BYOK).', {
      code: 'BYOK_KEY_REQUIRED',
      statusCode: 400,
      provider: 'fal',
    });
  }
  const rawModel = String(model || 'flux').trim();
  const falPath = rawModel === 'flux'
    ? 'fal-ai/flux/schnell'
    : (rawModel.includes('/') ? rawModel : `fal-ai/${rawModel}`);
  if (!/^[a-zA-Z0-9/_.-]{2,120}$/.test(falPath) || falPath.includes('..')) {
    throw makeError('Invalid Fal.ai model identifier.', { code: 'INVALID_MODEL', statusCode: 400, provider: 'fal' });
  }
  const falEndpoint = `https://fal.run/${falPath}`;
  const data = await safeFetchJson(falEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Key ${key}`,
    },
    body: JSON.stringify({
      prompt: finalPrompt,
      image_size: { width, height },
      num_images: 1,
    }),
  }, { fetchImpl, lookupImpl: effectiveLookup, secrets: [key] });

  const imageObj = (Array.isArray(data.images) && data.images[0]) || data.image || null;
  let imgBuf;
  let mimeType = (imageObj && imageObj.content_type) || 'image/png';
  if (imageObj && imageObj.b64_json) {
    imgBuf = Buffer.from(imageObj.b64_json, 'base64');
  } else if (imageObj && imageObj.url) {
    const dl = await safeFetchBinary(imageObj.url, { fetchImpl, lookupImpl: effectiveLookup, secrets: [key] });
    imgBuf = dl.buffer;
    mimeType = dl.mimeType || mimeType;
  } else {
    throw makeError('Fal.ai returned no image data.', { code: 'EMPTY_IMAGE_RESPONSE', statusCode: 502, provider: 'fal' });
  }

  const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : (mimeType.includes('webp') ? 'webp' : 'png');
  const mediaAsset = await persistToMediaStorage({
    buffer: imgBuf,
    filename: `fal-flux-${Date.now()}.${ext}`,
    mimeType,
    mediaKind: 'image',
    width: (imageObj && imageObj.width) || width,
    height: (imageObj && imageObj.height) || height,
    altText: altText || cleanPrompt.slice(0, 240),
    source: 'ai',
    workspaceId,
    userId,
    mediaStorage,
    db,
    localFallbackDir,
  });

  return {
    ok: true,
    provider: 'fal',
    model: falPath,
    prompt_used: finalPrompt,
    media_asset: mediaAsset,
    cost_usd: IMAGE_COSTS_USD[falPath] ?? IMAGE_COSTS_USD.flux,
  };
}

// ---------------------------------------------------------------------------
// PZ-076: AI Video Generation (BYOK EvoLink Seedance 2.0 / Veo + JobStore)
// ---------------------------------------------------------------------------
async function generateAiVideo({
  prompt,
  provider = 'seedance',
  aspectRatio = '9:16',
  durationSeconds = 8,
  generateAudio = true,
  referenceImages = [],
  workspaceId = null,
  userId = null,
  traceId = null,
  apiKey = '',
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  jobStore = null,
} = {}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt || cleanPrompt.length > 4000) {
    throw makeError('prompt is required (1–4000 characters).', { code: 'INVALID_PROMPT', statusCode: 400 });
  }
  const prov = String(provider || 'seedance').toLowerCase();
  if (!['seedance', 'evolink', 'veo'].includes(prov)) {
    throw makeError(`Unsupported video provider "${prov}". Supported: seedance, evolink, veo.`, { code: 'UNSUPPORTED_PROVIDER', statusCode: 400 });
  }
  const ratio = ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '9:16';
  const duration = Math.max(4, Math.min(15, Number(durationSeconds) || 8));

  const refs = Array.isArray(referenceImages) ? referenceImages.slice(0, 3) : [];
  for (const refUrl of refs) {
    const check = validatePublicHttpsUrl(refUrl, { label: 'Reference Image URL' });
    if (!check.ok) {
      throw makeError(`Invalid reference image URL: ${check.error}`, { code: 'SSRF_BLOCKED', statusCode: 400 });
    }
  }

  const normalizedProvider = prov === 'evolink' ? 'seedance' : prov;
  const key = apiKey
    || (normalizedProvider === 'veo' ? (env.VEO_API_KEY || env.EVOLINK_API_KEY || '') : (env.EVOLINK_API_KEY || ''));
  if (!key) {
    throw makeError(
      `${normalizedProvider === 'veo' ? 'VEO_API_KEY / EVOLINK_API_KEY' : 'EVOLINK_API_KEY'} is required for AI video generation (opt-in BYOK).`,
      { code: 'BYOK_KEY_REQUIRED', statusCode: 400, provider: normalizedProvider }
    );
  }

  const effectiveLookup = lookupImpl !== undefined ? lookupImpl : (fetchImpl === globalThis.fetch ? dns.promises.lookup : null);
  const modelName = normalizedProvider === 'veo'
    ? 'veo-3-fast'
    : (refs.length > 0 ? 'seedance-2.0-fast-reference-to-video' : 'seedance-2.0-fast-text-to-video');

  const endpoint = normalizedProvider === 'veo'
    ? (env.VEO_API_URL || 'https://api.evolink.ai/v1/videos/generations')
    : (env.EVOLINK_API_URL || 'https://api.evolink.ai/v1/videos/generations');

  const submitData = await safeFetchJson(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: modelName,
      prompt: cleanPrompt,
      aspect_ratio: ratio,
      duration,
      generate_audio: Boolean(generateAudio),
      ...(refs.length ? { reference_images: refs } : {}),
    }),
  }, { fetchImpl, lookupImpl: effectiveLookup, secrets: [key] });

  const externalJobId = String(submitData.id || submitData.task_id || submitData.job_id || makeId('evo'));
  const runTraceId = traceId || makeId('tr');

  let job = null;
  if (jobStore && typeof jobStore.enqueue === 'function') {
    job = jobStore.enqueue({
      jobType: 'ai_video_poll',
      workspaceId,
      userId,
      channelKey: `ai_video:${normalizedProvider}`,
      runAtUtc: new Date(Date.now() + 10_000).toISOString(),
      idempotencyKey: `ai_video:${normalizedProvider}:${externalJobId}`,
      maxAttempts: 30,
      payload: {
        provider: normalizedProvider,
        model: modelName,
        external_job_id: externalJobId,
        trace_id: runTraceId,
        aspect_ratio: ratio,
        duration_seconds: duration,
        prompt: cleanPrompt.slice(0, 500),
      },
    });
  }

  return {
    ok: true,
    provider: normalizedProvider,
    model: modelName,
    job_id: job ? job.id : null,
    external_job_id: externalJobId,
    trace_id: runTraceId,
    status: submitData.status || 'queued',
    aspect_ratio: ratio,
    duration_seconds: duration,
    poll_url: `/api/ai/runs/${runTraceId}`,
  };
}

async function pollAiVideoJob({
  externalJobId,
  provider = 'seedance',
  jobId = null,
  workerId = 'ai-video-poller',
  workspaceId = null,
  userId = null,
  apiKey = '',
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  jobStore = null,
  mediaStorage = null,
  db = null,
} = {}) {
  const extId = String(externalJobId || '').trim();
  if (!extId || !/^[a-zA-Z0-9._-]{2,128}$/.test(extId)) {
    throw makeError('Valid externalJobId is required.', { code: 'INVALID_JOB_ID', statusCode: 400 });
  }
  const prov = String(provider || 'seedance').toLowerCase();
  const key = apiKey || (prov === 'veo' ? (env.VEO_API_KEY || env.EVOLINK_API_KEY || '') : (env.EVOLINK_API_KEY || ''));
  if (!key) {
    throw makeError('BYOK API key required to poll AI video status.', { code: 'BYOK_KEY_REQUIRED', statusCode: 400, provider: prov });
  }
  const effectiveLookup = lookupImpl !== undefined ? lookupImpl : (fetchImpl === globalThis.fetch ? dns.promises.lookup : null);
  const statusBase = (env.EVOLINK_API_URL || 'https://api.evolink.ai/v1/videos/generations').replace(/\/+$/, '');
  const data = await safeFetchJson(`${statusBase}/${encodeURIComponent(extId)}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${key}` },
  }, { fetchImpl, lookupImpl: effectiveLookup, secrets: [key] });

  const rawStatus = String(data.status || 'processing').toLowerCase();
  const videoUrl = data.video_url || data.output?.url || data.result?.video_url || null;
  let mediaAsset = null;

  if ((rawStatus === 'completed' || rawStatus === 'succeeded') && videoUrl) {
    const dl = await safeFetchBinary(videoUrl, {
      fetchImpl,
      lookupImpl: effectiveLookup,
      maxBytes: 100 * 1024 * 1024,
      secrets: [key],
    });
    mediaAsset = await persistToMediaStorage({
      buffer: dl.buffer,
      filename: `${prov}-${extId}.mp4`,
      mimeType: dl.mimeType.startsWith('video/') ? dl.mimeType : 'video/mp4',
      mediaKind: 'video',
      source: 'ai',
      workspaceId,
      userId,
      mediaStorage,
      db,
    });
    if (jobStore && jobId && typeof jobStore.complete === 'function') {
      try {
        jobStore.complete({ jobId, workerId, result: { status: 'completed', media_asset_id: mediaAsset.id } });
      } catch { /* job may not be leased in manual poll */ }
    }
    return { ok: true, provider: prov, external_job_id: extId, status: 'completed', media_asset: mediaAsset };
  }

  if (rawStatus === 'failed' || rawStatus === 'error') {
    const reason = redactSecrets(String(data.error || 'Video generation failed.'), [key]);
    if (jobStore && jobId && typeof jobStore.moveToDeadLetter === 'function') {
      try {
        jobStore.moveToDeadLetter({ jobId, workerId, error: reason });
      } catch { /* ignore */ }
    }
    return { ok: false, provider: prov, external_job_id: extId, status: 'failed', error: reason };
  }

  if (jobStore && jobId && typeof jobStore.scheduleRetry === 'function') {
    try {
      jobStore.scheduleRetry({ jobId, workerId, delayMs: 20_000, error: 'still_processing' });
    } catch { /* ignore */ }
  }
  return { ok: true, provider: prov, external_job_id: extId, status: 'processing', progress: Number(data.progress) || null };
}

// ---------------------------------------------------------------------------
// PZ-077: Local FFmpeg Image-Text Slideshow Composer (TTS gated by Phase 7!)
// ---------------------------------------------------------------------------
function escapeFfmpegDrawtext(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%')
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 240);
}

function buildSlideshowFfmpegPlan({
  slides = [],
  aspectRatio = '9:16',
  crossfadeSeconds = 0.5,
  outputPath = 'slideshow.mp4',
  audioPath = null,
} = {}) {
  const ratio = ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '9:16';
  const width = ratio === '16:9' ? 1920 : (ratio === '1:1' ? 1080 : 1080);
  const height = ratio === '16:9' ? 1080 : (ratio === '1:1' ? 1080 : 1920);
  const fade = Math.max(0, Math.min(2, Number(crossfadeSeconds) || 0.5));
  const safeSlides = Array.isArray(slides) && slides.length ? slides : [{ headline: 'Slide 1', caption: '', duration_seconds: 4 }];

  const args = ['-y'];
  const filterParts = [];

  for (let i = 0; i < safeSlides.length; i++) {
    const slide = safeSlides[i];
    const dur = Math.max(2, Math.min(15, Number(slide.duration_seconds || slide.durationSec) || 4));
    if (slide.image_path) {
      args.push('-loop', '1', '-t', String(dur), '-i', String(slide.image_path));
    } else {
      args.push('-f', 'lavfi', '-t', String(dur), '-i', `color=c=#111116:s=${width}x${height}:r=30`);
    }
    const labelText = escapeFfmpegDrawtext(slide.headline || slide.caption || `Slide ${i + 1}`);
    filterParts.push(
      `[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,` +
      `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=#111116,setsar=1,fps=30,` +
      `drawtext=text='${labelText}':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=(h-text_h)/2[v${i}]`
    );
  }

  let currentLabel = '[v0]';
  let elapsed = Math.max(2, Math.min(15, Number(safeSlides[0].duration_seconds || safeSlides[0].durationSec) || 4));
  for (let i = 1; i < safeSlides.length; i++) {
    const dur = Math.max(2, Math.min(15, Number(safeSlides[i].duration_seconds || safeSlides[i].durationSec) || 4));
    const offset = Math.max(0.5, Number((elapsed - fade).toFixed(2)));
    const nextLabel = `[xf${i}]`;
    filterParts.push(`${currentLabel}[v${i}]xfade=transition=fade:duration=${fade}:offset=${offset}${nextLabel}`);
    currentLabel = nextLabel;
    elapsed += dur - fade;
  }

  if (audioPath) {
    args.push('-i', String(audioPath));
  }

  const filterComplex = filterParts.join(';');
  args.push(
    '-filter_complex', filterComplex,
    '-map', currentLabel,
    ...(audioPath ? ['-map', `${safeSlides.length}:a`, '-c:a', 'aac', '-shortest'] : ['-an']),
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    String(outputPath)
  );

  return {
    width,
    height,
    aspect_ratio: ratio,
    crossfade_seconds: fade,
    estimated_duration_seconds: Number(elapsed.toFixed(2)),
    filter_complex: filterComplex,
    args,
  };
}

async function generateSlideshow({
  prompt = '',
  slides = null,
  aspectRatio = '9:16',
  crossfadeSeconds = 0.5,
  enableTts = false,
  voiceId = null,
  renderNow = false,
  outputDir = null,
  workspaceId = null,
  userId = null,
  traceId = null,
  env = process.env,
  llmRouter = null,
  jobStore = null,
  mediaStorage = null,
  db = null,
  execFileImpl = execFile,
} = {}) {
  // Constitution Art. I.4 / Phase 7 Hold Gate: TTS narration strictly requires OMNI_VOICE_ENABLED=1!
  const voiceEnabled = isVoiceModuleEnabled(env);
  if (enableTts && !voiceEnabled) {
    throw makeError(
      'TTS voice narration in slideshows is disabled (set OMNI_VOICE_ENABLED=1 to enable opt-in Phase 7 Voice module).',
      { code: 'VOICE_MODULE_DISABLED', statusCode: 403 }
    );
  }

  let preparedSlides = Array.isArray(slides) && slides.length ? slides : null;
  if (!preparedSlides) {
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      throw makeError('Either slides[] or prompt is required to build a slideshow.', { code: 'INVALID_SLIDESHOW_INPUT', statusCode: 400 });
    }
    if (llmRouter && typeof llmRouter.complete === 'function') {
      const res = await llmRouter.complete({
        taskType: 'slides',
        responseFormat: 'json',
        systemPrompt: 'Split this topic into 3 to 5 concise social slideshow slides. Return JSON: {"slides":[{"index":1,"headline":"...","caption":"...","imagePrompt":"..."}]}',
        messages: [{ role: 'user', content: cleanPrompt }],
      });
      if (res && res.json && Array.isArray(res.json.slides) && res.json.slides.length) {
        preparedSlides = res.json.slides;
      }
    }
    if (!preparedSlides) {
      const parts = cleanPrompt.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
      preparedSlides = (parts.length ? parts : [cleanPrompt]).map((line, i) => ({
        index: i + 1,
        headline: line.slice(0, 72),
        caption: line.slice(0, 160),
        imagePrompt: `Editorial minimalist visual illustrating: ${line.slice(0, 100)}`,
        duration_seconds: 4,
      }));
    }
  }

  const normalizedSlides = preparedSlides.slice(0, 10).map((s, idx) => ({
    index: idx + 1,
    headline: String(s.headline || s.title || `Slide ${idx + 1}`).trim().slice(0, 140),
    caption: String(s.caption || s.text || '').trim().slice(0, 300),
    image_prompt: String(s.imagePrompt || s.image_prompt || '').trim().slice(0, 500),
    image_path: s.image_path || null,
    image_url: s.image_url || null,
    duration_seconds: Math.max(2, Math.min(15, Number(s.duration_seconds || s.durationSec) || 4)),
  }));

  const runTraceId = traceId || makeId('tr');
  const ffmpegBin = env.FFMPEG_PATH || 'ffmpeg';
  const targetOut = outputDir
    ? path.join(outputDir, `slideshow-${runTraceId}.mp4`)
    : `slideshow-${runTraceId}.mp4`;

  const ffmpegPlan = buildSlideshowFfmpegPlan({
    slides: normalizedSlides,
    aspectRatio,
    crossfadeSeconds,
    outputPath: targetOut,
    audioPath: null, // TTS audio attaches only when Phase 7 voice pipeline supplies rendered audio
  });

  let mediaAsset = null;
  let status = 'queued';
  let ffmpegAvailable = false;

  if (renderNow && typeof execFileImpl === 'function') {
    try {
      await new Promise((resolve, reject) => {
        execFileImpl(ffmpegBin, ffmpegPlan.args, { timeout: 60000 }, (err, stdout, stderr) => {
          if (err) reject(err);
          else resolve({ stdout, stderr });
        });
      });
      ffmpegAvailable = true;
      if (outputDir && fs.existsSync(targetOut)) {
        const buf = fs.readFileSync(targetOut);
        mediaAsset = await persistToMediaStorage({
          buffer: buf,
          filename: path.basename(targetOut),
          mimeType: 'video/mp4',
          mediaKind: 'video',
          width: ffmpegPlan.width,
          height: ffmpegPlan.height,
          durationMs: Math.round(ffmpegPlan.estimated_duration_seconds * 1000),
          altText: normalizedSlides.map((s) => s.headline).join(' | ').slice(0, 500),
          source: 'ai',
          workspaceId,
          userId,
          mediaStorage,
          db,
        });
      }
      status = 'completed';
    } catch {
      ffmpegAvailable = false;
      status = 'planned';
    }
  }

  let job = null;
  if (status !== 'completed' && jobStore && typeof jobStore.enqueue === 'function') {
    job = jobStore.enqueue({
      jobType: 'ai_slideshow_render',
      workspaceId,
      userId,
      channelKey: 'ai_slideshow:local_ffmpeg',
      runAtUtc: new Date().toISOString(),
      idempotencyKey: `ai_slideshow:${runTraceId}`,
      payload: {
        trace_id: runTraceId,
        aspect_ratio: ffmpegPlan.aspect_ratio,
        slides_count: normalizedSlides.length,
        tts_enabled: Boolean(enableTts && voiceEnabled),
        voice_id: enableTts && voiceEnabled ? voiceId : null,
        ffmpeg_args: ffmpegPlan.args,
      },
    });
  }

  return {
    ok: true,
    job_id: job ? job.id : null,
    trace_id: runTraceId,
    status,
    aspect_ratio: ffmpegPlan.aspect_ratio,
    tts_enabled: Boolean(enableTts && voiceEnabled),
    tts_hold_notice: voiceEnabled
      ? null
      : 'TTS narration is gated behind Phase 7 (OMNI_VOICE_ENABLED=1). Silent visual slideshow ready at $0.',
    slides: normalizedSlides,
    ffmpeg_plan: {
      binary: ffmpegBin,
      available: ffmpegAvailable,
      ...ffmpegPlan,
    },
    media_asset: mediaAsset,
  };
}

// ---------------------------------------------------------------------------
// PZ-078: YouTube-to-Shorts AI Video Clipper (Local $0 FFmpeg+Whisper OR BYOK RunPod+Deepgram)
// ---------------------------------------------------------------------------
function parseYouTubeVideoId(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'YouTube URL is required.' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'Invalid YouTube URL.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'YouTube URL must use https://.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'YouTube URL must not embed credentials.' };
  }
  const host = parsed.hostname.toLowerCase();
  const allowedHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
  if (!allowedHosts.has(host)) {
    return { ok: false, error: `Host "${host}" is not a valid YouTube domain.` };
  }

  let videoId = '';
  if (host === 'youtu.be') {
    videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
  } else if (parsed.pathname === '/watch') {
    videoId = parsed.searchParams.get('v') || '';
  } else if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/live/')) {
    videoId = parsed.pathname.split('/')[2] || '';
  }
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return { ok: false, error: 'Could not extract a valid 11-character YouTube video ID.' };
  }
  return {
    ok: true,
    videoId,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

function formatSrtTimestamp(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  const totalSec = Math.floor(safe);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function formatAssTimestamp(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const cs = Math.min(99, Math.round((safe - Math.floor(safe)) * 100));
  const totalSec = Math.floor(safe);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escapeAssText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\r?\n/g, '\\N')
    .trim();
}

function generateSrtCaptions(segments = [], clipStartSec = 0) {
  const lines = [];
  let idx = 1;
  for (const seg of segments) {
    const start = Math.max(0, (Number(seg.start) || 0) - clipStartSec);
    const end = Math.max(start + 0.2, (Number(seg.end) || start + 2) - clipStartSec);
    const text = String(seg.text || '').trim();
    if (!text) continue;
    lines.push(`${idx}\n${formatSrtTimestamp(start)} --> ${formatSrtTimestamp(end)}\n${text}\n`);
    idx += 1;
  }
  return lines.join('\n').trim();
}

function generateAssCaptions(segments = [], clipStartSec = 0) {
  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 1080',
    'PlayResY: 1920',
    'WrapStyle: 2',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: Default,DejaVu Sans,64,&H00FFFFFF,&H0000FFFF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,4,2,2,60,60,260,1',
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];
  for (const seg of segments) {
    const start = Math.max(0, (Number(seg.start) || 0) - clipStartSec);
    const end = Math.max(start + 0.2, (Number(seg.end) || start + 2) - clipStartSec);
    const text = escapeAssText(seg.text || '');
    if (!text) continue;
    header.push(`Dialogue: 0,${formatAssTimestamp(start)},${formatAssTimestamp(end)},Default,,0,0,0,,${text}`);
  }
  return header.join('\n');
}

function buildVerticalClipFiltergraph({ fitMode = 'blur', subtitlePath = null, captionFormat = 'ass' } = {}) {
  const mode = ALLOWED_FIT_MODES.has(fitMode) ? fitMode : 'blur';
  const cleanSub = subtitlePath
    ? String(subtitlePath).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'")
    : null;
  const subFilter = cleanSub
    ? (captionFormat === 'srt' ? `,subtitles='${cleanSub}'` : `,ass='${cleanSub}'`)
    : '';

  if (mode === 'crop') {
    return `[0:v]crop='min(iw,ih*9/16)':'min(ih,iw*16/9)':'(iw-ow)/2':'(ih-oh)/2',scale=1080:1920:flags=lanczos,setsar=1${subFilter}[vout]`;
  }
  // Default 'blur': full source frame centered over blurred 9:16 vertical background
  return (
    `[0:v]split=2[bg][fg];` +
    `[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[bgblur];` +
    `[fg]scale=1080:-2:force_original_aspect_ratio=decrease[fgscaled];` +
    `[bgblur][fgscaled]overlay=(W-w)/2:(H-h)/2,setsar=1${subFilter}[vout]`
  );
}

function scoreTranscriptWindow(windowText) {
  const text = String(windowText || '').trim();
  if (!text) return 0.3;
  let score = 0.55;
  if (/\?/.test(text)) score += 0.1;
  if (/\b(how|why|mistake|secret|actually|surprising|truth|step|lesson|never|always|first|rule)\b/i.test(text)) {
    score += 0.15;
  }
  if (/\b\d+\b/.test(text)) score += 0.08;
  const words = text.split(/\s+/).length;
  if (words >= 25 && words <= 180) score += 0.1;
  return Number(Math.min(0.98, score).toFixed(2));
}

function selectViralHighlights({
  transcript = [],
  maxClips = 3,
  minClipSec = 15,
  maxClipSec = 60,
  videoTitle = 'Video Highlight',
} = {}) {
  const clampedMax = Math.max(1, Math.min(10, Number(maxClips) || 3));
  const minDur = Math.max(10, Math.min(60, Number(minClipSec) || 15));
  const maxDur = Math.max(minDur, Math.min(90, Number(maxClipSec) || 60));

  const cleanSegs = Array.isArray(transcript)
    ? transcript
        .filter((s) => s && typeof s.text === 'string' && s.text.trim())
        .map((s) => ({
          start: Math.max(0, Number(s.start) || 0),
          end: Math.max(Number(s.start) || 0, Number(s.end) || (Number(s.start) || 0) + 5),
          text: s.text.trim(),
        }))
        .sort((a, b) => a.start - b.start)
    : [];

  if (!cleanSegs.length) {
    return [{
      index: 1,
      start_sec: 0,
      end_sec: Math.min(30, maxDur),
      duration_sec: Math.min(30, maxDur),
      title: `${videoTitle} — Clip 1`,
      caption: `Key takeaway from ${videoTitle}.`,
      score: 0.7,
      segments: [{ start: 0, end: Math.min(30, maxDur), text: videoTitle }],
    }];
  }

  // Group into candidate windows of [minDur..maxDur]
  const candidates = [];
  for (let i = 0; i < cleanSegs.length; i++) {
    const start = cleanSegs[i].start;
    if (start > MAX_CLIP_DURATION_VIDEO_SEC) break;
    const grouped = [];
    let end = start;
    for (let j = i; j < cleanSegs.length; j++) {
      const seg = cleanSegs[j];
      if (seg.end - start > maxDur && grouped.length > 0) break;
      grouped.push(seg);
      end = seg.end;
      if (end - start >= minDur && /[.!?]$/.test(seg.text)) break;
    }
    const dur = Math.max(1, Number((end - start).toFixed(2)));
    if (dur < Math.min(minDur, 10) && cleanSegs.length > 1) continue;
    const text = grouped.map((g) => g.text).join(' ');
    candidates.push({
      start_sec: Number(start.toFixed(2)),
      end_sec: Number(Math.min(start + maxDur, Math.max(end, start + Math.min(minDur, dur))).toFixed(2)),
      text,
      score: scoreTranscriptWindow(text),
      segments: grouped,
    });
  }

  if (!candidates.length) {
    const first = cleanSegs[0];
    const last = cleanSegs[cleanSegs.length - 1];
    const end = Math.min(first.start + maxDur, Math.max(last.end, first.start + 10));
    candidates.push({
      start_sec: first.start,
      end_sec: end,
      text: cleanSegs.map((s) => s.text).join(' '),
      score: scoreTranscriptWindow(cleanSegs.map((s) => s.text).join(' ')),
      segments: cleanSegs,
    });
  }

  // Greedy non-overlapping selection by highest score
  candidates.sort((a, b) => b.score - a.score || a.start_sec - b.start_sec);
  const selected = [];
  for (const cand of candidates) {
    if (selected.length >= clampedMax) break;
    const overlaps = selected.some((s) => cand.start_sec < s.end_sec && cand.end_sec > s.start_sec);
    if (!overlaps) selected.push(cand);
  }
  selected.sort((a, b) => a.start_sec - b.start_sec);

  return selected.map((clip, idx) => {
    const firstSentence = clip.text.split(/(?<=[.!?])\s+/)[0] || clip.text;
    return {
      index: idx + 1,
      start_sec: clip.start_sec,
      end_sec: clip.end_sec,
      duration_sec: Number((clip.end_sec - clip.start_sec).toFixed(2)),
      title: `${firstSentence.slice(0, 72)}`,
      caption: `${clip.text.slice(0, 220)}`,
      score: clip.score,
      segments: clip.segments,
    };
  });
}

async function clipYouTubeToShorts({
  youtubeUrl,
  pipeline = 'local_ffmpeg',
  fitMode = 'blur',
  burnCaptions = true,
  captionFormat = 'ass',
  maxClips = 3,
  minClipSeconds = 15,
  maxClipSeconds = 60,
  channels = [],
  transcript = null,
  videoTitle = 'YouTube Highlight',
  saveDrafts = true,
  workspaceId = null,
  userId = null,
  traceId = null,
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  llmRouter = null,
  jobStore = null,
  db = null,
} = {}) {
  const parsed = parseYouTubeVideoId(youtubeUrl);
  if (!parsed.ok) {
    throw makeError(parsed.error, { code: 'INVALID_YOUTUBE_URL', statusCode: 400 });
  }
  const pipe = String(pipeline || 'local_ffmpeg').toLowerCase();
  if (!['local_ffmpeg', 'byok_runpod'].includes(pipe)) {
    throw makeError('pipeline must be "local_ffmpeg" ($0) or "byok_runpod".', { code: 'INVALID_PIPELINE', statusCode: 400 });
  }
  const fit = ALLOWED_FIT_MODES.has(fitMode) ? fitMode : 'blur';
  const capFmt = captionFormat === 'srt' ? 'srt' : 'ass';
  const runTraceId = traceId || makeId('tr');
  const effectiveLookup = lookupImpl !== undefined ? lookupImpl : (fetchImpl === globalThis.fetch ? dns.promises.lookup : null);

  let resolvedTranscript = Array.isArray(transcript) ? transcript : [];
  let remoteSubmission = null;

  if (pipe === 'byok_runpod') {
    const runpodKey = env.RUNPOD_API_KEY || '';
    const runpodEndpointId = env.RUNPOD_ENDPOINT_ID || '';
    if (!runpodKey || !runpodEndpointId) {
      throw makeError('RUNPOD_API_KEY and RUNPOD_ENDPOINT_ID are required for BYOK RunPod clipping.', {
        code: 'BYOK_KEY_REQUIRED',
        statusCode: 400,
        provider: 'runpod',
      });
    }
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(runpodEndpointId)) {
      throw makeError('Invalid RUNPOD_ENDPOINT_ID.', { code: 'INVALID_CONFIG', statusCode: 400, provider: 'runpod' });
    }
    // Optional Deepgram transcription if audio URL supplied and no transcript provided
    const deepgramKey = env.DEEPGRAM_API_KEY || '';
    const runpodUrl = `https://api.runpod.ai/v2/${encodeURIComponent(runpodEndpointId)}/run`;
    remoteSubmission = await safeFetchJson(runpodUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${runpodKey}`,
      },
      body: JSON.stringify({
        input: {
          youtube_url: parsed.canonicalUrl,
          video_id: parsed.videoId,
          fit_mode: fit,
          burn_captions: Boolean(burnCaptions),
          caption_format: capFmt,
          max_clips: Math.max(1, Math.min(10, Number(maxClips) || 3)),
          deepgram_enabled: Boolean(deepgramKey),
        },
      }),
    }, { fetchImpl, lookupImpl: effectiveLookup, secrets: [runpodKey, deepgramKey].filter(Boolean) });

    if (!resolvedTranscript.length && Array.isArray(remoteSubmission.transcript)) {
      resolvedTranscript = remoteSubmission.transcript;
    }
  }

  let highlights = selectViralHighlights({
    transcript: resolvedTranscript,
    maxClips,
    minClipSec: minClipSeconds,
    maxClipSec: maxClipSeconds,
    videoTitle,
  });

  // Optional LLM refinement of highlight titles/captions when transcript is present
  if (resolvedTranscript.length > 0 && llmRouter && typeof llmRouter.complete === 'function') {
    try {
      const llmRes = await llmRouter.complete({
        taskType: 'clip_select',
        responseFormat: 'json',
        systemPrompt: 'Refine viral short titles and captions for these clip timestamps. Never invent unverified statistics. Return JSON: {"clips":[{"index":1,"title":"...","caption":"..."}]}',
        messages: [{ role: 'user', content: JSON.stringify(highlights.map(({ index, start_sec, end_sec, caption }) => ({ index, start_sec, end_sec, caption }))) }],
      });
      if (llmRes && llmRes.json && Array.isArray(llmRes.json.clips) && !llmRes.degraded) {
        const byIdx = new Map(llmRes.json.clips.map((c) => [Number(c.index), c]));
        highlights = highlights.map((h) => {
          const override = byIdx.get(h.index);
          return override
            ? {
                ...h,
                title: String(override.title || h.title).slice(0, 120),
                caption: String(override.caption || h.caption).slice(0, 500),
              }
            : h;
        });
      }
    } catch { /* keep deterministic highlight metadata */ }
  }

  const preparedClips = highlights.map((clip) => {
    const srt = generateSrtCaptions(clip.segments, clip.start_sec);
    const ass = generateAssCaptions(clip.segments, clip.start_sec);
    const subPlaceholder = burnCaptions ? `clip_${clip.index}.${capFmt}` : null;
    const filtergraph = buildVerticalClipFiltergraph({
      fitMode: fit,
      subtitlePath: subPlaceholder,
      captionFormat: capFmt,
    });
    const ffmpegArgs = [
      '-y',
      '-ss', String(clip.start_sec),
      '-to', String(clip.end_sec),
      '-i', `source_${parsed.videoId}.mp4`,
      '-filter_complex', filtergraph,
      '-map', '[vout]',
      '-map', '0:a?',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-movflags', '+faststart',
      `short_${parsed.videoId}_${clip.index}.mp4`,
    ];
    return {
      index: clip.index,
      start_sec: clip.start_sec,
      end_sec: clip.end_sec,
      duration_sec: clip.duration_sec,
      title: clip.title,
      caption: clip.caption,
      score: clip.score,
      filtergraph,
      ffmpeg_args: ffmpegArgs,
      subtitles_srt: srt,
      subtitles_ass: ass,
      draft_post_id: null,
    };
  });

  // Auto-create DRAFT posts (NEVER ready/posted!) on target channels when db + userId are available
  const savedPosts = [];
  const targetChannels = (Array.isArray(channels) && channels.length ? channels : ['YouTube', 'Instagram', 'TikTok'])
    .slice(0, 20)
    .map((ch) => normalizePlatformName(ch) || String(ch).trim())
    .filter(Boolean);

  if (saveDrafts && db && Number.isInteger(userId) && userId > 0) {
    const postGroupId = makeId('pgrp');
    const insertStmt = db.prepare(
      `INSERT INTO posts (
         user_id, workspace_id, author_id, platform, text, status, post_type,
         youtube_title, platform_meta, creation_method, post_group_id
       ) VALUES (?, ?, ?, ?, ?, 'draft', 'reel', ?, ?, 'copilot', ?)`
    );
    for (const clip of preparedClips) {
      for (const platform of targetChannels) {
        const safeYtTitle = (platform === 'YouTube' && (workspaceId === null || workspaceId === undefined))
          ? String(clip.title || '').replace(/[<>]/g, '').replace(/[\u0000\r\n]+/g, ' ').trim().slice(0, 100) || null
          : null;
        const meta = JSON.stringify({
          source: 'youtube_clipper',
          title: clip.title,
          youtube_video_id: parsed.videoId,
          youtube_url: parsed.canonicalUrl,
          clip_index: clip.index,
          start_sec: clip.start_sec,
          end_sec: clip.end_sec,
          aspect_ratio: '9:16',
          fit_mode: fit,
          burn_captions: Boolean(burnCaptions),
          trace_id: runTraceId,
        });
        const res = insertStmt.run(
          userId,
          workspaceId ?? null,
          userId,
          platform,
          `${clip.title}\n\n${clip.caption}`.slice(0, 2200),
          safeYtTitle,
          meta,
          postGroupId
        );
        const postId = Number(res.lastInsertRowid);
        if (!clip.draft_post_id) clip.draft_post_id = postId;
        savedPosts.push({
          id: postId,
          platform,
          status: 'draft',
          post_type: 'reel',
          clip_index: clip.index,
          title: clip.title,
        });
      }
    }
  }

  let job = null;
  if (jobStore && typeof jobStore.enqueue === 'function') {
    job = jobStore.enqueue({
      jobType: 'ai_youtube_clip',
      workspaceId,
      userId,
      channelKey: `ai_clip:${pipe}`,
      runAtUtc: new Date().toISOString(),
      idempotencyKey: `ai_clip:${runTraceId}`,
      payload: {
        trace_id: runTraceId,
        pipeline: pipe,
        video_id: parsed.videoId,
        youtube_url: parsed.canonicalUrl,
        fit_mode: fit,
        burn_captions: Boolean(burnCaptions),
        clip_count: preparedClips.length,
        remote_job_id: remoteSubmission ? (remoteSubmission.id || null) : null,
      },
    });
  }

  return {
    ok: true,
    trace_id: runTraceId,
    job_id: job ? job.id : null,
    remote_job_id: remoteSubmission ? (remoteSubmission.id || null) : null,
    pipeline: pipe,
    cost_tier: pipe === 'local_ffmpeg' ? '$0_local' : 'byok_cloud',
    video_id: parsed.videoId,
    youtube_url: parsed.canonicalUrl,
    fit_mode: fit,
    aspect_ratio: '9:16',
    burn_captions: Boolean(burnCaptions),
    caption_format: capFmt,
    status: 'queued',
    clips: preparedClips,
    saved_posts: savedPosts,
  };
}

// ---------------------------------------------------------------------------
// PZ-081: 3rd-Party BYOK Creative Connectors (HeyGen, Reel.Farm, HubSpot)
// Encrypted workspace keys via AES-256-GCM (crypto-box.js) + secret redaction.
// ---------------------------------------------------------------------------
function saveConnectorKey(db, { workspaceId, provider, apiKey, userId = null, encryptionKey = null, env = process.env }) {
  const prov = String(provider || '').toLowerCase();
  if (!Object.hasOwn(CONNECTOR_SPECS, prov)) {
    throw makeError(`Unsupported connector "${prov}". Supported: heygen, reelfarm, hubspot.`, { code: 'UNSUPPORTED_CONNECTOR', statusCode: 400 });
  }
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey || cleanKey.length < 6 || cleanKey.length > 512) {
    throw makeError('api_key must be between 6 and 512 characters.', { code: 'INVALID_API_KEY', statusCode: 400 });
  }
  if (!db) {
    throw makeError('Database required to persist workspace connector key.', { code: 'DB_REQUIRED', statusCode: 500 });
  }
  ensureConnectorTable(db);
  const keyBuf = resolveEncryptionKey(encryptionKey, env);
  const enc = encryptToken(cleanKey, keyBuf);
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO ai_connector_keys (workspace_id, provider, api_key_enc, updated_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(workspace_id, provider) DO UPDATE SET
       api_key_enc = excluded.api_key_enc,
       updated_by = excluded.updated_by,
       updated_at = excluded.updated_at`
  ).run(workspaceId || 0, prov, enc, userId ?? null, nowIso, nowIso);
  return {
    ok: true,
    provider: prov,
    label: CONNECTOR_SPECS[prov].label,
    configured: true,
    key_source: 'workspace_encrypted',
  };
}

function resolveConnectorKey(db, { workspaceId, provider, explicitApiKey = '', encryptionKey = null, env = process.env }) {
  const prov = String(provider || '').toLowerCase();
  const spec = CONNECTOR_SPECS[prov];
  if (!spec) {
    throw makeError(`Unsupported connector "${prov}". Supported: heygen, reelfarm, hubspot.`, { code: 'UNSUPPORTED_CONNECTOR', statusCode: 400 });
  }
  if (explicitApiKey && String(explicitApiKey).trim()) {
    return { apiKey: String(explicitApiKey).trim(), source: 'request_byok' };
  }
  if (db) {
    ensureConnectorTable(db);
    try {
      const row = db.prepare('SELECT api_key_enc FROM ai_connector_keys WHERE workspace_id = ? AND provider = ?')
        .get(workspaceId || 0, prov);
      if (row && row.api_key_enc) {
        const keyBuf = resolveEncryptionKey(encryptionKey, env);
        const plain = decryptToken(row.api_key_enc, keyBuf);
        if (plain) return { apiKey: plain, source: 'workspace_encrypted' };
      }
    } catch { /* fallback to env */ }
  }
  const envVal = env[spec.envVar] || '';
  if (envVal) return { apiKey: envVal, source: 'env' };
  return { apiKey: '', source: 'unconfigured' };
}

function getConnectorStatus(db, { workspaceId, provider, encryptionKey = null, env = process.env }) {
  const prov = String(provider || '').toLowerCase();
  const spec = CONNECTOR_SPECS[prov];
  if (!spec) {
    throw makeError(`Unsupported connector "${prov}". Supported: heygen, reelfarm, hubspot.`, { code: 'UNSUPPORTED_CONNECTOR', statusCode: 400 });
  }
  const resolved = resolveConnectorKey(db, { workspaceId, provider: prov, encryptionKey, env });
  return {
    ok: true,
    provider: prov,
    label: spec.label,
    configured: Boolean(resolved.apiKey),
    key_source: resolved.source,
    capabilities: spec.capabilities,
  };
}

async function invokeCreativeConnector(db, {
  provider,
  action = 'status',
  params = {},
  apiKey = '',
  workspaceId = null,
  userId = null,
  encryptionKey = null,
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl,
} = {}) {
  const prov = String(provider || '').toLowerCase();
  const spec = CONNECTOR_SPECS[prov];
  if (!spec) {
    throw makeError(`Unsupported connector "${prov}". Supported: heygen, reelfarm, hubspot.`, { code: 'UNSUPPORTED_CONNECTOR', statusCode: 400 });
  }
  const act = String(action || 'status').toLowerCase();
  if (act === 'status') {
    return getConnectorStatus(db, { workspaceId, provider: prov, encryptionKey, env });
  }
  if (act === 'configure') {
    return saveConnectorKey(db, { workspaceId, provider: prov, apiKey, userId, encryptionKey, env });
  }
  if (!spec.capabilities.includes(act)) {
    throw makeError(`Unsupported action "${act}" for connector "${prov}". Allowed: ${spec.capabilities.join(', ')}.`, {
      code: 'UNSUPPORTED_ACTION',
      statusCode: 400,
      provider: prov,
    });
  }

  const resolved = resolveConnectorKey(db, { workspaceId, provider: prov, explicitApiKey: apiKey, encryptionKey, env });
  if (!resolved.apiKey) {
    throw makeError(`${spec.label} requires a BYOK API key (${spec.envVar} or workspace encrypted key).`, {
      code: 'BYOK_KEY_REQUIRED',
      statusCode: 400,
      provider: prov,
    });
  }

  const effectiveLookup = lookupImpl !== undefined ? lookupImpl : (fetchImpl === globalThis.fetch ? dns.promises.lookup : null);
  const secrets = [resolved.apiKey];

  if (prov === 'heygen') {
    const headers = { 'Content-Type': 'application/json', 'X-Api-Key': resolved.apiKey };
    if (act === 'list_avatars') {
      const data = await safeFetchJson(`${spec.baseUrl}/v2/avatars`, { method: 'GET', headers }, { fetchImpl, lookupImpl: effectiveLookup, secrets });
      return { ok: true, provider: prov, action: act, result: { avatars: data.data?.avatars || data.avatars || [] } };
    }
    if (act === 'generate_video') {
      const script = String(params.script || params.text || '').trim();
      const avatarId = String(params.avatar_id || params.avatarId || '').trim();
      if (!script) throw makeError('params.script is required for HeyGen generate_video.', { code: 'INVALID_PARAMS', statusCode: 400, provider: prov });
      const data = await safeFetchJson(`${spec.baseUrl}/v2/video/generate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          video_inputs: [{
            character: { type: 'avatar', avatar_id: avatarId || 'default_avatar' },
            voice: { type: 'text', input_text: script.slice(0, 3000), voice_id: params.voice_id || undefined },
          }],
          dimension: params.aspect_ratio === '16:9' ? { width: 1280, height: 720 } : { width: 720, height: 1280 },
        }),
      }, { fetchImpl, lookupImpl: effectiveLookup, secrets });
      return {
        ok: true,
        provider: prov,
        action: act,
        result: { video_id: data.data?.video_id || data.video_id || null, status: 'processing' },
      };
    }
    if (act === 'get_video_status') {
      const videoId = String(params.video_id || params.videoId || '').trim();
      if (!videoId || !/^[a-zA-Z0-9._-]{2,128}$/.test(videoId)) {
        throw makeError('Valid params.video_id is required.', { code: 'INVALID_PARAMS', statusCode: 400, provider: prov });
      }
      const data = await safeFetchJson(
        `${spec.baseUrl}/v1/video_status.get?video_id=${encodeURIComponent(videoId)}`,
        { method: 'GET', headers },
        { fetchImpl, lookupImpl: effectiveLookup, secrets }
      );
      return {
        ok: true,
        provider: prov,
        action: act,
        result: {
          video_id: videoId,
          status: data.data?.status || data.status || 'processing',
          video_url: data.data?.video_url || data.video_url || null,
        },
      };
    }
  }

  if (prov === 'reelfarm') {
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${resolved.apiKey}` };
    if (act === 'list_templates') {
      const data = await safeFetchJson(`${spec.baseUrl}/v1/templates`, { method: 'GET', headers }, { fetchImpl, lookupImpl: effectiveLookup, secrets });
      return { ok: true, provider: prov, action: act, result: { templates: data.templates || data.data || [] } };
    }
    if (act === 'create_reel') {
      const hook = String(params.hook || params.prompt || '').trim();
      if (!hook) throw makeError('params.hook is required for Reel.Farm create_reel.', { code: 'INVALID_PARAMS', statusCode: 400, provider: prov });
      const data = await safeFetchJson(`${spec.baseUrl}/v1/reels`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          hook: hook.slice(0, 500),
          template_id: params.template_id || undefined,
          product_name: params.product_name || undefined,
          aspect_ratio: params.aspect_ratio || '9:16',
        }),
      }, { fetchImpl, lookupImpl: effectiveLookup, secrets });
      return {
        ok: true,
        provider: prov,
        action: act,
        result: { reel_id: data.id || data.reel_id || null, status: data.status || 'queued' },
      };
    }
    if (act === 'get_reel_status') {
      const reelId = String(params.reel_id || params.reelId || '').trim();
      if (!reelId || !/^[a-zA-Z0-9._-]{2,128}$/.test(reelId)) {
        throw makeError('Valid params.reel_id is required.', { code: 'INVALID_PARAMS', statusCode: 400, provider: prov });
      }
      const data = await safeFetchJson(
        `${spec.baseUrl}/v1/reels/${encodeURIComponent(reelId)}`,
        { method: 'GET', headers },
        { fetchImpl, lookupImpl: effectiveLookup, secrets }
      );
      return {
        ok: true,
        provider: prov,
        action: act,
        result: { reel_id: reelId, status: data.status || 'processing', video_url: data.video_url || null },
      };
    }
  }

  if (prov === 'hubspot') {
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${resolved.apiKey}` };
    if (act === 'list_campaigns') {
      const data = await safeFetchJson(`${spec.baseUrl}/marketing/v3/campaigns?limit=25`, { method: 'GET', headers }, { fetchImpl, lookupImpl: effectiveLookup, secrets });
      return { ok: true, provider: prov, action: act, result: { campaigns: data.results || [] } };
    }
    if (act === 'sync_campaign') {
      const name = String(params.name || '').trim();
      if (!name) throw makeError('params.name is required for HubSpot sync_campaign.', { code: 'INVALID_PARAMS', statusCode: 400, provider: prov });
      const data = await safeFetchJson(`${spec.baseUrl}/marketing/v3/campaigns`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          properties: {
            hs_name: name.slice(0, 200),
            hs_utm: String(params.utm_campaign || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 100),
            hs_notes: String(params.notes || 'Synced from OmniSocial').slice(0, 1000),
          },
        }),
      }, { fetchImpl, lookupImpl: effectiveLookup, secrets });
      return {
        ok: true,
        provider: prov,
        action: act,
        result: { campaign_id: data.id || null, properties: data.properties || {} },
      };
    }
    if (act === 'list_contacts') {
      const limit = Math.max(1, Math.min(50, Number(params.limit) || 10));
      const data = await safeFetchJson(`${spec.baseUrl}/crm/v3/objects/contacts?limit=${limit}`, { method: 'GET', headers }, { fetchImpl, lookupImpl: effectiveLookup, secrets });
      return { ok: true, provider: prov, action: act, result: { contacts: data.results || [] } };
    }
  }

  throw makeError(`Unhandled connector action "${act}".`, { code: 'UNSUPPORTED_ACTION', statusCode: 400, provider: prov });
}

module.exports = {
  AI_STUDIO_CONNECTOR_MIGRATION_SQL,
  CONNECTOR_SPECS,
  IMAGE_COSTS_USD,
  isVoiceModuleEnabled,
  generateAiImage,
  generateAiVideo,
  pollAiVideoJob,
  buildSlideshowFfmpegPlan,
  generateSlideshow,
  parseYouTubeVideoId,
  formatSrtTimestamp,
  formatAssTimestamp,
  generateSrtCaptions,
  generateAssCaptions,
  buildVerticalClipFiltergraph,
  selectViralHighlights,
  clipYouTubeToShorts,
  saveConnectorKey,
  resolveConnectorKey,
  getConnectorStatus,
  invokeCreativeConnector,
  persistToMediaStorage,
};
