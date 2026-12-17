'use strict';

// ADR-003: Pluggable Media Storage (Local Disk + Pure-Node AWS SigV4 Cloudflare R2 / S3)
// Zero third-party SDK dependencies: uses Node built-ins (node:crypto, node:fs, node:path, node:stream)
// and native fetch (injectable fetchImpl for deterministic unit testing).

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MiB
const MAX_VIDEO_BYTES = 1024 * 1024 * 1024; // 1 GiB
const DEFAULT_SIGNED_URL_TTL_SECONDS = 900; // 15 minutes
const MIN_SIGNED_URL_TTL_SECONDS = 30;
const MAX_SIGNED_URL_TTL_SECONDS = 7 * 24 * 3600; // 7 days (AWS SigV4 cap)
const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

const ALLOWED_MEDIA_TYPES = Object.freeze({
  'image/png': Object.freeze({ mimeType: 'image/png', mediaKind: 'image', ext: '.png', extensions: Object.freeze(['.png']) }),
  'image/jpeg': Object.freeze({ mimeType: 'image/jpeg', mediaKind: 'image', ext: '.jpg', extensions: Object.freeze(['.jpg', '.jpeg']) }),
  'image/webp': Object.freeze({ mimeType: 'image/webp', mediaKind: 'image', ext: '.webp', extensions: Object.freeze(['.webp']) }),
  'image/gif': Object.freeze({ mimeType: 'image/gif', mediaKind: 'image', ext: '.gif', extensions: Object.freeze(['.gif']) }),
  'video/mp4': Object.freeze({ mimeType: 'video/mp4', mediaKind: 'video', ext: '.mp4', extensions: Object.freeze(['.mp4', '.m4v']) }),
  'video/quicktime': Object.freeze({ mimeType: 'video/quicktime', mediaKind: 'video', ext: '.mov', extensions: Object.freeze(['.mov']) }),
  'video/webm': Object.freeze({ mimeType: 'video/webm', mediaKind: 'video', ext: '.webm', extensions: Object.freeze(['.webm']) }),
});

const ALLOWED_MIME_LIST = Object.freeze(Object.keys(ALLOWED_MEDIA_TYPES));

const MP4_MAJOR_BRANDS = new Set([
  'isom', 'iso2', 'iso3', 'iso4', 'iso5', 'iso6',
  'mp41', 'mp42', 'avc1', 'M4V ', 'M4VH', 'M4VP',
  'MSNV', 'dash', 'f4v ', 'mp71', '3gp4', '3gp5',
  'ndas', 'ndsc', 'ndsh', 'ndsm', 'ndsp', 'ndss',
  'ndxc', 'ndxh', 'ndxm', 'ndxp', 'ndxs',
]);

const NON_VIDEO_ISOBMFF_BRANDS = new Set([
  'heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'avif', 'avis', 'M4A ',
]);

function sha256Hex(data) {
  const hash = crypto.createHash('sha256');
  if (Buffer.isBuffer(data) || data instanceof Uint8Array) {
    hash.update(data);
  } else {
    hash.update(String(data ?? ''), 'utf8');
  }
  return hash.digest('hex');
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const list = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const secret of list) {
    if (out.includes(secret)) out = out.split(secret).join('[redacted]');
  }
  return out;
}

function normalizeDeclaredMime(mime) {
  if (typeof mime !== 'string') return '';
  const clean = mime.split(';')[0].trim().toLowerCase();
  if (clean === 'image/jpg') return 'image/jpeg';
  if (clean === 'video/x-m4v') return 'video/mp4';
  return clean;
}

function extractPngDimensions(buf) {
  if (buf.length < 24) return { width: null, height: null };
  if (buf.toString('ascii', 12, 16) !== 'IHDR') return { width: null, height: null };
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (!width || !height || width > 100000 || height > 100000) return { width: null, height: null };
  return { width, height };
}

function extractGifDimensions(buf) {
  if (buf.length < 10) return { width: null, height: null };
  const width = buf.readUInt16LE(6);
  const height = buf.readUInt16LE(8);
  if (!width || !height) return { width: null, height: null };
  return { width, height };
}

function extractJpegDimensions(buf) {
  let offset = 2;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xFF) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xFF) offset += 1;
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;
    // Standalone markers (SOI, EOI, RST0-RST7, TEM)
    if (marker === 0xD8 || marker === 0xD9 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
      continue;
    }
    if (offset + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) break;
    const isSof = (marker >= 0xC0 && marker <= 0xC3)
      || (marker >= 0xC5 && marker <= 0xC7)
      || (marker >= 0xC9 && marker <= 0xCB)
      || (marker >= 0xCD && marker <= 0xCF);
    if (isSof && segLen >= 7 && offset + 7 <= buf.length) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      if (width > 0 && height > 0) return { width, height };
      break;
    }
    offset += segLen;
  }
  return { width: null, height: null };
}

function extractWebpDimensions(buf) {
  if (buf.length < 16) return { width: null, height: null };
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X' && buf.length >= 30) {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return width > 0 && height > 0 ? { width, height } : { width: null, height: null };
  }
  if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2F) {
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3FFF) + 1;
    const height = ((bits >> 14) & 0x3FFF) + 1;
    return width > 0 && height > 0 ? { width, height } : { width: null, height: null };
  }
  if (chunk === 'VP8 ' && buf.length >= 30 && buf[23] === 0x9D && buf[24] === 0x01 && buf[25] === 0x2A) {
    const width = buf.readUInt16LE(26) & 0x3FFF;
    const height = buf.readUInt16LE(28) & 0x3FFF;
    return width > 0 && height > 0 ? { width, height } : { width: null, height: null };
  }
  return { width: null, height: null };
}

/**
 * Inspect actual magic-byte headers for supported image/video formats.
 * Supported: PNG, JPEG, WebP, GIF, MP4, MOV (QuickTime), WebM.
 */
function detectMediaMagic(input) {
  const buf = Buffer.isBuffer(input) ? input : (input instanceof Uint8Array ? Buffer.from(input) : null);
  if (!buf || buf.length < 4) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8
    && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47
    && buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A
  ) {
    const dims = extractPngDimensions(buf);
    return { ...ALLOWED_MEDIA_TYPES['image/png'], ...dims };
  }

  // JPEG: FF D8 FF
  if (buf.length >= 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) {
    const dims = extractJpegDimensions(buf);
    return { ...ALLOWED_MEDIA_TYPES['image/jpeg'], ...dims };
  }

  // GIF: GIF87a or GIF89a
  if (buf.length >= 6) {
    const sig = buf.toString('ascii', 0, 6);
    if (sig === 'GIF87a' || sig === 'GIF89a') {
      const dims = extractGifDimensions(buf);
      return { ...ALLOWED_MEDIA_TYPES['image/gif'], ...dims };
    }
  }

  // WebP: RIFF....WEBP
  if (
    buf.length >= 12
    && buf.toString('ascii', 0, 4) === 'RIFF'
    && buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const dims = extractWebpDimensions(buf);
    return { ...ALLOWED_MEDIA_TYPES['image/webp'], ...dims };
  }

  // ISO BMFF (MP4 / QuickTime MOV): [4-byte box size]['ftyp'][4-byte major brand]
  if (buf.length >= 12 && buf.toString('ascii', 4, 8) === 'ftyp') {
    const boxSize = buf.readUInt32BE(0);
    if (boxSize === 0 || (boxSize >= 12 && boxSize <= Math.max(buf.length, 65536))) {
      const majorBrand = buf.toString('ascii', 8, 12);
      if (majorBrand === 'qt  ') {
        return { ...ALLOWED_MEDIA_TYPES['video/quicktime'], width: null, height: null };
      }
      if (!NON_VIDEO_ISOBMFF_BRANDS.has(majorBrand)) {
        if (MP4_MAJOR_BRANDS.has(majorBrand)) {
          return { ...ALLOWED_MEDIA_TYPES['video/mp4'], width: null, height: null };
        }
        // Check compatible brands list starting at offset 16
        const scanEnd = Math.min(buf.length, boxSize || buf.length, 64);
        for (let off = 16; off + 4 <= scanEnd; off += 4) {
          const brand = buf.toString('ascii', off, off + 4);
          if (brand === 'qt  ') {
            return { ...ALLOWED_MEDIA_TYPES['video/quicktime'], width: null, height: null };
          }
          if (MP4_MAJOR_BRANDS.has(brand)) {
            return { ...ALLOWED_MEDIA_TYPES['video/mp4'], width: null, height: null };
          }
        }
      }
    }
  }

  // WebM: EBML header (1A 45 DF A3) with 'webm' doctype marker in header
  if (buf[0] === 0x1A && buf[1] === 0x45 && buf[2] === 0xDF && buf[3] === 0xA3) {
    const headerSlice = buf.subarray(0, Math.min(buf.length, 128));
    if (headerSlice.includes(Buffer.from('webm', 'ascii'))) {
      return { ...ALLOWED_MEDIA_TYPES['video/webm'], width: null, height: null };
    }
  }

  return null;
}

function validateMediaSize(sizeBytes, mediaKind, opts = {}) {
  const maxImageBytes = Number.isInteger(opts.maxImageBytes) && opts.maxImageBytes > 0
    ? opts.maxImageBytes
    : MAX_IMAGE_BYTES;
  const maxVideoBytes = Number.isInteger(opts.maxVideoBytes) && opts.maxVideoBytes > 0
    ? opts.maxVideoBytes
    : MAX_VIDEO_BYTES;

  if (!Number.isInteger(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, status: 400, code: 'EMPTY_FILE', error: 'Media payload must not be empty.' };
  }
  const limitBytes = mediaKind === 'video' ? maxVideoBytes : maxImageBytes;
  if (sizeBytes > limitBytes) {
    const humanLimit = mediaKind === 'video'
      ? `${Math.round((limitBytes / (1024 * 1024 * 1024)) * 100) / 100} GB`
      : `${Math.round((limitBytes / (1024 * 1024)) * 100) / 100} MB`;
    return {
      ok: false,
      status: 413,
      code: 'FILE_TOO_LARGE',
      limitBytes,
      sizeBytes,
      error: `${mediaKind === 'video' ? 'Video' : 'Image'} exceeds the ${humanLimit} size limit.`,
    };
  }
  return { ok: true, limitBytes };
}

function sanitizeFilename(rawFilename, fallbackExt = '.bin') {
  const base = path.basename(String(rawFilename || '').trim());
  const cleaned = base
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return `media${fallbackExt}`;
  }
  return cleaned.slice(0, 200);
}

/**
 * Full media buffer validation:
 * 1. Non-empty check
 * 2. Magic-byte signature detection (rejects HTML/SVG/text/executable spoofed payloads)
 * 3. Filename extension vs magic-byte match (rejects spoofed extensions like fake .png)
 * 4. Declared MIME vs magic-byte match (when supplied and non-generic)
 * 5. Size limits (10 MB image / 1 GB video by default)
 * 6. SHA-256 checksum + image dimensions
 */
function validateMediaBuffer(input, opts = {}) {
  const buf = Buffer.isBuffer(input) ? input : (input instanceof Uint8Array ? Buffer.from(input) : null);
  if (!buf || buf.length === 0) {
    return { ok: false, status: 400, code: 'EMPTY_FILE', error: 'Media payload must not be empty.' };
  }

  const detected = detectMediaMagic(buf);
  if (!detected) {
    return {
      ok: false,
      status: 415,
      code: 'INVALID_MAGIC_BYTES',
      error: 'Unsupported or spoofed media file: magic bytes do not match PNG, JPEG, WebP, GIF, MP4, MOV, or WebM.',
    };
  }

  // Enforce extension parity when filename specifies an extension
  const rawFilename = typeof opts.filename === 'string' ? opts.filename.trim() : '';
  if (rawFilename) {
    const base = path.basename(rawFilename);
    const ext = path.extname(base).toLowerCase();
    if (ext && !detected.extensions.includes(ext)) {
      return {
        ok: false,
        status: 400,
        code: 'SPOOFED_EXTENSION',
        detectedMime: detected.mimeType,
        declaredExt: ext,
        error: `Filename extension "${ext}" does not match actual ${detected.mimeType} file signature.`,
      };
    }
  }

  // Enforce declared MIME parity when supplied (except generic octet-stream)
  const declaredMime = normalizeDeclaredMime(opts.declaredMime);
  if (declaredMime && declaredMime !== 'application/octet-stream' && declaredMime !== detected.mimeType) {
    return {
      ok: false,
      status: 400,
      code: 'MIME_MISMATCH',
      detectedMime: detected.mimeType,
      declaredMime,
      error: `Declared MIME type "${declaredMime}" does not match actual ${detected.mimeType} file signature.`,
    };
  }

  const sizeCheck = validateMediaSize(buf.length, detected.mediaKind, opts);
  if (!sizeCheck.ok) return sizeCheck;

  const safeName = sanitizeFilename(rawFilename || `upload${detected.ext}`, detected.ext);
  const finalFilename = path.extname(safeName) ? safeName : `${safeName}${detected.ext}`;

  return {
    ok: true,
    mimeType: detected.mimeType,
    mediaKind: detected.mediaKind,
    ext: detected.ext,
    filename: finalFilename,
    sizeBytes: buf.length,
    sha256: sha256Hex(buf),
    width: detected.width,
    height: detected.height,
  };
}

function assertSafeObjectKey(objectKey) {
  if (typeof objectKey !== 'string' || !objectKey.trim() || objectKey.length > 256) {
    throw new Error('Invalid media object key.');
  }
  const clean = objectKey.trim();
  if (clean.startsWith('/') || clean.startsWith('\\') || clean.includes('\\') || clean.includes('\0')) {
    throw new Error('Object key contains disallowed path characters.');
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(clean)) {
    throw new Error('Object key contains unsupported characters.');
  }
  const parts = clean.split('/');
  if (parts.some((seg) => !seg || seg === '.' || seg === '..')) {
    throw new Error('Object key contains disallowed path traversal segments.');
  }
  return clean;
}

async function readStreamToBuffer(stream, maxBytes = MAX_VIDEO_BYTES) {
  const chunks = [];
  let total = 0;
  for await (const chunk of stream) {
    const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += b.length;
    if (total > maxBytes) {
      throw new Error(`Stream exceeded maximum allowed size (${maxBytes} bytes).`);
    }
    chunks.push(b);
  }
  return Buffer.concat(chunks, total);
}

// =========================================================================
// Local Disk HMAC-SHA256 Signed URL helpers
// =========================================================================

function clampSignedTtl(ttlSeconds) {
  const n = Number(ttlSeconds);
  if (!Number.isFinite(n)) return DEFAULT_SIGNED_URL_TTL_SECONDS;
  return Math.min(MAX_SIGNED_URL_TTL_SECONDS, Math.max(MIN_SIGNED_URL_TTL_SECONDS, Math.floor(n)));
}

function computeLocalBlobSignature(signingSecret, assetId, expEpochSec, variant = '') {
  const key = String(signingSecret || '');
  if (!key) throw new Error('Media signing secret is required.');
  const payload = variant
    ? `omni-media-v1:${assetId}:${expEpochSec}:${variant}`
    : `omni-media-v1:${assetId}:${expEpochSec}`;
  return crypto.createHmac('sha256', key).update(payload, 'utf8').digest('hex');
}

function signLocalBlobUrl({ assetId, signingSecret, ttlSeconds = DEFAULT_SIGNED_URL_TTL_SECONDS, variant = '', baseUrl = '', now = new Date() }) {
  if (!assetId || typeof assetId !== 'string') throw new Error('assetId is required.');
  const ttl = clampSignedTtl(ttlSeconds);
  const nowSec = Math.floor((now instanceof Date ? now.getTime() : Number(now)) / 1000);
  const exp = nowSec + ttl;
  const cleanVariant = typeof variant === 'string' && variant.trim() ? variant.trim() : '';
  const sig = computeLocalBlobSignature(signingSecret, assetId, exp, cleanVariant);
  const qs = cleanVariant
    ? `variant=${encodeURIComponent(cleanVariant)}&exp=${exp}&sig=${sig}`
    : `exp=${exp}&sig=${sig}`;
  const prefix = typeof baseUrl === 'string' && baseUrl.trim() ? baseUrl.trim().replace(/\/+$/, '') : '';
  const url = `${prefix}/api/media/${encodeURIComponent(assetId)}/blob?${qs}`;
  return {
    url,
    expiresAt: new Date(exp * 1000).toISOString(),
    expiresAtEpoch: exp,
    signature: sig,
    driver: 'local_disk',
  };
}

function verifyLocalBlobSignature(input, { signingSecret, assetId: expectedAssetId, now = new Date() } = {}) {
  let assetId = expectedAssetId || '';
  let exp = '';
  let sig = '';
  let variant = '';

  if (typeof input === 'string') {
    let parsed;
    try {
      parsed = new URL(input, 'http://local.invalid');
    } catch {
      return { valid: false, reason: 'malformed_url' };
    }
    const match = /^\/api\/media\/([^/]+)\/blob$/i.exec(parsed.pathname);
    if (!match) return { valid: false, reason: 'invalid_path' };
    const pathAssetId = decodeURIComponent(match[1]);
    if (assetId && pathAssetId !== assetId) return { valid: false, reason: 'asset_id_mismatch' };
    assetId = pathAssetId;
    exp = parsed.searchParams.get('exp') || '';
    sig = parsed.searchParams.get('sig') || '';
    variant = parsed.searchParams.get('variant') || '';
  } else if (input && typeof input === 'object') {
    assetId = String(input.assetId || expectedAssetId || '');
    exp = input.exp !== undefined && input.exp !== null ? String(input.exp) : '';
    sig = typeof input.sig === 'string' ? input.sig : '';
    variant = typeof input.variant === 'string' ? input.variant : '';
  } else {
    return { valid: false, reason: 'malformed_params' };
  }

  if (!assetId || !/^\d+$/.test(exp) || !/^[0-9a-f]{64}$/i.test(sig)) {
    return { valid: false, reason: 'malformed_params' };
  }

  const expNum = Number(exp);
  const nowSec = Math.floor((now instanceof Date ? now.getTime() : Number(now)) / 1000);
  if (!Number.isSafeInteger(expNum) || expNum <= nowSec) {
    return { valid: false, reason: 'expired', assetId, expiresAtEpoch: expNum };
  }

  const expectedSig = computeLocalBlobSignature(signingSecret, assetId, expNum, variant);
  const a = Buffer.from(sig.toLowerCase(), 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'invalid_signature', assetId };
  }

  return {
    valid: true,
    assetId,
    variant,
    expiresAt: new Date(expNum * 1000).toISOString(),
    expiresAtEpoch: expNum,
  };
}

// =========================================================================
// Driver 1: Local Disk Media Storage Driver ($0 default)
// =========================================================================

class LocalDiskMediaDriver {
  constructor(options = {}) {
    this.driverName = 'local_disk';
    this.label = 'Local Disk';
    this.costTier = '$0';
    this.mediaDir = path.resolve(
      options.mediaDir
      || process.env.MEDIA_STORAGE_DIR
      || path.join(__dirname, '..', 'data', 'media')
    );
    this.signingSecret = String(
      options.signingSecret
      || process.env.MEDIA_SIGNING_SECRET
      || process.env.JWT_SECRET
      || crypto.randomBytes(32).toString('hex')
    );
    this.defaultTtlSeconds = clampSignedTtl(options.defaultTtlSeconds ?? DEFAULT_SIGNED_URL_TTL_SECONDS);
    this.baseUrl = typeof options.baseUrl === 'string' ? options.baseUrl.trim().replace(/\/+$/, '') : '';
  }

  resolvePath(objectKey) {
    const cleanKey = assertSafeObjectKey(objectKey);
    const fullPath = path.resolve(this.mediaDir, cleanKey);
    const rootWithSep = this.mediaDir.endsWith(path.sep) ? this.mediaDir : `${this.mediaDir}${path.sep}`;
    if (!fullPath.startsWith(rootWithSep)) {
      throw new Error('Resolved media path escapes configured media directory.');
    }
    return { cleanKey, fullPath };
  }

  async put(objectKey, dataOrStream, meta = {}) {
    const { cleanKey, fullPath } = this.resolvePath(objectKey);
    await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
    const tmpPath = `${fullPath}.tmp-${crypto.randomBytes(6).toString('hex')}`;

    const hash = crypto.createHash('sha256');
    let sizeBytes = 0;

    try {
      if (Buffer.isBuffer(dataOrStream) || dataOrStream instanceof Uint8Array) {
        const buf = Buffer.isBuffer(dataOrStream) ? dataOrStream : Buffer.from(dataOrStream);
        hash.update(buf);
        sizeBytes = buf.length;
        await fs.promises.writeFile(tmpPath, buf);
      } else if (dataOrStream && typeof dataOrStream[Symbol.asyncIterator] === 'function') {
        const ws = fs.createWriteStream(tmpPath);
        await new Promise((resolve, reject) => {
          let settled = false;
          const fail = (err) => {
            if (settled) return;
            settled = true;
            ws.destroy();
            reject(err);
          };
          ws.on('error', fail);
          ws.on('finish', () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          });
          (async () => {
            try {
              for await (const chunk of dataOrStream) {
                const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
                hash.update(buf);
                sizeBytes += buf.length;
                if (!ws.write(buf)) {
                  await new Promise((r) => ws.once('drain', r));
                }
              }
              ws.end();
            } catch (err) {
              fail(err);
            }
          })();
        });
      } else {
        throw new Error('put() expects a Buffer, Uint8Array, or AsyncIterable stream.');
      }

      await fs.promises.rename(tmpPath, fullPath);
    } catch (err) {
      await fs.promises.unlink(tmpPath).catch(() => {});
      throw err;
    }

    const sha256 = hash.digest('hex');
    return {
      objectKey: cleanKey,
      sizeBytes,
      sha256,
      etag: sha256,
      contentType: meta.contentType || 'application/octet-stream',
      driver: this.driverName,
    };
  }

  async stat(objectKey) {
    const { cleanKey, fullPath } = this.resolvePath(objectKey);
    try {
      const st = await fs.promises.stat(fullPath);
      if (!st.isFile()) return { exists: false, sizeBytes: 0, objectKey: cleanKey };
      return {
        exists: true,
        objectKey: cleanKey,
        sizeBytes: st.size,
        mtimeMs: st.mtimeMs,
        etag: `"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`,
      };
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return { exists: false, sizeBytes: 0, objectKey: cleanKey };
      }
      throw err;
    }
  }

  async getStream(objectKey, range = null) {
    const { cleanKey, fullPath } = this.resolvePath(objectKey);
    const st = await this.stat(cleanKey);
    if (!st.exists) {
      const err = new Error('Media object not found.');
      err.code = 'ENOENT';
      throw err;
    }
    const sizeBytes = st.sizeBytes;
    if (range && typeof range === 'object' && range.start !== undefined) {
      const start = Number(range.start);
      const end = range.end !== undefined ? Number(range.end) : sizeBytes - 1;
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || start >= sizeBytes) {
        const err = new Error('Requested byte range is out of bounds.');
        err.code = 'RANGE_NOT_SATISFIABLE';
        throw err;
      }
      const clampedEnd = Math.min(end, sizeBytes - 1);
      return {
        stream: fs.createReadStream(fullPath, { start, end: clampedEnd }),
        sizeBytes,
        start,
        end: clampedEnd,
        contentLength: clampedEnd - start + 1,
        isPartial: true,
        etag: st.etag,
      };
    }

    return {
      stream: fs.createReadStream(fullPath),
      sizeBytes,
      start: 0,
      end: Math.max(0, sizeBytes - 1),
      contentLength: sizeBytes,
      isPartial: false,
      etag: st.etag,
    };
  }

  signUrl(assetId, opts = {}) {
    return signLocalBlobUrl({
      assetId,
      signingSecret: this.signingSecret,
      ttlSeconds: opts.ttlSeconds ?? this.defaultTtlSeconds,
      variant: opts.variant || '',
      baseUrl: opts.baseUrl !== undefined ? opts.baseUrl : this.baseUrl,
      now: opts.now || new Date(),
    });
  }

  verifySignedUrl(input, opts = {}) {
    return verifyLocalBlobSignature(input, {
      signingSecret: this.signingSecret,
      assetId: opts.assetId,
      now: opts.now || new Date(),
    });
  }

  async delete(objectKey) {
    const { fullPath } = this.resolvePath(objectKey);
    try {
      await fs.promises.unlink(fullPath);
      return { deleted: true };
    } catch (err) {
      if (err && err.code === 'ENOENT') return { deleted: false };
      throw err;
    }
  }

  getPublicConfig() {
    return {
      driver: this.driverName,
      label: this.label,
      cost_tier: this.costTier,
      signed_url_ttl_seconds: this.defaultTtlSeconds,
    };
  }
}

// =========================================================================
// Pure-Node AWS Signature Version 4 (AWS4-HMAC-SHA256)
// =========================================================================

function uriEncodeAws(str, encodeSlash = true) {
  let out = '';
  for (const ch of Buffer.from(String(str ?? ''), 'utf8')) {
    const isUnreserved = (ch >= 0x41 && ch <= 0x5A) // A-Z
      || (ch >= 0x61 && ch <= 0x7A) // a-z
      || (ch >= 0x30 && ch <= 0x39) // 0-9
      || ch === 0x2D || ch === 0x5F || ch === 0x2E || ch === 0x7E; // - _ . ~
    if (isUnreserved || (!encodeSlash && ch === 0x2F)) {
      out += String.fromCharCode(ch);
    } else {
      out += `%${ch.toString(16).toUpperCase().padStart(2, '0')}`;
    }
  }
  return out;
}

function formatAmzDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const iso = d.toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ
  const dateStamp = `${iso.slice(0, 4)}${iso.slice(5, 7)}${iso.slice(8, 10)}`;
  const timeStamp = `${iso.slice(11, 13)}${iso.slice(14, 16)}${iso.slice(17, 19)}`;
  return { dateStamp, amzDate: `${dateStamp}T${timeStamp}Z` };
}

function parseAmzDate(amzDate) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(String(amzDate || ''));
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : new Date(ms);
}

function deriveSigV4SigningKey(secretAccessKey, dateStamp, region, service = 's3') {
  const kDate = hmacSha256(Buffer.from(`AWS4${secretAccessKey}`, 'utf8'), dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, 'aws4_request');
}

function buildCanonicalUri(pathname) {
  if (!pathname || pathname === '/') return '/';
  const segments = pathname.split('/').map((seg) => {
    let decoded = seg;
    try { decoded = decodeURIComponent(seg); } catch { /* keep raw */ }
    return uriEncodeAws(decoded, true);
  });
  return segments.join('/');
}

function buildCanonicalQueryString(entries) {
  const pairs = [];
  for (const [k, v] of entries) {
    pairs.push([uriEncodeAws(k, true), uriEncodeAws(v ?? '', true)]);
  }
  pairs.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : (a[0] < b[0] ? -1 : 1)));
  return pairs.map(([k, v]) => `${k}=${v}`).join('&');
}

function buildCanonicalHeaders(headersObj) {
  const normalized = new Map();
  for (const [rawKey, rawVal] of Object.entries(headersObj || {})) {
    if (rawVal === undefined || rawVal === null) continue;
    const key = String(rawKey).trim().toLowerCase();
    if (!key) continue;
    const val = String(rawVal).trim().replace(/\s+/g, ' ');
    normalized.set(key, val);
  }
  const sortedKeys = [...normalized.keys()].sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${normalized.get(k)}\n`).join('');
  const signedHeaders = sortedKeys.join(';');
  return { canonicalHeaders, signedHeaders, normalized };
}

function signAwsV4Request({
  method,
  url,
  region = 'auto',
  service = 's3',
  accessKeyId,
  secretAccessKey,
  sessionToken = '',
  headers = {},
  body = null,
  payloadHash = null,
  now = new Date(),
}) {
  if (!accessKeyId || !secretAccessKey) {
    throw new Error('AWS SigV4 signing requires accessKeyId and secretAccessKey.');
  }
  const parsed = new URL(url);
  const upperMethod = String(method || 'GET').toUpperCase();
  const { dateStamp, amzDate } = formatAmzDate(now);
  const resolvedPayloadHash = payloadHash
    || (body !== null && body !== undefined ? sha256Hex(body) : EMPTY_SHA256);

  const signingHeaders = {
    ...headers,
    host: parsed.host,
    'x-amz-date': amzDate,
    'x-amz-content-sha256': resolvedPayloadHash,
  };
  if (sessionToken) {
    signingHeaders['x-amz-security-token'] = sessionToken;
  }

  const canonicalUri = buildCanonicalUri(parsed.pathname);
  const canonicalQuery = buildCanonicalQueryString([...parsed.searchParams.entries()]);
  const { canonicalHeaders, signedHeaders } = buildCanonicalHeaders(signingHeaders);

  const canonicalRequest = [
    upperMethod,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    resolvedPayloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = deriveSigV4SigningKey(secretAccessKey, dateStamp, region, service);
  const signature = hmacSha256(signingKey, stringToSign).toString('hex');
  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const requestHeaders = { ...headers };
  requestHeaders['x-amz-date'] = amzDate;
  requestHeaders['x-amz-content-sha256'] = resolvedPayloadHash;
  if (sessionToken) requestHeaders['x-amz-security-token'] = sessionToken;
  requestHeaders.Authorization = authorization;

  return {
    url: parsed.toString(),
    method: upperMethod,
    headers: requestHeaders,
    authorization,
    signature,
    amzDate,
    dateStamp,
    credentialScope,
    signedHeaders,
    payloadHash: resolvedPayloadHash,
    canonicalRequest,
    stringToSign,
  };
}

function presignAwsV4Url({
  method = 'GET',
  url,
  region = 'auto',
  service = 's3',
  accessKeyId,
  secretAccessKey,
  sessionToken = '',
  expiresSeconds = DEFAULT_SIGNED_URL_TTL_SECONDS,
  now = new Date(),
}) {
  if (!accessKeyId || !secretAccessKey) {
    throw new Error('AWS SigV4 presigning requires accessKeyId and secretAccessKey.');
  }
  const parsed = new URL(url);
  const upperMethod = String(method || 'GET').toUpperCase();
  const ttl = clampSignedTtl(expiresSeconds);
  const nowDate = now instanceof Date ? now : new Date(now);
  const { dateStamp, amzDate } = formatAmzDate(nowDate);
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

  const entries = [...parsed.searchParams.entries()]
    .filter(([k]) => !k.toLowerCase().startsWith('x-amz-'));
  entries.push(['X-Amz-Algorithm', 'AWS4-HMAC-SHA256']);
  entries.push(['X-Amz-Credential', `${accessKeyId}/${credentialScope}`]);
  entries.push(['X-Amz-Date', amzDate]);
  entries.push(['X-Amz-Expires', String(ttl)]);
  entries.push(['X-Amz-SignedHeaders', 'host']);
  if (sessionToken) {
    entries.push(['X-Amz-Security-Token', sessionToken]);
  }

  const canonicalUri = buildCanonicalUri(parsed.pathname);
  const canonicalQuery = buildCanonicalQueryString(entries);
  const canonicalHeaders = `host:${parsed.host}\n`;
  const signedHeaders = 'host';

  const canonicalRequest = [
    upperMethod,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = deriveSigV4SigningKey(secretAccessKey, dateStamp, region, service);
  const signature = hmacSha256(signingKey, stringToSign).toString('hex');
  const signedUrl = `${parsed.origin}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
  const expiresAtEpoch = Math.floor(nowDate.getTime() / 1000) + ttl;

  return {
    url: signedUrl,
    signature,
    amzDate,
    dateStamp,
    credentialScope,
    canonicalRequest,
    stringToSign,
    expiresSeconds: ttl,
    expiresAt: new Date(expiresAtEpoch * 1000).toISOString(),
    expiresAtEpoch,
    driver: 's3_r2',
  };
}

function verifyPresignedAwsV4Url(signedUrl, {
  method = 'GET',
  region = 'auto',
  service = 's3',
  accessKeyId,
  secretAccessKey,
  now = new Date(),
} = {}) {
  let parsed;
  try {
    parsed = new URL(signedUrl);
  } catch {
    return { valid: false, reason: 'malformed_url' };
  }
  const algorithm = parsed.searchParams.get('X-Amz-Algorithm');
  const credential = parsed.searchParams.get('X-Amz-Credential');
  const amzDate = parsed.searchParams.get('X-Amz-Date');
  const expiresRaw = parsed.searchParams.get('X-Amz-Expires');
  const signedHeaders = parsed.searchParams.get('X-Amz-SignedHeaders');
  const sig = parsed.searchParams.get('X-Amz-Signature');
  const sessionToken = parsed.searchParams.get('X-Amz-Security-Token') || '';

  if (
    algorithm !== 'AWS4-HMAC-SHA256'
    || !credential || !amzDate || !expiresRaw || !/^\d+$/.test(expiresRaw)
    || signedHeaders !== 'host'
    || !sig || !/^[0-9a-f]{64}$/i.test(sig)
  ) {
    return { valid: false, reason: 'malformed_params' };
  }

  const issuedAt = parseAmzDate(amzDate);
  if (!issuedAt) return { valid: false, reason: 'malformed_date' };

  const ttl = Number(expiresRaw);
  const expiresAtEpoch = Math.floor(issuedAt.getTime() / 1000) + ttl;
  const nowSec = Math.floor((now instanceof Date ? now.getTime() : Number(now)) / 1000);
  if (expiresAtEpoch <= nowSec) {
    return { valid: false, reason: 'expired', expiresAtEpoch };
  }

  const expectedPrefix = `${accessKeyId}/`;
  if (!credential.startsWith(expectedPrefix)) {
    return { valid: false, reason: 'credential_mismatch' };
  }

  const baseUrl = new URL(`${parsed.origin}${parsed.pathname}`);
  for (const [k, v] of parsed.searchParams.entries()) {
    if (!k.toLowerCase().startsWith('x-amz-')) {
      baseUrl.searchParams.append(k, v);
    }
  }
  const recomputed = presignAwsV4Url({
    method,
    url: baseUrl.toString(),
    region,
    service,
    accessKeyId,
    secretAccessKey,
    sessionToken,
    expiresSeconds: ttl,
    now: issuedAt,
  });

  const a = Buffer.from(sig.toLowerCase(), 'hex');
  const b = Buffer.from(recomputed.signature, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'invalid_signature' };
  }

  return {
    valid: true,
    expiresAt: new Date(expiresAtEpoch * 1000).toISOString(),
    expiresAtEpoch,
  };
}

// =========================================================================
// Driver 2: Pure-Node AWS SigV4 Cloudflare R2 / S3 Driver
// =========================================================================

function validateS3Endpoint(rawEndpoint, allowInsecureLocal = false) {
  if (typeof rawEndpoint !== 'string' || !rawEndpoint.trim()) {
    throw new Error('S3/R2 endpoint URL is required.');
  }
  let parsed;
  try {
    parsed = new URL(rawEndpoint.trim());
  } catch {
    throw new Error('S3/R2 endpoint must be a valid URL.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('S3/R2 endpoint must not contain embedded credentials.');
  }
  const isLocalHttp = allowInsecureLocal
    && parsed.protocol === 'http:'
    && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname.toLowerCase());
  if (parsed.protocol !== 'https:' && !isLocalHttp) {
    throw new Error('S3/R2 endpoint must use https://.');
  }
  return parsed.origin;
}

async function responseToNodeReadable(res) {
  if (!res) return Readable.from([]);
  if (res.body && typeof res.body.getReader === 'function') {
    return Readable.fromWeb(res.body);
  }
  if (res.body && typeof res.body[Symbol.asyncIterator] === 'function') {
    return Readable.from(res.body);
  }
  if (Buffer.isBuffer(res.body) || res.body instanceof Uint8Array) {
    return Readable.from([Buffer.from(res.body)]);
  }
  if (typeof res.arrayBuffer === 'function') {
    const ab = await res.arrayBuffer();
    return Readable.from([Buffer.from(ab)]);
  }
  return Readable.from([]);
}

class S3R2MediaDriver {
  constructor(options = {}) {
    this.driverName = 's3_r2';
    this.accountId = String(options.accountId || process.env.R2_ACCOUNT_ID || '').trim();
    this.bucket = String(options.bucket || process.env.R2_BUCKET || process.env.S3_BUCKET || '').trim();
    this.region = String(options.region || process.env.R2_REGION || process.env.S3_REGION || 'auto').trim() || 'auto';
    this.accessKeyId = String(options.accessKeyId || process.env.R2_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID || '').trim();
    this.secretAccessKey = String(options.secretAccessKey || process.env.R2_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY || '').trim();
    this.sessionToken = String(options.sessionToken || process.env.S3_SESSION_TOKEN || '').trim();

    const rawEndpoint = options.endpoint
      || process.env.R2_ENDPOINT
      || process.env.S3_ENDPOINT
      || (this.accountId ? `https://${this.accountId}.r2.cloudflarestorage.com` : '');

    if (!this.bucket || !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(this.bucket)) {
      throw new Error('Valid S3/R2 bucket name is required (lowercase alphanumeric, dots, hyphens).');
    }
    if (!this.accessKeyId || !this.secretAccessKey) {
      throw new Error('S3/R2 accessKeyId and secretAccessKey are required.');
    }

    this.endpointOrigin = validateS3Endpoint(rawEndpoint, Boolean(options.allowInsecureLocalEndpoint));
    this.isR2 = this.endpointOrigin.includes('.r2.cloudflarestorage.com') || this.region === 'auto';
    this.label = options.label || (this.isR2 ? 'Cloudflare R2' : 'S3-Compatible Storage');
    this.costTier = this.isR2 ? '$0 (10 GB free egress)' : 'BYO Object Storage';
    this.publicBaseUrl = typeof (options.publicBaseUrl || process.env.R2_PUBLIC_URL || process.env.S3_PUBLIC_URL) === 'string'
      ? String(options.publicBaseUrl || process.env.R2_PUBLIC_URL || process.env.S3_PUBLIC_URL).trim().replace(/\/+$/, '')
      : '';
    this.defaultTtlSeconds = clampSignedTtl(options.defaultTtlSeconds ?? DEFAULT_SIGNED_URL_TTL_SECONDS);
    this.timeoutMs = Number.isFinite(Number(options.timeoutMs)) ? Math.max(500, Math.min(120000, Number(options.timeoutMs))) : 30000;
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    this.now = typeof options.now === 'function' ? options.now : () => new Date();
  }

  buildObjectUrl(objectKey) {
    const cleanKey = assertSafeObjectKey(objectKey);
    const encodedKey = cleanKey.split('/').map((seg) => uriEncodeAws(seg, true)).join('/');
    return `${this.endpointOrigin}/${uriEncodeAws(this.bucket, true)}/${encodedKey}`;
  }

  _redact(msg) {
    return redactSecrets(msg, [this.secretAccessKey, this.sessionToken]);
  }

  async put(objectKey, dataOrStream, meta = {}) {
    const cleanKey = assertSafeObjectKey(objectKey);
    const buf = Buffer.isBuffer(dataOrStream)
      ? dataOrStream
      : (dataOrStream instanceof Uint8Array
        ? Buffer.from(dataOrStream)
        : await readStreamToBuffer(dataOrStream, meta.maxBytes || MAX_VIDEO_BYTES));

    const contentType = meta.contentType || 'application/octet-stream';
    const sha256 = sha256Hex(buf);
    const url = this.buildObjectUrl(cleanKey);

    const signed = signAwsV4Request({
      method: 'PUT',
      url,
      region: this.region,
      service: 's3',
      accessKeyId: this.accessKeyId,
      secretAccessKey: this.secretAccessKey,
      sessionToken: this.sessionToken,
      headers: {
        'content-type': contentType,
        'content-length': String(buf.length),
      },
      payloadHash: sha256,
      now: this.now(),
    });

    let res;
    try {
      res = await this.fetchImpl(signed.url, {
        method: 'PUT',
        headers: signed.headers,
        body: buf,
        redirect: 'error',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new Error(this._redact(`S3/R2 PUT failed: ${err && err.message ? err.message : 'network error'}`));
    }

    if (!res || !res.ok) {
      const status = res ? res.status : 0;
      const bodyText = res && typeof res.text === 'function' ? await res.text().catch(() => '') : '';
      throw new Error(this._redact(`S3/R2 PUT returned HTTP ${status}${bodyText ? `: ${bodyText.slice(0, 200)}` : ''}`));
    }

    const etag = (res.headers && typeof res.headers.get === 'function' && res.headers.get('etag')) || `"${sha256}"`;
    return {
      objectKey: cleanKey,
      sizeBytes: buf.length,
      sha256,
      etag,
      contentType,
      driver: this.driverName,
    };
  }

  async stat(objectKey) {
    const cleanKey = assertSafeObjectKey(objectKey);
    const url = this.buildObjectUrl(cleanKey);
    const signed = signAwsV4Request({
      method: 'HEAD',
      url,
      region: this.region,
      service: 's3',
      accessKeyId: this.accessKeyId,
      secretAccessKey: this.secretAccessKey,
      sessionToken: this.sessionToken,
      payloadHash: EMPTY_SHA256,
      now: this.now(),
    });

    let res;
    try {
      res = await this.fetchImpl(signed.url, {
        method: 'HEAD',
        headers: signed.headers,
        redirect: 'error',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new Error(this._redact(`S3/R2 HEAD failed: ${err && err.message ? err.message : 'network error'}`));
    }

    if (res && res.status === 404) {
      return { exists: false, sizeBytes: 0, objectKey: cleanKey };
    }
    if (!res || !res.ok) {
      throw new Error(this._redact(`S3/R2 HEAD returned HTTP ${res ? res.status : 0}`));
    }
    const lenRaw = res.headers && typeof res.headers.get === 'function' ? res.headers.get('content-length') : '0';
    return {
      exists: true,
      objectKey: cleanKey,
      sizeBytes: Number(lenRaw) || 0,
      contentType: (res.headers && res.headers.get('content-type')) || 'application/octet-stream',
      etag: (res.headers && res.headers.get('etag')) || null,
    };
  }

  async getStream(objectKey, range = null) {
    const cleanKey = assertSafeObjectKey(objectKey);
    const url = this.buildObjectUrl(cleanKey);
    const reqHeaders = {};
    if (range && typeof range === 'object' && range.start !== undefined) {
      const start = Number(range.start);
      const end = range.end !== undefined ? Number(range.end) : '';
      reqHeaders.range = `bytes=${start}-${end}`;
    }

    const signed = signAwsV4Request({
      method: 'GET',
      url,
      region: this.region,
      service: 's3',
      accessKeyId: this.accessKeyId,
      secretAccessKey: this.secretAccessKey,
      sessionToken: this.sessionToken,
      headers: reqHeaders,
      payloadHash: EMPTY_SHA256,
      now: this.now(),
    });

    let res;
    try {
      res = await this.fetchImpl(signed.url, {
        method: 'GET',
        headers: signed.headers,
        redirect: 'error',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new Error(this._redact(`S3/R2 GET failed: ${err && err.message ? err.message : 'network error'}`));
    }

    if (res && res.status === 404) {
      const err = new Error('Media object not found.');
      err.code = 'ENOENT';
      throw err;
    }
    if (res && res.status === 416) {
      const err = new Error('Requested byte range is out of bounds.');
      err.code = 'RANGE_NOT_SATISFIABLE';
      throw err;
    }
    if (!res || (res.status !== 200 && res.status !== 206)) {
      throw new Error(this._redact(`S3/R2 GET returned HTTP ${res ? res.status : 0}`));
    }

    const stream = await responseToNodeReadable(res);
    const contentLength = Number((res.headers && res.headers.get('content-length')) || 0);
    const contentRange = (res.headers && res.headers.get('content-range')) || '';
    const isPartial = res.status === 206;
    let sizeBytes = contentLength;
    let start = 0;
    let end = Math.max(0, contentLength - 1);

    const crMatch = /^bytes\s+(\d+)-(\d+)\/(\d+|\*)$/i.exec(contentRange);
    if (crMatch) {
      start = Number(crMatch[1]);
      end = Number(crMatch[2]);
      if (crMatch[3] !== '*') sizeBytes = Number(crMatch[3]);
    }

    return {
      stream,
      sizeBytes,
      start,
      end,
      contentLength: contentLength || (end - start + 1),
      contentType: (res.headers && res.headers.get('content-type')) || 'application/octet-stream',
      etag: (res.headers && res.headers.get('etag')) || null,
      isPartial,
    };
  }

  signUrl(objectKey, opts = {}) {
    const cleanKey = assertSafeObjectKey(objectKey);
    const url = this.buildObjectUrl(cleanKey);
    return presignAwsV4Url({
      method: opts.method || 'GET',
      url,
      region: this.region,
      service: 's3',
      accessKeyId: this.accessKeyId,
      secretAccessKey: this.secretAccessKey,
      sessionToken: this.sessionToken,
      expiresSeconds: opts.ttlSeconds ?? this.defaultTtlSeconds,
      now: opts.now || this.now(),
    });
  }

  verifySignedUrl(signedUrl, opts = {}) {
    return verifyPresignedAwsV4Url(signedUrl, {
      method: opts.method || 'GET',
      region: this.region,
      service: 's3',
      accessKeyId: this.accessKeyId,
      secretAccessKey: this.secretAccessKey,
      now: opts.now || this.now(),
    });
  }

  async delete(objectKey) {
    const cleanKey = assertSafeObjectKey(objectKey);
    const url = this.buildObjectUrl(cleanKey);
    const signed = signAwsV4Request({
      method: 'DELETE',
      url,
      region: this.region,
      service: 's3',
      accessKeyId: this.accessKeyId,
      secretAccessKey: this.secretAccessKey,
      sessionToken: this.sessionToken,
      payloadHash: EMPTY_SHA256,
      now: this.now(),
    });

    let res;
    try {
      res = await this.fetchImpl(signed.url, {
        method: 'DELETE',
        headers: signed.headers,
        redirect: 'error',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new Error(this._redact(`S3/R2 DELETE failed: ${err && err.message ? err.message : 'network error'}`));
    }

    if (res && res.status === 404) return { deleted: false };
    if (!res || !res.ok) {
      throw new Error(this._redact(`S3/R2 DELETE returned HTTP ${res ? res.status : 0}`));
    }
    return { deleted: true };
  }

  getPublicConfig() {
    return {
      driver: this.driverName,
      label: this.label,
      cost_tier: this.costTier,
      signed_url_ttl_seconds: this.defaultTtlSeconds,
      bucket: this.bucket,
      region: this.region,
      endpoint_host: new URL(this.endpointOrigin).host,
      public_base_url_configured: Boolean(this.publicBaseUrl),
    };
  }
}

function createMediaStorageDriver(config = {}) {
  const env = config.env || process.env;
  const rawDriver = String(config.driver || env.MEDIA_STORAGE_DRIVER || 'local_disk').trim().toLowerCase();
  if (rawDriver === 's3_r2' || rawDriver === 'r2' || rawDriver === 's3' || rawDriver === 's3_compatible') {
    return new S3R2MediaDriver({
      accountId: config.accountId ?? env.R2_ACCOUNT_ID,
      bucket: config.bucket ?? env.R2_BUCKET ?? env.S3_BUCKET,
      region: config.region ?? env.R2_REGION ?? env.S3_REGION ?? 'auto',
      endpoint: config.endpoint ?? env.R2_ENDPOINT ?? env.S3_ENDPOINT,
      accessKeyId: config.accessKeyId ?? env.R2_ACCESS_KEY_ID ?? env.S3_ACCESS_KEY_ID,
      secretAccessKey: config.secretAccessKey ?? env.R2_SECRET_ACCESS_KEY ?? env.S3_SECRET_ACCESS_KEY,
      sessionToken: config.sessionToken ?? env.S3_SESSION_TOKEN,
      publicBaseUrl: config.publicBaseUrl ?? env.R2_PUBLIC_URL ?? env.S3_PUBLIC_URL,
      defaultTtlSeconds: config.defaultTtlSeconds,
      fetchImpl: config.fetchImpl,
      now: config.now,
      allowInsecureLocalEndpoint: config.allowInsecureLocalEndpoint,
    });
  }
  if (rawDriver !== 'local_disk' && rawDriver !== 'local') {
    throw new Error(`Unsupported media storage driver: "${rawDriver}". Expected "local_disk" or "s3_r2".`);
  }
  return new LocalDiskMediaDriver({
    mediaDir: config.mediaDir ?? env.MEDIA_STORAGE_DIR,
    signingSecret: config.signingSecret ?? env.MEDIA_SIGNING_SECRET ?? env.JWT_SECRET,
    defaultTtlSeconds: config.defaultTtlSeconds,
    baseUrl: config.baseUrl ?? env.MEDIA_PUBLIC_BASE_URL ?? '',
  });
}

module.exports = {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  DEFAULT_SIGNED_URL_TTL_SECONDS,
  ALLOWED_MEDIA_TYPES,
  ALLOWED_MIME_LIST,
  EMPTY_SHA256,
  sha256Hex,
  hmacSha256,
  detectMediaMagic,
  validateMediaSize,
  validateMediaBuffer,
  sanitizeFilename,
  assertSafeObjectKey,
  computeLocalBlobSignature,
  signLocalBlobUrl,
  verifyLocalBlobSignature,
  uriEncodeAws,
  formatAmzDate,
  deriveSigV4SigningKey,
  signAwsV4Request,
  presignAwsV4Url,
  verifyPresignedAwsV4Url,
  LocalDiskMediaDriver,
  S3R2MediaDriver,
  createMediaStorageDriver,
};
