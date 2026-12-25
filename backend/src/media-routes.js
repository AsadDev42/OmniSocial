'use strict';

// Phase 3 Media Storage, Processing & Stock Media Express Router
// Exports MEDIA_MIGRATION_SQL (ready for integrator to fold into backend/src/db.js),
// ensureMediaSchema(db), and createMediaRouter(db, deps).

const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const { verifyToken } = require('./auth');
const { ensureWorkspace, memberRole } = require('./connect-team');
const {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  DEFAULT_SIGNED_URL_TTL_SECONDS,
  ALLOWED_MEDIA_TYPES,
  ALLOWED_MIME_LIST,
  validateMediaBuffer,
  sanitizeFilename,
  signLocalBlobUrl,
  verifyLocalBlobSignature,
  LocalDiskMediaDriver,
  createMediaStorageDriver,
} = require('./media-storage');
const {
  isSharpAvailable,
  detectFfmpegCapabilities,
  generateImageThumbnail,
  extractVideoThumbnail,
  processUploadedMedia,
  streamMediaWithRange,
  getStockProviderStatus,
  searchStockMedia,
} = require('./media-processor');

const MEDIA_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  media_kind TEXT NOT NULL CHECK (media_kind IN ('image', 'video')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  sha256 TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  duration_ms INTEGER,
  alt_text TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT 'upload' CHECK (source IN ('upload', 'canvas', 'stock', 'canva', 'ai', 'clip')),
  storage_driver TEXT NOT NULL DEFAULT 'local_disk',
  object_key TEXT NOT NULL,
  thumbnail_key TEXT,
  thumbnail_mime TEXT,
  status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('processing', 'ready', 'failed')),
  processing_meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_media_assets_ws_created ON media_assets(workspace_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_media_assets_ws_kind ON media_assets(workspace_id, media_kind, status);
CREATE INDEX IF NOT EXISTS idx_media_assets_sha256 ON media_assets(workspace_id, sha256);
CREATE TRIGGER IF NOT EXISTS trg_media_assets_updated AFTER UPDATE ON media_assets FOR EACH ROW
  WHEN NEW.updated_at = OLD.updated_at BEGIN
  UPDATE media_assets SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id;
END;
`;

const VALID_SOURCES = new Set(['upload', 'canvas', 'stock', 'canva', 'ai', 'clip']);
const ROLE_RANK = Object.freeze({ viewer: 1, editor: 2, admin: 3, owner: 4 });
const BAD_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const MAX_JSON_UPLOAD_BYTES = 16 * 1024 * 1024; // ~12 MiB decoded base64

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function ensureMediaSchema(db) {
  db.exec(MEDIA_MIGRATION_SQL);
}

function makeMediaId() {
  return `med_${crypto.randomBytes(9).toString('hex')}`;
}

function safeJsonParse(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}

function normalizeAltText(raw) {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  if (clean.length > 1000 || BAD_CONTROL_RE.test(clean)) return null;
  return clean;
}

function normalizeTags(raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  let list = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try { list = JSON.parse(trimmed); } catch { return null; }
    } else {
      list = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  if (!Array.isArray(list) || list.length > 20) return null;
  const out = [];
  for (const entry of list) {
    if (typeof entry !== 'string') return null;
    const tag = entry.trim();
    if (!tag || tag.length > 48 || BAD_CONTROL_RE.test(tag)) return null;
    if (!out.includes(tag)) out.push(tag);
  }
  return out;
}

function normalizeSource(raw) {
  if (raw === undefined || raw === null || raw === '') return 'upload';
  const clean = String(raw).trim().toLowerCase();
  return VALID_SOURCES.has(clean) ? clean : null;
}

function decodeBase64Payload(rawValue) {
  if (typeof rawValue !== 'string' || !rawValue.trim()) {
    return { ok: false, error: 'Base64 media payload is required.' };
  }
  let raw = rawValue.trim();
  let declaredMime = '';
  const dataUrlMatch = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+)(?:;[a-z0-9=._+-]+)*;base64,([\s\S]+)$/i.exec(raw);
  if (dataUrlMatch) {
    declaredMime = dataUrlMatch[1].toLowerCase();
    raw = dataUrlMatch[2];
  }
  const compact = raw.replace(/\s+/g, '');
  if (!compact || !/^[A-Za-z0-9+/]*={0,2}$/.test(compact) || compact.length % 4 !== 0) {
    return { ok: false, error: 'Invalid base64 encoding.' };
  }
  const buffer = Buffer.from(compact, 'base64');
  if (!buffer.length) {
    return { ok: false, error: 'Decoded media payload is empty.' };
  }
  return { ok: true, buffer, declaredMime };
}

function readRawRequestBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    if (Buffer.isBuffer(req.body)) {
      if (req.body.length > maxBytes) {
        const err = new Error('Upload exceeds maximum allowed size.');
        err.code = 'FILE_TOO_LARGE';
        err.limitBytes = maxBytes;
        return reject(err);
      }
      return resolve(req.body);
    }
    const chunks = [];
    let total = 0;
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    req.on('data', (chunk) => {
      if (settled) return;
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += b.length;
      if (total > maxBytes) {
        req.pause();
        const err = new Error('Upload exceeds maximum allowed size.');
        err.code = 'FILE_TOO_LARGE';
        err.limitBytes = maxBytes;
        return fail(err);
      }
      chunks.push(b);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks, total));
    });
    req.on('error', fail);
    req.on('aborted', () => fail(new Error('Request aborted during upload.')));
  });
}

function parseMultipartFormData(rawBuffer, contentTypeHeader) {
  const bMatch = /boundary=(?:"([^"]+)"|([^\s;]+))/i.exec(String(contentTypeHeader || ''));
  const boundary = bMatch ? (bMatch[1] || bMatch[2]) : '';
  if (!boundary) {
    return { ok: false, error: 'Missing multipart/form-data boundary.' };
  }

  const delim = Buffer.from(`--${boundary}`, 'latin1');
  const headerSep = Buffer.from('\r\n\r\n', 'latin1');
  const fields = Object.create(null);
  let file = null;

  let pos = rawBuffer.indexOf(delim);
  if (pos < 0) return { ok: false, error: 'Malformed multipart/form-data payload.' };

  while (pos >= 0) {
    pos += delim.length;
    // End boundary "--"
    if (rawBuffer[pos] === 0x2D && rawBuffer[pos + 1] === 0x2D) break;
    // Skip CRLF after boundary
    if (rawBuffer[pos] === 0x0D && rawBuffer[pos + 1] === 0x0A) pos += 2;

    const nextDelim = rawBuffer.indexOf(delim, pos);
    if (nextDelim < 0) break;

    const partBuf = rawBuffer.subarray(pos, nextDelim);
    const sepIdx = partBuf.indexOf(headerSep);
    if (sepIdx >= 0) {
      const headersText = partBuf.subarray(0, sepIdx).toString('utf8');
      // Trim trailing CRLF before next boundary
      let bodyEnd = partBuf.length;
      if (bodyEnd >= 2 && partBuf[bodyEnd - 2] === 0x0D && partBuf[bodyEnd - 1] === 0x0A) {
        bodyEnd -= 2;
      }
      const bodyBuf = partBuf.subarray(sepIdx + 4, bodyEnd);

      const dispMatch = /content-disposition:\s*form-data;([^\r\n]+)/i.exec(headersText);
      const nameMatch = dispMatch && /name="([^"]+)"/i.exec(dispMatch[1]);
      const filenameMatch = dispMatch && /filename="([^"]*)"/i.exec(dispMatch[1]);
      const mimeMatch = /content-type:\s*([^\r\n;]+)/i.exec(headersText);
      const fieldName = nameMatch ? nameMatch[1] : '';

      if (filenameMatch || fieldName === 'file') {
        if (!file) {
          file = {
            fieldName: fieldName || 'file',
            filename: filenameMatch ? filenameMatch[1] : '',
            mimeType: mimeMatch ? mimeMatch[1].trim().toLowerCase() : '',
            buffer: Buffer.from(bodyBuf),
          };
        }
      } else if (fieldName) {
        fields[fieldName] = bodyBuf.toString('utf8');
      }
    }
    pos = nextDelim;
  }

  return { ok: true, fields, file };
}

async function parseUploadPayload(req, { maxUploadBytes, allowJsonWithoutFile = false } = {}) {
  const rawCt = String((req.headers && req.headers['content-type']) || '');
  const ct = rawCt.toLowerCase();

  // 0. Empty Content-Type allowed when JSON-without-file is permitted (e.g., default FFmpeg thumbnail extraction)
  if (!ct && allowJsonWithoutFile) {
    return { ok: true, hasFile: false, jsonBody: {} };
  }

  // 1. JSON upload
  if (ct.includes('application/json') || ct.includes('+json')) {
    let body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      if (req.readableEnded) {
        body = {};
      } else {
        const raw = await readRawRequestBody(req, Math.min(maxUploadBytes, MAX_JSON_UPLOAD_BYTES));
        if (!raw.length) {
          body = {};
        } else {
          try {
            body = JSON.parse(raw.toString('utf8'));
          } catch {
            return { ok: false, status: 400, code: 'INVALID_JSON', error: 'Request body must be valid JSON.' };
          }
        }
      }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return { ok: false, status: 400, code: 'INVALID_BODY', error: 'Request body must be a JSON object.' };
    }
    const rawB64 = body.content_base64 ?? body.data_url ?? body.base64;
    if (rawB64 === undefined || rawB64 === null || rawB64 === '') {
      if (allowJsonWithoutFile) {
        return { ok: true, hasFile: false, jsonBody: body };
      }
      return {
        ok: false,
        status: 400,
        code: 'MISSING_MEDIA_PAYLOAD',
        error: 'Provide content_base64 (or data_url), multipart/form-data file, or raw binary body.',
      };
    }
    const decoded = decodeBase64Payload(rawB64);
    if (!decoded.ok) {
      return { ok: false, status: 400, code: 'INVALID_BASE64', error: decoded.error };
    }
    return {
      ok: true,
      hasFile: true,
      buffer: decoded.buffer,
      filename: typeof body.filename === 'string' ? body.filename : '',
      declaredMime: typeof body.mime_type === 'string' && body.mime_type.trim()
        ? body.mime_type.trim()
        : decoded.declaredMime,
      altText: body.alt_text,
      tags: body.tags,
      source: body.source,
      workspaceId: body.workspace_id,
      jsonBody: body,
    };
  }

  // 2. multipart/form-data upload
  if (ct.includes('multipart/form-data')) {
    const raw = await readRawRequestBody(req, maxUploadBytes + 1024 * 1024);
    const parsed = parseMultipartFormData(raw, rawCt);
    if (!parsed.ok) {
      return { ok: false, status: 400, code: 'INVALID_MULTIPART', error: parsed.error };
    }
    if (!parsed.file || !parsed.file.buffer.length) {
      return { ok: false, status: 400, code: 'MISSING_FILE', error: 'Multipart upload must include a non-empty "file" part.' };
    }
    return {
      ok: true,
      hasFile: true,
      buffer: parsed.file.buffer,
      filename: parsed.fields.filename || parsed.file.filename || '',
      declaredMime: parsed.fields.mime_type || parsed.file.mimeType || '',
      altText: parsed.fields.alt_text,
      tags: parsed.fields.tags,
      source: parsed.fields.source,
      workspaceId: parsed.fields.workspace_id,
      jsonBody: parsed.fields,
    };
  }

  // 3. Raw binary upload (image/*, video/*, application/octet-stream)
  if (ct.startsWith('image/') || ct.startsWith('video/') || ct.includes('application/octet-stream')) {
    const raw = await readRawRequestBody(req, maxUploadBytes);
    const rawMime = ct.split(';')[0].trim();
    return {
      ok: true,
      hasFile: true,
      buffer: raw,
      filename: String(req.headers['x-media-filename'] || req.query.filename || ''),
      declaredMime: rawMime === 'application/octet-stream' ? '' : rawMime,
      altText: req.headers['x-media-alt-text'] !== undefined ? String(req.headers['x-media-alt-text']) : req.query.alt_text,
      tags: req.headers['x-media-tags'] !== undefined ? String(req.headers['x-media-tags']) : req.query.tags,
      source: req.headers['x-media-source'] !== undefined ? String(req.headers['x-media-source']) : req.query.source,
      workspaceId: req.headers['x-workspace-id'] !== undefined ? String(req.headers['x-workspace-id']) : req.query.workspace_id,
      jsonBody: {},
    };
  }

  return {
    ok: false,
    status: 415,
    code: 'UNSUPPORTED_CONTENT_TYPE',
    error: 'Use application/json (content_base64), multipart/form-data, or raw binary image/*/video/* upload.',
  };
}

function defaultRequireAuth(db, jwtSecret) {
  return (req, res, next) => {
    const header = (req.headers && req.headers.authorization) || '';
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    const payload = bearer && jwtSecret ? verifyToken(bearer[1], jwtSecret) : null;
    if (!payload) return res.status(401).json({ ok: false, code: 'UNAUTHORIZED', error: 'Authentication required.' });
    const u = db.prepare('SELECT token_version FROM users WHERE id = ?').get(payload.sub);
    if (!u || (payload.tv || 0) !== u.token_version) {
      return res.status(401).json({ ok: false, code: 'SESSION_EXPIRED', error: 'Session expired. Please sign in again.' });
    }
    req.userId = payload.sub;
    req.tokenVersion = payload.tv || 0;
    next();
  };
}

function defaultResolveWorkspaceFor(db) {
  return (req, res, minRole = 'viewer', explicitWsId = undefined) => {
    const rawId = explicitWsId !== undefined
      ? explicitWsId
      : ((req.body && req.body.workspace_id) ?? (req.query && req.query.workspace_id));
    const idOk = (typeof rawId === 'number' && Number.isInteger(rawId) && rawId >= 1)
      || (typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId) >= 1);
    if (rawId !== undefined && rawId !== null && rawId !== '' && !idOk) {
      res.status(404).json({ ok: false, code: 'WORKSPACE_NOT_FOUND', error: 'Workspace not found.' });
      return null;
    }
    const workspaceId = Number(rawId) || null;
    const ws = workspaceId
      ? db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId)
      : ensureWorkspace(db, req.userId);
    if (!ws) {
      res.status(404).json({ ok: false, code: 'WORKSPACE_NOT_FOUND', error: 'Workspace not found.' });
      return null;
    }
    const role = memberRole(db, ws.id, req.userId);
    if (!role || (ROLE_RANK[role] || 0) < (ROLE_RANK[minRole] || 1)) {
      res.status(403).json({ ok: false, code: 'FORBIDDEN', error: `Workspace ${minRole} permission required.` });
      return null;
    }
    return { ws, role };
  };
}

function createMediaRouter(db, deps = {}) {
  const router = express.Router();
  const env = deps.env || process.env;
  const jwtSecret = deps.jwtSecret || env.JWT_SECRET || '';
  const signingSecret = deps.signingSecret || env.MEDIA_SIGNING_SECRET || jwtSecret || crypto.randomBytes(32).toString('hex');
  const nowFn = typeof deps.now === 'function' ? deps.now : () => new Date();

  const driver = deps.driver || createMediaStorageDriver({
    ...(deps.storageConfig || {}),
    mediaDir: deps.mediaDir,
    signingSecret,
    baseUrl: deps.baseUrl,
    fetchImpl: deps.fetchImpl,
    now: nowFn,
    env,
  });

  const maxImageBytes = Number.isInteger(deps.maxImageBytes) && deps.maxImageBytes > 0
    ? deps.maxImageBytes
    : MAX_IMAGE_BYTES;
  const maxVideoBytes = Number.isInteger(deps.maxVideoBytes) && deps.maxVideoBytes > 0
    ? deps.maxVideoBytes
    : MAX_VIDEO_BYTES;
  const maxUploadBytes = Math.max(maxImageBytes, maxVideoBytes);

  const requireAuth = deps.requireAuth || defaultRequireAuth(db, jwtSecret);
  const resolveWorkspaceFor = deps.resolveWorkspaceFor || defaultResolveWorkspaceFor(db);

  function signAssetAccess(row, { variant = '', ttlSeconds = DEFAULT_SIGNED_URL_TTL_SECONDS } = {}) {
    const now = nowFn();
    if (driver.driverName === 's3_r2') {
      const targetKey = variant === 'thumb' ? row.thumbnail_key : row.object_key;
      if (!targetKey) return null;
      return driver.signUrl(targetKey, { ttlSeconds, now });
    }
    if (variant === 'thumb' && !row.thumbnail_key) return null;
    return driver.signUrl(row.id, { variant, ttlSeconds, now });
  }

  function hydrateAsset(row) {
    if (!row) return null;
    const mainSigned = signAssetAccess(row, { variant: '' });
    const thumbSigned = row.thumbnail_key ? signAssetAccess(row, { variant: 'thumb' }) : null;
    const tags = safeJsonParse(row.tags_json, []);
    return {
      id: row.id,
      workspace_id: row.workspace_id,
      user_id: row.user_id ?? null,
      filename: row.filename,
      mime_type: row.mime_type,
      media_kind: row.media_kind,
      size_bytes: row.size_bytes,
      sha256: row.sha256,
      width: row.width ?? null,
      height: row.height ?? null,
      duration_ms: row.duration_ms ?? null,
      alt_text: row.alt_text || '',
      tags: Array.isArray(tags) ? tags : [],
      source: row.source || 'upload',
      storage_driver: row.storage_driver || driver.driverName,
      status: row.status || 'ready',
      url: mainSigned ? mainSigned.url : null,
      signed_url_expires_at: mainSigned ? mainSigned.expiresAt : null,
      thumbnail_url: thumbSigned ? thumbSigned.url : null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  function verifyBlobSignedQuery(req, assetId) {
    const exp = req.query && req.query.exp;
    const sig = req.query && req.query.sig;
    const variant = (req.query && typeof req.query.variant === 'string') ? req.query.variant.trim() : '';
    const hasSignedParams = exp !== undefined || sig !== undefined;
    if (!hasSignedParams) return { present: false };

    const check = driver.driverName === 'local_disk'
      ? driver.verifySignedUrl({ assetId, exp, sig, variant }, { assetId, now: nowFn() })
      : verifyLocalBlobSignature({ assetId, exp, sig, variant }, { signingSecret, assetId, now: nowFn() });

    return { present: true, variant, ...check };
  }

  function checkAssetWorkspaceRole(req, res, asset, minRole = 'viewer') {
    const role = memberRole(db, asset.workspace_id, req.userId);
    if (!role || (ROLE_RANK[role] || 0) < (ROLE_RANK[minRole] || 1)) {
      res.status(403).json({ ok: false, code: 'FORBIDDEN', error: `Workspace ${minRole} permission required.` });
      return false;
    }
    return true;
  }

  // 1. GET /api/media/storage-config
  router.get('/api/media/storage-config', requireAuth, asyncRoute(async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const ffmpegCaps = await detectFfmpegCapabilities({
      ffmpegPath: deps.ffmpegPath,
      ffprobePath: deps.ffprobePath,
      spawnImpl: deps.spawnImpl,
      env,
    });
    const pub = driver.getPublicConfig();
    res.json({
      ok: true,
      workspace_id: ctx.ws.id,
      ...pub,
      limits: {
        image_max_bytes: maxImageBytes,
        video_max_bytes: maxVideoBytes,
        allowed_mimes: [...ALLOWED_MIME_LIST],
      },
      capabilities: {
        sharp: isSharpAvailable(),
        ffmpeg: ffmpegCaps.ffmpeg,
        ffprobe: ffmpegCaps.ffprobe,
        range_streaming: true,
        signed_urls: true,
      },
      stock_providers: getStockProviderStatus(env),
    });
  }));

  // 2. GET /api/media/stock (SSRF-guarded BYOK Unsplash/Pexels/Giphy proxy)
  router.get('/api/media/stock', requireAuth, asyncRoute(async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;

    const provider = String(req.query.provider || '').trim().toLowerCase();
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const page = req.query.page !== undefined ? Number(req.query.page) : 1;
    const perPage = req.query.per_page !== undefined ? Number(req.query.per_page) : 20;
    const baseUrlOverride = typeof (req.query.base_url || req.query.endpoint) === 'string'
      ? String(req.query.base_url || req.query.endpoint)
      : undefined;

    const result = await searchStockMedia({
      provider,
      query,
      page,
      perPage,
      baseUrlOverride,
      env,
      fetchImpl: deps.fetchImpl,
      lookupImpl: deps.lookupImpl,
    });

    if (!result.ok) {
      return res.status(result.status || 400).json({
        ok: false,
        code: result.code || 'STOCK_SEARCH_FAILED',
        error: result.error,
      });
    }

    const { status: _s, ...payload } = result;
    res.json(payload);
  }));

  // 3. GET /api/media (List & search workspace media assets)
  router.get('/api/media', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;

    const rawLimit = req.query.limit === undefined ? 50 : Number(req.query.limit);
    const rawOffset = req.query.offset === undefined ? 0 : Number(req.query.offset);
    if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 200 || !Number.isInteger(rawOffset) || rawOffset < 0) {
      return res.status(400).json({ ok: false, code: 'INVALID_PAGINATION', error: 'limit must be 1-200 and offset >= 0.' });
    }

    const where = ['workspace_id = ?'];
    const params = [ctx.ws.id];

    if (req.query.kind !== undefined && req.query.kind !== '') {
      const kind = String(req.query.kind).trim().toLowerCase();
      if (kind !== 'image' && kind !== 'video') {
        return res.status(400).json({ ok: false, code: 'INVALID_KIND', error: 'kind must be "image" or "video".' });
      }
      where.push('media_kind = ?');
      params.push(kind);
    }

    if (req.query.mime !== undefined && req.query.mime !== '') {
      const mime = String(req.query.mime).trim().toLowerCase();
      if (mime.endsWith('/')) {
        where.push('LOWER(mime_type) LIKE ?');
        params.push(`${mime}%`);
      } else {
        where.push('LOWER(mime_type) = ?');
        params.push(mime);
      }
    }

    if (req.query.source !== undefined && req.query.source !== '') {
      const src = normalizeSource(req.query.source);
      if (!src) {
        return res.status(400).json({ ok: false, code: 'INVALID_SOURCE', error: 'Unsupported media source filter.' });
      }
      where.push('source = ?');
      params.push(src);
    }

    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const qLike = `%${req.query.q.trim().toLowerCase()}%`;
      where.push('(LOWER(filename) LIKE ? OR LOWER(alt_text) LIKE ? OR LOWER(mime_type) LIKE ? OR LOWER(tags_json) LIKE ?)');
      params.push(qLike, qLike, qLike, qLike);
    }

    const whereSql = where.join(' AND ');
    const total = Number(db.prepare(`SELECT COUNT(*) AS n FROM media_assets WHERE ${whereSql}`).get(...params).n || 0);
    const rows = db.prepare(
      `SELECT * FROM media_assets WHERE ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
    ).all(...params, rawLimit, rawOffset);

    res.json({
      ok: true,
      workspace_id: ctx.ws.id,
      items: rows.map(hydrateAsset),
      total,
      limit: rawLimit,
      offset: rawOffset,
      storage_driver: driver.driverName,
    });
  });

  // 4. POST /api/media (Upload image/video with magic-byte sniffing, size limits & normalization)
  router.post('/api/media', requireAuth, asyncRoute(async (req, res) => {
    // A named team is checked before the file is read into memory.
    const named = req.headers['x-workspace-id'] ?? req.query?.workspace_id;
    if (named !== undefined && named !== '' && !resolveWorkspaceFor(req, res, 'editor', named)) return;
    let parsed;
    try {
      parsed = await parseUploadPayload(req, { maxUploadBytes });
    } catch (err) {
      if (err && err.code === 'FILE_TOO_LARGE') {
        return res.status(413).json({
          ok: false,
          code: 'FILE_TOO_LARGE',
          limit_bytes: err.limitBytes || maxUploadBytes,
          error: err.message,
        });
      }
      return res.status(400).json({ ok: false, code: 'UPLOAD_READ_ERROR', error: err.message });
    }

    if (!parsed.ok) {
      return res.status(parsed.status || 400).json({ ok: false, code: parsed.code, error: parsed.error });
    }

    const ctx = resolveWorkspaceFor(req, res, 'editor', parsed.workspaceId);
    if (!ctx) return;

    const altText = normalizeAltText(parsed.altText);
    if (altText === null) {
      return res.status(400).json({ ok: false, code: 'INVALID_ALT_TEXT', error: 'alt_text must be <= 1000 printable characters.' });
    }
    const tags = normalizeTags(parsed.tags);
    if (tags === null) {
      return res.status(400).json({ ok: false, code: 'INVALID_TAGS', error: 'tags must be an array of up to 20 short strings.' });
    }
    const source = normalizeSource(parsed.source);
    if (!source) {
      return res.status(400).json({ ok: false, code: 'INVALID_SOURCE', error: 'Invalid media source value.' });
    }

    // Strict magic-byte validation, spoofed extension block & 10 MB / 1 GB size enforcement
    const validation = validateMediaBuffer(parsed.buffer, {
      filename: parsed.filename,
      declaredMime: parsed.declaredMime,
      maxImageBytes,
      maxVideoBytes,
    });
    if (!validation.ok) {
      return res.status(validation.status || 400).json({
        ok: false,
        code: validation.code,
        error: validation.error,
        ...(validation.limitBytes ? { limit_bytes: validation.limitBytes } : {}),
      });
    }

    const processed = await processUploadedMedia(parsed.buffer, validation, {
      ffmpegPath: deps.ffmpegPath,
      ffprobePath: deps.ffprobePath,
      spawnImpl: deps.spawnImpl,
      sharpImpl: deps.sharpImpl,
      env,
      generateThumbnail: validation.mediaKind === 'image',
    });

    const id = makeMediaId();
    const objectKey = `ws-${ctx.ws.id}/${id}${validation.ext}`;
    await driver.put(objectKey, processed.buffer, {
      contentType: processed.mimeType,
      maxBytes: validation.mediaKind === 'video' ? maxVideoBytes : maxImageBytes,
    });

    let thumbnailKey = null;
    let thumbnailMime = null;
    if (processed.thumbnail && processed.thumbnail.buffer) {
      const thumbExt = processed.thumbnail.mimeType === 'image/png' ? '.png' : '.jpg';
      thumbnailKey = `ws-${ctx.ws.id}/${id}_thumb${thumbExt}`;
      thumbnailMime = processed.thumbnail.mimeType;
      try {
        await driver.put(thumbnailKey, processed.thumbnail.buffer, {
          contentType: thumbnailMime,
          maxBytes: maxImageBytes,
        });
      } catch {
        thumbnailKey = null;
        thumbnailMime = null;
      }
    }

    const nowIso = nowFn().toISOString().slice(0, 19).replace('T', ' ');
    try {
      db.prepare(
        `INSERT INTO media_assets (
           id, workspace_id, user_id, filename, mime_type, media_kind,
           size_bytes, sha256, width, height, duration_ms,
           alt_text, tags_json, source, storage_driver, object_key,
           thumbnail_key, thumbnail_mime, status, processing_meta_json,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        ctx.ws.id,
        req.userId,
        validation.filename,
        processed.mimeType,
        validation.mediaKind,
        processed.sizeBytes,
        processed.sha256,
        processed.width ?? null,
        processed.height ?? null,
        processed.durationMs ?? null,
        altText,
        JSON.stringify(tags),
        source,
        driver.driverName,
        objectKey,
        thumbnailKey,
        thumbnailMime,
        'ready',
        JSON.stringify(processed.processingMeta || {}),
        nowIso,
        nowIso
      );
    } catch (err) {
      await driver.delete(objectKey).catch(() => {});
      if (thumbnailKey) await driver.delete(thumbnailKey).catch(() => {});
      throw err;
    }

    const saved = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id);
    res.status(201).json({ ok: true, item: hydrateAsset(saved) });
  }));

  // 5. GET & HEAD /api/media/:id/blob (15m HMAC Signed URL OR Auth + HTTP Range 206 streaming)
  const handleBlobRequest = asyncRoute(async (req, res) => {
    const assetId = String(req.params.id || '').trim();
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);

    const signed = verifyBlobSignedQuery(req, assetId);
    let variant = '';

    if (signed.present) {
      if (!signed.valid) {
        const code = signed.reason === 'expired' ? 'SIGNED_URL_EXPIRED' : 'INVALID_SIGNATURE';
        const msg = signed.reason === 'expired'
          ? 'Signed media URL has expired.'
          : 'Invalid or tampered signed media URL.';
        return res.status(403).json({ ok: false, code, error: msg });
      }
      variant = signed.variant || '';
      if (!row) {
        return res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Media asset not found.' });
      }
    } else {
      // Require authenticated workspace member when no signed URL parameters are present
      let authed = false;
      await new Promise((resolve) => {
        requireAuth(req, res, () => {
          authed = true;
          resolve();
        });
        if (res.headersSent) resolve();
      });
      if (!authed) return;
      if (!row) {
        return res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Media asset not found.' });
      }
      if (!checkAssetWorkspaceRole(req, res, row, 'viewer')) return;
      variant = (req.query && typeof req.query.variant === 'string') ? req.query.variant.trim() : '';
    }

    // jpg: the copy that is made when a platform takes JPEG photos only. It opens with a signed address only.
    if (variant && variant !== 'thumb' && !(variant === 'jpg' && signed.present)) {
      return res.status(400).json({ ok: false, code: 'INVALID_VARIANT', error: 'Unsupported blob variant.' });
    }

    const isThumb = variant === 'thumb';
    const isJpg = variant === 'jpg';
    const targetKey = isThumb ? row.thumbnail_key : isJpg ? `${row.object_key}.jpg` : row.object_key;
    const targetMime = isThumb ? (row.thumbnail_mime || 'image/jpeg') : isJpg ? 'image/jpeg' : row.mime_type;
    if (!targetKey) {
      return res.status(404).json({ ok: false, code: 'THUMBNAIL_NOT_FOUND', error: 'Thumbnail not available for this asset.' });
    }

    await streamMediaWithRange(req, res, {
      driver,
      objectKey: targetKey,
      mimeType: targetMime,
      filename: isThumb ? `thumb-${row.filename}` : row.filename,
      totalSize: isThumb ? null : row.size_bytes,
      cacheControl: signed.present ? undefined : 'private, no-store',
      etag: isThumb ? null : `"${row.sha256}"`,
    });
  });

  router.get('/api/media/:id/blob', handleBlobRequest);
  router.head('/api/media/:id/blob', handleBlobRequest);

  // 6. POST /api/media/:id/thumbnail (Upload browser poster frame OR extract via local FFmpeg)
  router.post('/api/media/:id/thumbnail', requireAuth, asyncRoute(async (req, res) => {
    const assetId = String(req.params.id || '').trim();
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
    if (!row) {
      return res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Media asset not found.' });
    }
    if (!checkAssetWorkspaceRole(req, res, row, 'editor')) return;

    let parsed;
    try {
      parsed = await parseUploadPayload(req, { maxUploadBytes: maxImageBytes, allowJsonWithoutFile: true });
    } catch (err) {
      if (err && err.code === 'FILE_TOO_LARGE') {
        return res.status(413).json({ ok: false, code: 'FILE_TOO_LARGE', limit_bytes: maxImageBytes, error: err.message });
      }
      return res.status(400).json({ ok: false, code: 'UPLOAD_READ_ERROR', error: err.message });
    }

    if (!parsed.ok) {
      return res.status(parsed.status || 400).json({ ok: false, code: parsed.code, error: parsed.error });
    }

    let thumbBuf;
    let thumbMime;
    let method;

    if (parsed.hasFile) {
      const check = validateMediaBuffer(parsed.buffer, {
        filename: parsed.filename,
        declaredMime: parsed.declaredMime,
        maxImageBytes,
        maxVideoBytes,
      });
      if (!check.ok) {
        return res.status(check.status || 400).json({ ok: false, code: check.code, error: check.error });
      }
      if (check.mediaKind !== 'image') {
        return res.status(400).json({ ok: false, code: 'THUMBNAIL_MUST_BE_IMAGE', error: 'Thumbnail must be an image (PNG, JPEG, WebP, or GIF).' });
      }
      const processedThumb = await generateImageThumbnail(parsed.buffer, {
        width: 800,
        height: 800,
        sharpImpl: deps.sharpImpl,
      });
      thumbBuf = processedThumb.buffer;
      thumbMime = processedThumb.mimeType;
      method = 'upload';
    } else {
      if (row.media_kind !== 'video') {
        return res.status(400).json({
          ok: false,
          code: 'NOT_A_VIDEO',
          error: 'FFmpeg frame extraction applies to video assets; upload an image payload for image thumbnails.',
        });
      }
      const b = parsed.jsonBody || {};
      const timestampSeconds = b.timestamp_seconds !== undefined ? Number(b.timestamp_seconds) : 0;
      const width = b.width !== undefined ? Number(b.width) : 640;

      let localPath = null;
      let tmpVideoPath = null;
      try {
        if (driver instanceof LocalDiskMediaDriver) {
          localPath = driver.resolvePath(row.object_key).fullPath;
        } else {
          const streamObj = await driver.getStream(row.object_key);
          const ext = (ALLOWED_MEDIA_TYPES[row.mime_type] && ALLOWED_MEDIA_TYPES[row.mime_type].ext) || '.mp4';
          tmpVideoPath = path.join(os.tmpdir(), `omni-vid-${crypto.randomBytes(8).toString('hex')}${ext}`);
          const ws = fs.createWriteStream(tmpVideoPath);
          await new Promise((resolve, reject) => {
            streamObj.stream.on('error', reject);
            ws.on('error', reject);
            ws.on('finish', resolve);
            streamObj.stream.pipe(ws);
          });
          localPath = tmpVideoPath;
        }

        const extracted = await extractVideoThumbnail(localPath, {
          timestampSeconds,
          width,
          ffmpegPath: deps.ffmpegPath,
          spawnImpl: deps.spawnImpl,
          env,
        });
        if (!extracted.ok) {
          const status = extracted.code === 'FFMPEG_UNAVAILABLE'
            ? 503
            : (extracted.code === 'INVALID_TIMESTAMP' ? 400 : 422);
          return res.status(status).json({
            ok: false,
            code: extracted.code,
            error: extracted.error,
          });
        }
        thumbBuf = extracted.buffer;
        thumbMime = extracted.mimeType;
        method = 'ffmpeg';
      } finally {
        if (tmpVideoPath) await fs.promises.unlink(tmpVideoPath).catch(() => {});
      }
    }

    const thumbExt = thumbMime === 'image/png' ? '.png' : (thumbMime === 'image/webp' ? '.webp' : '.jpg');
    const newThumbKey = `ws-${row.workspace_id}/${row.id}_thumb_${Date.now()}${thumbExt}`;
    await driver.put(newThumbKey, thumbBuf, { contentType: thumbMime, maxBytes: maxImageBytes });

    const oldThumbKey = row.thumbnail_key;
    db.prepare('UPDATE media_assets SET thumbnail_key = ?, thumbnail_mime = ? WHERE id = ?')
      .run(newThumbKey, thumbMime, row.id);

    if (oldThumbKey && oldThumbKey !== newThumbKey) {
      await driver.delete(oldThumbKey).catch(() => {});
    }

    const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(row.id);
    const hydrated = hydrateAsset(updated);
    res.json({
      ok: true,
      item: hydrated,
      thumbnail_url: hydrated.thumbnail_url,
      method,
    });
  }));

  // 7. POST /api/media/:id/sign (Mint a fresh signed URL for ingest or preview refresh)
  router.post('/api/media/:id/sign', requireAuth, asyncRoute(async (req, res) => {
    const assetId = String(req.params.id || '').trim();
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
    if (!row) {
      return res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Media asset not found.' });
    }
    if (!checkAssetWorkspaceRole(req, res, row, 'viewer')) return;

    let b = req.body;
    if (!b || typeof b !== 'object' || Array.isArray(b)) {
      if (!req.readableEnded) {
        const raw = await readRawRequestBody(req, 16 * 1024);
        try { b = raw.length ? JSON.parse(raw.toString('utf8')) : {}; } catch {
          return res.status(400).json({ ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON.' });
        }
      } else {
        b = {};
      }
    }
    const variant = typeof b.variant === 'string' ? b.variant.trim() : '';
    if (variant && variant !== 'thumb') {
      return res.status(400).json({ ok: false, code: 'INVALID_VARIANT', error: 'variant must be empty or "thumb".' });
    }
    const ttlSeconds = b.ttl_seconds !== undefined ? Number(b.ttl_seconds) : DEFAULT_SIGNED_URL_TTL_SECONDS;
    const signed = signAssetAccess(row, { variant, ttlSeconds });
    if (!signed) {
      return res.status(404).json({ ok: false, code: 'THUMBNAIL_NOT_FOUND', error: 'Thumbnail not available for this asset.' });
    }
    res.json({
      ok: true,
      id: row.id,
      url: signed.url,
      expires_at: signed.expiresAt,
      expires_at_epoch: signed.expiresAtEpoch,
      driver: signed.driver,
    });
  }));

  // 8. GET /api/media/:id (Single asset metadata + fresh signed URL)
  router.get('/api/media/:id', requireAuth, (req, res) => {
    const assetId = String(req.params.id || '').trim();
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
    if (!row) {
      return res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Media asset not found.' });
    }
    if (!checkAssetWorkspaceRole(req, res, row, 'viewer')) return;
    res.set('Cache-Control', 'private, no-store').json({ ok: true, item: hydrateAsset(row) });
  });

  // 9. PATCH /api/media/:id (Update alt_text, filename, or tags)
  router.patch('/api/media/:id', requireAuth, asyncRoute(async (req, res) => {
    const assetId = String(req.params.id || '').trim();
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
    if (!row) {
      return res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Media asset not found.' });
    }
    if (!checkAssetWorkspaceRole(req, res, row, 'editor')) return;

    let body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      if (!req.readableEnded) {
        const raw = await readRawRequestBody(req, 64 * 1024);
        try { body = raw.length ? JSON.parse(raw.toString('utf8')) : {}; } catch {
          return res.status(400).json({ ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON.' });
        }
      } else {
        body = {};
      }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ ok: false, code: 'INVALID_BODY', error: 'Request body must be a JSON object.' });
    }

    const updates = [];
    const params = [];

    if (Object.hasOwn(body, 'alt_text')) {
      const alt = normalizeAltText(body.alt_text);
      if (alt === null) {
        return res.status(400).json({ ok: false, code: 'INVALID_ALT_TEXT', error: 'alt_text must be <= 1000 printable characters.' });
      }
      updates.push('alt_text = ?');
      params.push(alt);
    }

    if (Object.hasOwn(body, 'filename')) {
      if (typeof body.filename !== 'string' || !body.filename.trim() || BAD_CONTROL_RE.test(body.filename)) {
        return res.status(400).json({ ok: false, code: 'INVALID_FILENAME', error: 'filename must be a non-empty printable string.' });
      }
      const spec = ALLOWED_MEDIA_TYPES[row.mime_type];
      const safe = sanitizeFilename(body.filename, spec ? spec.ext : '.bin');
      const ext = path.extname(safe).toLowerCase();
      if (spec && ext && !spec.extensions.includes(ext)) {
        return res.status(400).json({
          ok: false,
          code: 'SPOOFED_EXTENSION',
          error: `Cannot rename ${row.mime_type} asset with mismatched extension "${ext}".`,
        });
      }
      const finalName = spec && !ext ? `${safe}${spec.ext}` : safe;
      updates.push('filename = ?');
      params.push(finalName);
    }

    if (Object.hasOwn(body, 'tags')) {
      const tags = normalizeTags(body.tags);
      if (tags === null) {
        return res.status(400).json({ ok: false, code: 'INVALID_TAGS', error: 'tags must be an array of up to 20 short strings.' });
      }
      updates.push('tags_json = ?');
      params.push(JSON.stringify(tags));
    }

    if (!updates.length) {
      return res.status(400).json({ ok: false, code: 'EMPTY_UPDATE', error: 'Provide alt_text, filename, or tags to update.' });
    }

    db.prepare(`UPDATE media_assets SET ${updates.join(', ')} WHERE id = ?`).run(...params, row.id);
    const updated = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(row.id);
    res.json({ ok: true, item: hydrateAsset(updated) });
  }));

  // 10. DELETE /api/media/:id (Delete DB row + stored blob + thumbnail)
  router.delete('/api/media/:id', requireAuth, asyncRoute(async (req, res) => {
    const assetId = String(req.params.id || '').trim();
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(assetId);
    if (!row) {
      return res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Media asset not found.' });
    }
    if (!checkAssetWorkspaceRole(req, res, row, 'editor')) return;

    db.prepare('DELETE FROM media_assets WHERE id = ?').run(row.id);
    await driver.delete(row.object_key).catch(() => {});
    if (row.media_kind === 'image') await driver.delete(`${row.object_key}.jpg`).catch(() => {});
    if (row.thumbnail_key) {
      await driver.delete(row.thumbnail_key).catch(() => {});
    }

    res.json({ ok: true, deleted: true, id: row.id });
  }));

  return router;
}

module.exports = {
  MEDIA_MIGRATION_SQL,
  ensureMediaSchema,
  createMediaRouter,
  parseMultipartFormData,
};
