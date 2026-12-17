'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once, EventEmitter } = require('node:events');
const express = require('express');
const sharp = require('sharp');

const { openDb } = require('../src/db');
const { signToken } = require('../src/auth');
const { ensureWorkspace } = require('../src/connect-team');
const {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  DEFAULT_SIGNED_URL_TTL_SECONDS,
  sha256Hex,
  detectMediaMagic,
  validateMediaSize,
  validateMediaBuffer,
  signAwsV4Request,
  presignAwsV4Url,
  verifyPresignedAwsV4Url,
  LocalDiskMediaDriver,
  S3R2MediaDriver,
} = require('../src/media-storage');
const {
  spawnSafeBinary,
  normalizeImage,
  probeVideo,
  normalizeVideo,
  extractVideoThumbnail,
  parseHttpRange,
  searchStockMedia,
} = require('../src/media-processor');
const {
  MEDIA_MIGRATION_SQL,
  ensureMediaSchema,
  createMediaRouter,
} = require('../src/media-routes');

const PUBLIC_DNS = async () => [{ address: '93.184.216.34', family: 4 }];
const PRIVATE_DNS = async () => [{ address: '169.254.169.254', family: 4 }];

// =========================================================================
// Test Fixtures
// =========================================================================

async function makeRealPng(width = 64, height = 48, r = 105, g = 56, b = 220) {
  return sharp({
    create: { width, height, channels: 4, background: { r, g, b, alpha: 1 } },
  }).png().toBuffer();
}

async function makeRealJpeg(width = 80, height = 60) {
  return sharp({
    create: { width, height, channels: 3, background: { r: 24, g: 144, b: 255 } },
  }).jpeg({ quality: 85 }).toBuffer();
}

async function makeRealWebp(width = 40, height = 30) {
  return sharp({
    create: { width, height, channels: 4, background: { r: 16, g: 185, b: 129, alpha: 1 } },
  }).webp({ quality: 80 }).toBuffer();
}

function makeGifBytes(width = 16, height = 12) {
  const buf = Buffer.alloc(14);
  buf.write('GIF89a', 0, 'ascii');
  buf.writeUInt16LE(width, 6);
  buf.writeUInt16LE(height, 8);
  buf[10] = 0x80;
  buf[13] = 0x3B;
  return buf;
}

function makeMp4Bytes(totalSize = 512) {
  const buf = Buffer.alloc(Math.max(32, totalSize));
  buf.writeUInt32BE(24, 0); // ftyp box size
  buf.write('ftyp', 4, 'ascii');
  buf.write('isom', 8, 'ascii');
  buf.writeUInt32BE(512, 12);
  buf.write('isom', 16, 'ascii');
  buf.write('mp41', 20, 'ascii');
  for (let i = 24; i < buf.length; i += 1) {
    buf[i] = i % 251;
  }
  return buf;
}

function makeMovBytes(totalSize = 128) {
  const buf = Buffer.alloc(Math.max(32, totalSize));
  buf.writeUInt32BE(20, 0);
  buf.write('ftyp', 4, 'ascii');
  buf.write('qt  ', 8, 'ascii');
  buf.writeUInt32BE(0, 12);
  buf.write('qt  ', 16, 'ascii');
  return buf;
}

function makeWebmBytes(totalSize = 128) {
  const buf = Buffer.alloc(Math.max(32, totalSize));
  buf[0] = 0x1A;
  buf[1] = 0x45;
  buf[2] = 0xDF;
  buf[3] = 0xA3;
  buf.write('\x42\x82\x84webm', 8, 'latin1');
  return buf;
}

function buildMultipartBody(boundary, fields = {}, filePart = null) {
  const chunks = [];
  for (const [k, v] of Object.entries(fields)) {
    chunks.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`,
      'utf8'
    ));
  }
  if (filePart) {
    chunks.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filePart.filename}"\r\nContent-Type: ${filePart.contentType}\r\n\r\n`,
      'utf8'
    ));
    chunks.push(filePart.buffer);
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  return Buffer.concat(chunks);
}

function createSeededUser(db, jwtSecret, email, name = 'Media User') {
  const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(
    email,
    'scrypt:dummyhash',
    name
  );
  const userId = Number(info.lastInsertRowid);
  const ws = ensureWorkspace(db, userId);
  const token = signToken({ sub: userId, tv: 0 }, jwtSecret);
  return { userId, workspaceId: ws.id, token, auth: { Authorization: `Bearer ${token}` } };
}

async function createMediaTestServer(opts = {}) {
  const db = openDb(':memory:');
  ensureMediaSchema(db);
  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const signingSecret = crypto.randomBytes(32).toString('hex');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-media-test-'));

  let currentNow = opts.initialNow ? new Date(opts.initialNow) : new Date('2026-12-17T15:00:00.000Z');
  const setNow = (d) => { currentNow = d instanceof Date ? d : new Date(d); };
  const nowFn = () => new Date(currentNow.getTime());

  const app = express();
  app.use(express.json({ limit: '12mb' }));
  app.use(createMediaRouter(db, {
    jwtSecret,
    signingSecret,
    mediaDir: tmpDir,
    lookupImpl: PUBLIC_DNS,
    now: nowFn,
    env: opts.env || {},
    ...opts.routerDeps,
  }));

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;

  const cleanup = async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  };

  return { db, app, server, base, tmpDir, jwtSecret, signingSecret, setNow, nowFn, cleanup };
}

async function reqJson(base, method, urlPath, body, headers = {}) {
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, headers: res.headers, text, json };
}

// =========================================================================
// 1. Magic-Byte Sniffing, Spoofed Extension Rejection & Size Limits
// =========================================================================

test('Magic-byte validation accepts all 7 real formats and rejects spoofed extensions/HTML', async () => {
  const png = await makeRealPng(120, 90);
  const jpeg = await makeRealJpeg(80, 60);
  const webp = await makeRealWebp(40, 30);
  const gif = makeGifBytes(32, 24);
  const mp4 = makeMp4Bytes(256);
  const mov = makeMovBytes(128);
  const webm = makeWebmBytes(128);

  const dPng = detectMediaMagic(png);
  assert.equal(dPng.mimeType, 'image/png');
  assert.equal(dPng.width, 120);
  assert.equal(dPng.height, 90);

  const dJpeg = detectMediaMagic(jpeg);
  assert.equal(dJpeg.mimeType, 'image/jpeg');
  assert.equal(dJpeg.width, 80);
  assert.equal(dJpeg.height, 60);

  const dWebp = detectMediaMagic(webp);
  assert.equal(dWebp.mimeType, 'image/webp');
  assert.equal(dWebp.width, 40);
  assert.equal(dWebp.height, 30);

  const dGif = detectMediaMagic(gif);
  assert.equal(dGif.mimeType, 'image/gif');
  assert.equal(dGif.width, 32);
  assert.equal(dGif.height, 24);

  assert.equal(detectMediaMagic(mp4).mimeType, 'video/mp4');
  assert.equal(detectMediaMagic(mov).mimeType, 'video/quicktime');
  assert.equal(detectMediaMagic(webm).mimeType, 'video/webm');

  // Spoofed .png containing <html>
  const htmlSpoof = validateMediaBuffer(Buffer.from('<html><script>alert(1)</script></html>', 'utf8'), {
    filename: 'malicious.png',
    declaredMime: 'image/png',
  });
  assert.equal(htmlSpoof.ok, false);
  assert.equal(htmlSpoof.status, 415);
  assert.equal(htmlSpoof.code, 'INVALID_MAGIC_BYTES');

  // Spoofed SVG disguised as .webp
  const svgSpoof = validateMediaBuffer(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), {
    filename: 'vector.webp',
  });
  assert.equal(svgSpoof.ok, false);
  assert.equal(svgSpoof.code, 'INVALID_MAGIC_BYTES');

  // JPEG bytes disguised with .png extension
  const extSpoof = validateMediaBuffer(jpeg, { filename: 'disguised.png' });
  assert.equal(extSpoof.ok, false);
  assert.equal(extSpoof.status, 400);
  assert.equal(extSpoof.code, 'SPOOFED_EXTENSION');

  // PNG bytes with mismatched declared MIME
  const mimeSpoof = validateMediaBuffer(png, { filename: 'ok.png', declaredMime: 'image/jpeg' });
  assert.equal(mimeSpoof.ok, false);
  assert.equal(mimeSpoof.code, 'MIME_MISMATCH');

  // Size limit enforcement: exact 10 MB image / 1 GB video boundaries
  assert.equal(MAX_IMAGE_BYTES, 10 * 1024 * 1024);
  assert.equal(MAX_VIDEO_BYTES, 1024 * 1024 * 1024);
  assert.equal(validateMediaSize(MAX_IMAGE_BYTES, 'image').ok, true);
  const overImg = validateMediaSize(MAX_IMAGE_BYTES + 1, 'image');
  assert.equal(overImg.ok, false);
  assert.equal(overImg.status, 413);
  assert.equal(overImg.code, 'FILE_TOO_LARGE');

  assert.equal(validateMediaSize(MAX_VIDEO_BYTES, 'video').ok, true);
  const overVid = validateMediaSize(MAX_VIDEO_BYTES + 1, 'video');
  assert.equal(overVid.ok, false);
  assert.equal(overVid.status, 413);
  assert.equal(overVid.code, 'FILE_TOO_LARGE');

  // Empty buffer rejected
  assert.equal(validateMediaBuffer(Buffer.alloc(0), { filename: 'empty.png' }).code, 'EMPTY_FILE');
});

// =========================================================================
// 2. Pure-Node AWS SigV4 Calculation & Cloudflare R2 Driver (Mocked fetchImpl)
// =========================================================================

test('Pure-Node AWS SigV4 matches canonical AWS spec & R2 driver executes signed PUT/GET/HEAD/DELETE/presign', async () => {
  // Official AWS S3 SigV4 GET Object test vector verification
  const awsVector = signAwsV4Request({
    method: 'GET',
    url: 'https://examplebucket.s3.amazonaws.com/test.txt',
    region: 'us-east-1',
    service: 's3',
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    headers: { range: 'bytes=0-9' },
    now: new Date('2013-05-24T00:00:00.000Z'),
  });
  assert.equal(awsVector.amzDate, '20130524T000000Z');
  assert.equal(awsVector.credentialScope, '20130524/us-east-1/s3/aws4_request');
  assert.equal(awsVector.signedHeaders, 'host;range;x-amz-content-sha256;x-amz-date');
  assert.equal(
    awsVector.signature,
    'f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41'
  );

  // Official AWS S3 SigV4 Presigned URL test vector verification
  const presignedVector = presignAwsV4Url({
    method: 'GET',
    url: 'https://examplebucket.s3.amazonaws.com/test.txt',
    region: 'us-east-1',
    service: 's3',
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    expiresSeconds: 86400,
    now: new Date('2013-05-24T00:00:00.000Z'),
  });
  assert.equal(
    presignedVector.signature,
    'aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404'
  );
  assert.equal(
    verifyPresignedAwsV4Url(presignedVector.url, {
      region: 'us-east-1',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      now: new Date('2013-05-24T12:00:00.000Z'),
    }).valid,
    true
  );
  assert.equal(
    verifyPresignedAwsV4Url(presignedVector.url, {
      region: 'us-east-1',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      now: new Date('2013-05-25T00:00:01.000Z'),
    }).reason,
    'expired'
  );
  assert.equal(
    verifyPresignedAwsV4Url(presignedVector.url.replace('test.txt', 'other.txt'), {
      region: 'us-east-1',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      now: new Date('2013-05-24T12:00:00.000Z'),
    }).reason,
    'invalid_signature'
  );

  // Full Cloudflare R2 driver roundtrip with mocked fetchImpl
  const store = new Map();
  const calls = [];
  const r2Secret = 'r2_super_secret_key_do_not_leak_99999';

  const mockR2Fetch = async (url, init = {}) => {
    calls.push({ url, method: init.method, headers: init.headers });
    const parsed = new URL(url);
    const key = parsed.pathname.replace(/^\/omni-media\//, '');
    const auth = init.headers && (init.headers.Authorization || init.headers.authorization);
    assert.ok(auth && auth.startsWith('AWS4-HMAC-SHA256 Credential=r2key123/20261217/auto/s3/aws4_request,'));

    if (init.method === 'PUT') {
      const buf = Buffer.from(init.body);
      assert.equal(init.headers['x-amz-content-sha256'], sha256Hex(buf));
      store.set(key, { buf, contentType: init.headers['content-type'] });
      return new Response('', { status: 200, headers: { etag: `"${sha256Hex(buf)}"` } });
    }
    if (init.method === 'HEAD') {
      const entry = store.get(key);
      if (!entry) return new Response('', { status: 404 });
      return new Response('', {
        status: 200,
        headers: { 'content-length': String(entry.buf.length), 'content-type': entry.contentType },
      });
    }
    if (init.method === 'GET') {
      const entry = store.get(key);
      if (!entry) return new Response('', { status: 404 });
      const range = init.headers && init.headers.range;
      if (range) {
        const m = /^bytes=(\d+)-(\d+)$/.exec(range);
        const s = Number(m[1]);
        const e = Number(m[2]);
        const slice = entry.buf.subarray(s, e + 1);
        return new Response(slice, {
          status: 206,
          headers: {
            'content-type': entry.contentType,
            'content-length': String(slice.length),
            'content-range': `bytes ${s}-${e}/${entry.buf.length}`,
          },
        });
      }
      return new Response(entry.buf, {
        status: 200,
        headers: { 'content-type': entry.contentType, 'content-length': String(entry.buf.length) },
      });
    }
    if (init.method === 'DELETE') {
      if (!store.has(key)) return new Response(null, { status: 404 });
      store.delete(key);
      return new Response(null, { status: 204 });
    }
    return new Response('Method Not Allowed', { status: 405 });
  };

  const fixedNow = () => new Date('2026-12-17T15:00:00.000Z');
  const r2 = new S3R2MediaDriver({
    accountId: 'cfacct12345',
    bucket: 'omni-media',
    region: 'auto',
    accessKeyId: 'r2key123',
    secretAccessKey: r2Secret,
    fetchImpl: mockR2Fetch,
    now: fixedNow,
  });

  assert.equal(r2.driverName, 's3_r2');
  assert.equal(r2.label, 'Cloudflare R2');
  assert.ok(!JSON.stringify(r2.getPublicConfig()).includes(r2Secret));

  const payload = await makeRealPng(32, 32);
  const putRes = await r2.put('ws-1/med_test.png', payload, { contentType: 'image/png' });
  assert.equal(putRes.sizeBytes, payload.length);
  assert.equal(putRes.sha256, sha256Hex(payload));

  const st1 = await r2.stat('ws-1/med_test.png');
  assert.equal(st1.exists, true);
  assert.equal(st1.sizeBytes, payload.length);

  // Ranged GET from R2
  const ranged = await r2.getStream('ws-1/med_test.png', { start: 0, end: 15 });
  assert.equal(ranged.isPartial, true);
  const chunks = [];
  for await (const c of ranged.stream) chunks.push(c);
  assert.deepEqual(Buffer.concat(chunks), payload.subarray(0, 16));

  // Presigned R2 URL
  const signed = r2.signUrl('ws-1/med_test.png', { ttlSeconds: 900 });
  assert.ok(signed.url.startsWith('https://cfacct12345.r2.cloudflarestorage.com/omni-media/ws-1/med_test.png?'));
  assert.ok(signed.url.includes('X-Amz-Algorithm=AWS4-HMAC-SHA256'));
  assert.equal(r2.verifySignedUrl(signed.url, { now: new Date('2026-12-17T15:10:00.000Z') }).valid, true);
  assert.equal(r2.verifySignedUrl(signed.url, { now: new Date('2026-12-17T15:16:00.000Z') }).reason, 'expired');

  // DELETE from R2
  const del = await r2.delete('ws-1/med_test.png');
  assert.equal(del.deleted, true);
  assert.equal((await r2.stat('ws-1/med_test.png')).exists, false);

  // Error redaction: secretAccessKey must never leak in error messages
  const brokenR2 = new S3R2MediaDriver({
    accountId: 'cfacct12345',
    bucket: 'omni-media',
    accessKeyId: 'r2key123',
    secretAccessKey: r2Secret,
    fetchImpl: async () => { throw new Error(`Upstream echoed ${r2Secret}`); },
  });
  await assert.rejects(
    () => brokenR2.put('ws-1/fail.png', payload, { contentType: 'image/png' }),
    (err) => !String(err.message).includes(r2Secret) && String(err.message).includes('[redacted]')
  );

  // Router mounted with S3R2MediaDriver exposes Cloudflare R2 config & presigned URLs
  const r2Env = await createMediaTestServer({
    routerDeps: { driver: r2 },
  });
  try {
    const owner = createSeededUser(r2Env.db, r2Env.jwtSecret, 'r2owner@example.test');
    const cfg = await reqJson(r2Env.base, 'GET', '/api/media/storage-config', undefined, owner.auth);
    assert.equal(cfg.status, 200);
    assert.equal(cfg.json.driver, 's3_r2');
    assert.equal(cfg.json.label, 'Cloudflare R2');
    assert.ok(!cfg.text.includes(r2Secret));

    const up = await reqJson(r2Env.base, 'POST', '/api/media', {
      filename: 'cloud-card.png',
      content_base64: payload.toString('base64'),
    }, owner.auth);
    assert.equal(up.status, 201, up.text);
    assert.equal(up.json.item.storage_driver, 's3_r2');
    assert.ok(up.json.item.url.startsWith('https://cfacct12345.r2.cloudflarestorage.com/omni-media/'));
    assert.ok(up.json.item.url.includes('X-Amz-Signature='));

    const delCloud = await reqJson(r2Env.base, 'DELETE', `/api/media/${up.json.item.id}`, undefined, owner.auth);
    assert.equal(delCloud.status, 200);
    assert.equal(delCloud.json.deleted, true);
  } finally {
    await r2Env.cleanup();
  }
});

// =========================================================================
// 3. Local Disk CRUD, Magic-Byte HTTP Rejections, Size Limits, 15m HMAC Signed URLs & Range 206
// =========================================================================

test('Media Router end-to-end: CRUD, spoof rejection, 413 size limit, 15m HMAC expiry/tamper, HTTP Range 206/416 & tenant isolation', async () => {
  const env = await createMediaTestServer({
    routerDeps: {
      maxImageBytes: 64 * 1024, // 64 KiB cap to verify 413 cleanly in unit test
      maxVideoBytes: 2 * 1024 * 1024,
    },
  });

  try {
    const ownerA = createSeededUser(env.db, env.jwtSecret, 'owner-a@example.test', 'Owner A');
    const ownerB = createSeededUser(env.db, env.jwtSecret, 'owner-b@example.test', 'Owner B');

    // 1. GET /api/media/storage-config
    const cfg = await reqJson(env.base, 'GET', '/api/media/storage-config', undefined, ownerA.auth);
    assert.equal(cfg.status, 200);
    assert.equal(cfg.json.driver, 'local_disk');
    assert.equal(cfg.json.label, 'Local Disk');
    assert.equal(cfg.json.signed_url_ttl_seconds, DEFAULT_SIGNED_URL_TTL_SECONDS);
    assert.equal(cfg.json.capabilities.sharp, true);
    assert.equal(cfg.json.capabilities.range_streaming, true);

    // 2. Reject spoofed .png containing <html> (zero DB rows & zero disk files)
    const spoofRes = await reqJson(env.base, 'POST', '/api/media', {
      filename: 'evil.png',
      mime_type: 'image/png',
      content_base64: Buffer.from('<html><body>pwn</body></html>').toString('base64'),
    }, ownerA.auth);
    assert.equal(spoofRes.status, 415);
    assert.equal(spoofRes.json.code, 'INVALID_MAGIC_BYTES');
    assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM media_assets').get().n, 0);

    // 3. Reject oversized PNG (> 64 KiB configured test limit) with HTTP 413
    const bigPng = await makeRealPng(100, 100);
    const paddedPng = Buffer.concat([bigPng, Buffer.alloc(70 * 1024, 0x00)]);
    const overRes = await reqJson(env.base, 'POST', '/api/media', {
      filename: 'huge.png',
      content_base64: paddedPng.toString('base64'),
    }, ownerA.auth);
    assert.equal(overRes.status, 413);
    assert.equal(overRes.json.code, 'FILE_TOO_LARGE');
    assert.equal(overRes.json.limit_bytes, 64 * 1024);

    // 4. Upload real PNG via JSON data_url -> sharp normalizes + generates thumbnail
    const realPng = await makeRealPng(160, 120);
    const createPng = await reqJson(env.base, 'POST', '/api/media', {
      filename: 'launch-hero.png',
      data_url: `data:image/png;base64,${realPng.toString('base64')}`,
      alt_text: 'Product launch hero banner',
      tags: ['launch', 'hero'],
      source: 'canvas',
    }, ownerA.auth);
    assert.equal(createPng.status, 201, createPng.text);
    const pngItem = createPng.json.item;
    assert.ok(pngItem.id.startsWith('med_'));
    assert.equal(pngItem.mime_type, 'image/png');
    assert.equal(pngItem.media_kind, 'image');
    assert.equal(pngItem.width, 160);
    assert.equal(pngItem.height, 120);
    assert.equal(pngItem.source, 'canvas');
    assert.equal(pngItem.alt_text, 'Product launch hero banner');
    assert.deepEqual(pngItem.tags, ['launch', 'hero']);
    assert.match(pngItem.url, /^\/api\/media\/med_[0-9a-f]+\/blob\?exp=\d+&sig=[0-9a-f]{64}$/);
    assert.ok(pngItem.thumbnail_url && pngItem.thumbnail_url.includes('variant=thumb'));

    // Signed URL works WITHOUT Authorization header
    const blobOk = await fetch(`${env.base}${pngItem.url}`);
    assert.equal(blobOk.status, 200);
    assert.equal(blobOk.headers.get('content-type'), 'image/png');
    assert.equal(blobOk.headers.get('x-content-type-options'), 'nosniff');
    const fetchedPng = Buffer.from(await blobOk.arrayBuffer());
    assert.equal(sha256Hex(fetchedPng), pngItem.sha256);

    // Thumbnail signed URL works too
    const thumbOk = await fetch(`${env.base}${pngItem.thumbnail_url}`);
    assert.equal(thumbOk.status, 200);
    assert.match(thumbOk.headers.get('content-type') || '', /^image\//);

    // Tampered signature -> 403 INVALID_SIGNATURE
    const tamperedSigUrl = pngItem.url.slice(0, -1) + (pngItem.url.endsWith('a') ? 'b' : 'a');
    const tamperRes = await fetch(`${env.base}${tamperedSigUrl}`);
    assert.equal(tamperRes.status, 403);
    assert.equal((await tamperRes.json()).code, 'INVALID_SIGNATURE');

    // Tampered expiration -> 403 INVALID_SIGNATURE
    const parsedSigned = new URL(`${env.base}${pngItem.url}`);
    parsedSigned.searchParams.set('exp', String(Number(parsedSigned.searchParams.get('exp')) + 600));
    const tamperExpRes = await fetch(parsedSigned.toString());
    assert.equal(tamperExpRes.status, 403);
    assert.equal((await tamperExpRes.json()).code, 'INVALID_SIGNATURE');

    // Advance clock +15m 01s -> 403 SIGNED_URL_EXPIRED
    env.setNow('2026-12-17T15:15:01.000Z');
    const expiredRes = await fetch(`${env.base}${pngItem.url}`);
    assert.equal(expiredRes.status, 403);
    assert.equal((await expiredRes.json()).code, 'SIGNED_URL_EXPIRED');

    // Unsigned request without auth -> 401 UNAUTHORIZED
    const unauthBlob = await fetch(`${env.base}/api/media/${pngItem.id}/blob`);
    assert.equal(unauthBlob.status, 401);

    // Cross-tenant isolation: Owner B cannot access, patch, delete, or stream Owner A's asset
    const crossGet = await reqJson(env.base, 'GET', `/api/media/${pngItem.id}`, undefined, ownerB.auth);
    assert.equal(crossGet.status, 403);
    const crossBlob = await fetch(`${env.base}/api/media/${pngItem.id}/blob`, { headers: ownerB.auth });
    assert.equal(crossBlob.status, 403);
    const crossList = await reqJson(env.base, 'GET', '/api/media', undefined, ownerB.auth);
    assert.equal(crossList.status, 200);
    assert.equal(crossList.json.total, 0);

    // Reset clock and test multipart/form-data MP4 upload + HTTP Range 206 / 416 streaming
    env.setNow('2026-12-17T15:00:00.000Z');
    const mp4Buf = makeMp4Bytes(1024);
    const boundary = '----OmniTestBoundary98765';
    const multipartBody = buildMultipartBody(
      boundary,
      { alt_text: 'Demo product reel', tags: 'reel,demo', source: 'upload' },
      { filename: 'demo-reel.mp4', contentType: 'video/mp4', buffer: mp4Buf }
    );
    const mp4Res = await fetch(`${env.base}/api/media`, {
      method: 'POST',
      headers: {
        ...ownerA.auth,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body: multipartBody,
    });
    assert.equal(mp4Res.status, 201);
    const mp4Json = await mp4Res.json();
    const mp4Item = mp4Json.item;
    assert.equal(mp4Item.mime_type, 'video/mp4');
    assert.equal(mp4Item.media_kind, 'video');
    assert.equal(mp4Item.size_bytes, 1024);

    // HTTP Range: bytes=0-63 -> 206 Partial Content
    const range1 = await fetch(`${env.base}${mp4Item.url}`, { headers: { Range: 'bytes=0-63' } });
    assert.equal(range1.status, 206);
    assert.equal(range1.headers.get('accept-ranges'), 'bytes');
    assert.equal(range1.headers.get('content-range'), 'bytes 0-63/1024');
    assert.equal(range1.headers.get('content-length'), '64');
    assert.deepEqual(Buffer.from(await range1.arrayBuffer()), mp4Buf.subarray(0, 64));

    // HTTP Range: bytes=200-299 -> 206 Partial Content
    const range2 = await fetch(`${env.base}${mp4Item.url}`, { headers: { Range: 'bytes=200-299' } });
    assert.equal(range2.status, 206);
    assert.equal(range2.headers.get('content-range'), 'bytes 200-299/1024');
    assert.deepEqual(Buffer.from(await range2.arrayBuffer()), mp4Buf.subarray(200, 300));

    // HTTP Range suffix: bytes=-32 -> last 32 bytes
    const range3 = await fetch(`${env.base}${mp4Item.url}`, { headers: { Range: 'bytes=-32' } });
    assert.equal(range3.status, 206);
    assert.equal(range3.headers.get('content-range'), 'bytes 992-1023/1024');
    assert.deepEqual(Buffer.from(await range3.arrayBuffer()), mp4Buf.subarray(992, 1024));

    // HEAD request returns headers with zero body
    const headRes = await fetch(`${env.base}${mp4Item.url}`, { method: 'HEAD' });
    assert.equal(headRes.status, 200);
    assert.equal(headRes.headers.get('content-length'), '1024');
    assert.equal((await headRes.arrayBuffer()).byteLength, 0);

    // Out-of-bounds Range -> 416 Range Not Satisfiable
    const rangeBad = await fetch(`${env.base}${mp4Item.url}`, { headers: { Range: 'bytes=5000-6000' } });
    assert.equal(rangeBad.status, 416);
    assert.equal(rangeBad.headers.get('content-range'), 'bytes */1024');

    // Upload poster thumbnail for video via POST /api/media/:id/thumbnail
    const posterJpeg = await makeRealJpeg(320, 180);
    const thumbUp = await reqJson(env.base, 'POST', `/api/media/${mp4Item.id}/thumbnail`, {
      filename: 'poster.jpg',
      content_base64: posterJpeg.toString('base64'),
    }, ownerA.auth);
    assert.equal(thumbUp.status, 200, thumbUp.text);
    assert.equal(thumbUp.json.method, 'upload');
    assert.ok(thumbUp.json.thumbnail_url.includes('variant=thumb'));
    const posterFetch = await fetch(`${env.base}${thumbUp.json.thumbnail_url}`);
    assert.equal(posterFetch.status, 200);
    assert.equal(posterFetch.headers.get('content-type'), 'image/jpeg');

    // Search & filter GET /api/media
    const searchVideo = await reqJson(env.base, 'GET', '/api/media?kind=video&q=reel', undefined, ownerA.auth);
    assert.equal(searchVideo.status, 200);
    assert.equal(searchVideo.json.total, 1);
    assert.equal(searchVideo.json.items[0].id, mp4Item.id);

    // PATCH /api/media/:id (alt_text, filename, tags) + reject spoofed extension rename
    const badRename = await reqJson(env.base, 'PATCH', `/api/media/${pngItem.id}`, {
      filename: 'exploit.html',
    }, ownerA.auth);
    assert.equal(badRename.status, 400);
    assert.equal(badRename.json.code, 'SPOOFED_EXTENSION');

    const patched = await reqJson(env.base, 'PATCH', `/api/media/${pngItem.id}`, {
      alt_text: 'Updated accessible alt description',
      filename: 'updated-hero.png',
      tags: ['launch', 'v2'],
    }, ownerA.auth);
    assert.equal(patched.status, 200);
    assert.equal(patched.json.item.alt_text, 'Updated accessible alt description');
    assert.equal(patched.json.item.filename, 'updated-hero.png');
    assert.deepEqual(patched.json.item.tags, ['launch', 'v2']);

    // POST /api/media/:id/sign mints fresh URL
    const freshSign = await reqJson(env.base, 'POST', `/api/media/${pngItem.id}/sign`, { ttl_seconds: 300 }, ownerA.auth);
    assert.equal(freshSign.status, 200);
    assert.ok(freshSign.json.url.includes('/blob?exp='));

    // DELETE /api/media/:id removes DB record AND underlying disk files
    const delRes = await reqJson(env.base, 'DELETE', `/api/media/${pngItem.id}`, undefined, ownerA.auth);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.deleted, true);
    const afterDel = await reqJson(env.base, 'GET', `/api/media/${pngItem.id}`, undefined, ownerA.auth);
    assert.equal(afterDel.status, 404);
    const filesLeft = fs.readdirSync(path.join(env.tmpDir, `ws-${ownerA.workspaceId}`));
    assert.ok(!filesLeft.some((f) => f.startsWith(pngItem.id)), 'Deleted asset blobs must be removed from disk');
  } finally {
    await env.cleanup();
  }
});

// =========================================================================
// 4. Safe FFmpeg/FFprobe Argument Arrays, Graceful Fallback & Path Traversal Guard
// =========================================================================

test('Media processor enforces shell:false arg arrays, handles missing ffmpeg gracefully, and blocks path traversal', async () => {
  // 1. LocalDiskMediaDriver blocks path traversal
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-traversal-'));
  try {
    const disk = new LocalDiskMediaDriver({ mediaDir: tmpDir, signingSecret: 'secret1234567890' });
    assert.throws(() => disk.resolvePath('../escape.png'));
    assert.throws(() => disk.resolvePath('ws-1/../../escape.png'));
    assert.throws(() => disk.resolvePath('/etc/passwd'));
    assert.throws(() => disk.resolvePath('ws-1\\evil.png'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 2. Simulate missing ffmpeg/ffprobe binary (ENOENT) -> graceful fallback without crashing
  const recordedSpawns = [];
  const enoentSpawn = (binary, args, opts) => {
    recordedSpawns.push({ binary, args, opts });
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {};
    process.nextTick(() => {
      const err = new Error(`spawn ${binary} ENOENT`);
      err.code = 'ENOENT';
      child.emit('error', err);
    });
    return child;
  };

  const probeFallback = await probeVideo('/tmp/sample-video.mp4', { spawnImpl: enoentSpawn });
  assert.equal(probeFallback.ok, true);
  assert.equal(probeFallback.probed, false);
  assert.equal(probeFallback.fallback, true);
  assert.equal(probeFallback.ffmpegAvailable, false);
  assert.equal(recordedSpawns[0].opts.shell, false);
  assert.ok(Array.isArray(recordedSpawns[0].args));

  const normFallback = await normalizeVideo('/tmp/in.mp4', '/tmp/out.mp4', { spawnImpl: enoentSpawn });
  assert.equal(normFallback.ok, true);
  assert.equal(normFallback.normalized, false);
  assert.equal(normFallback.fallback, true);
  assert.equal(normFallback.reason, 'ffmpeg_unavailable');
  assert.equal(recordedSpawns[1].opts.shell, false);

  const thumbFallback = await extractVideoThumbnail('/tmp/in.mp4', {
    timestampSeconds: 2.5,
    spawnImpl: enoentSpawn,
  });
  assert.equal(thumbFallback.ok, false);
  assert.equal(thumbFallback.code, 'FFMPEG_UNAVAILABLE');
  assert.equal(recordedSpawns[2].opts.shell, false);
  assert.ok(recordedSpawns[2].args.includes('2.500'));

  // 3. Router returns structured 503 FFMPEG_UNAVAILABLE when server lacks ffmpeg
  const env = await createMediaTestServer({
    routerDeps: { spawnImpl: enoentSpawn },
  });
  try {
    const owner = createSeededUser(env.db, env.jwtSecret, 'nofmpeg@example.test');
    const mp4 = makeMp4Bytes(256);
    const up = await fetch(`${env.base}/api/media?filename=clip.mp4`, {
      method: 'POST',
      headers: { ...owner.auth, 'Content-Type': 'video/mp4' },
      body: mp4,
    });
    assert.equal(up.status, 201);
    const vid = (await up.json()).item;
    assert.equal(vid.status, 'ready'); // graceful fallback metadata allowed upload!

    const extractRes = await reqJson(env.base, 'POST', `/api/media/${vid.id}/thumbnail`, {
      timestamp_seconds: 1.5,
    }, owner.auth);
    assert.equal(extractRes.status, 503);
    assert.equal(extractRes.json.code, 'FFMPEG_UNAVAILABLE');
  } finally {
    await env.cleanup();
  }

  // 4. Image normalization via sharp strips metadata and preserves dimensions
  const realPng = await makeRealPng(100, 80);
  const normImg = await normalizeImage(realPng);
  assert.equal(normImg.normalized, true);
  assert.equal(normImg.exifStripped, true);
  assert.equal(normImg.width, 100);
  assert.equal(normImg.height, 80);

  // 5. parseHttpRange edge cases
  assert.equal(parseHttpRange('bytes=0-9', 100).contentRange, 'bytes 0-9/100');
  assert.equal(parseHttpRange('bytes=90-', 100).contentRange, 'bytes 90-99/100');
  assert.equal(parseHttpRange('bytes=-10', 100).contentRange, 'bytes 90-99/100');
  assert.equal(parseHttpRange('bytes=100-105', 100).valid, false);
  assert.equal(parseHttpRange('bytes=50-20', 100).valid, false);
  assert.equal(parseHttpRange('bytes=0-10, 20-30', 100).valid, false);
  assert.equal(parseHttpRange('items=0-5', 100).valid, false);

  // 6. spawnSafeBinary rejects null bytes
  const nullArg = await spawnSafeBinary('ffmpeg', ['-i', 'bad\0file.mp4']).catch((e) => e);
  assert.ok(nullArg instanceof Error);
});

// =========================================================================
// 5. Stock Media SSRF Protection & BYOK Search (Unsplash, Pexels, Giphy)
// =========================================================================

test('Stock media proxy blocks SSRF overrides/DNS rebinding and supports BYOK Unsplash, Pexels & Giphy', async () => {
  let outboundCalls = 0;
  const trackingFetch = async (url, init = {}) => {
    outboundCalls += 1;
    assert.equal(init.redirect, 'error', 'Stock media proxy must disable redirects to prevent SSRF pivots');
    const parsed = new URL(url);

    if (parsed.hostname === 'api.unsplash.com') {
      assert.equal(init.headers.Authorization, 'Client-ID unsplash_secret_123');
      return new Response(JSON.stringify({
        total: 1,
        results: [{
          id: 'u-1',
          width: 1600,
          height: 1067,
          alt_description: 'Fresh espresso cup',
          urls: { small: 'https://images.unsplash.com/u1-small.jpg', regular: 'https://images.unsplash.com/u1.jpg' },
          user: { name: 'Jane Lens', links: { html: 'https://unsplash.com/@janelens' } },
        }],
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }

    if (parsed.hostname === 'api.pexels.com') {
      assert.equal(init.headers.Authorization, 'pexels_secret_456');
      return new Response(JSON.stringify({
        total_results: 1,
        photos: [{
          id: 90210,
          width: 1920,
          height: 1280,
          alt: 'Minimal desk workspace',
          photographer: 'Alex Frame',
          photographer_url: 'https://www.pexels.com/@alexframe',
          src: { medium: 'https://images.pexels.com/p1-med.jpg', large2x: 'https://images.pexels.com/p1-lg.jpg' },
        }],
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }

    if (parsed.hostname === 'api.giphy.com') {
      assert.equal(parsed.searchParams.get('api_key'), 'giphy_secret_789');
      return new Response(JSON.stringify({
        pagination: { total_count: 1 },
        data: [{
          id: 'g-42',
          title: 'Celebration confetti',
          username: 'partybot',
          url: 'https://giphy.com/gifs/g-42',
          images: {
            original: { url: 'https://media.giphy.com/g42.gif', width: '480', height: '360' },
            fixed_width: { url: 'https://media.giphy.com/g42-200w.gif', width: '200', height: '150' },
          },
        }],
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }

    throw new Error(`Unexpected host ${parsed.hostname}`);
  };

  // SSRF #1: AWS IMDS metadata IP override -> blocked with 0 outbound calls
  const ssrfImds = await searchStockMedia({
    provider: 'unsplash',
    query: 'coffee',
    baseUrlOverride: 'http://169.254.169.254/latest/meta-data/',
    apiKey: 'unsplash_secret_123',
    fetchImpl: trackingFetch,
    lookupImpl: PUBLIC_DNS,
  });
  assert.equal(ssrfImds.ok, false);
  assert.equal(ssrfImds.status, 400);
  assert.equal(ssrfImds.code, 'SSRF_BLOCKED');
  assert.equal(outboundCalls, 0);

  // SSRF #2: Arbitrary external host override -> blocked by pinned allowlist
  const ssrfHost = await searchStockMedia({
    provider: 'pexels',
    query: 'desk',
    baseUrlOverride: 'https://evil.example.com/v1/search',
    apiKey: 'pexels_secret_456',
    fetchImpl: trackingFetch,
    lookupImpl: PUBLIC_DNS,
  });
  assert.equal(ssrfHost.ok, false);
  assert.equal(ssrfHost.code, 'SSRF_BLOCKED');
  assert.equal(outboundCalls, 0);

  // SSRF #3: DNS rebinding to private link-local IP -> blocked with 0 outbound calls
  const ssrfDns = await searchStockMedia({
    provider: 'unsplash',
    query: 'coffee',
    apiKey: 'unsplash_secret_123',
    fetchImpl: trackingFetch,
    lookupImpl: PRIVATE_DNS,
  });
  assert.equal(ssrfDns.ok, false);
  assert.equal(ssrfDns.code, 'SSRF_BLOCKED');
  assert.equal(outboundCalls, 0);

  // Test through Express router (unconfigured + SSRF + configured all 3 providers)
  const env = await createMediaTestServer({
    env: {
      UNSPLASH_ACCESS_KEY: 'unsplash_secret_123',
      PEXELS_API_KEY: 'pexels_secret_456',
      // GIPHY_API_KEY intentionally omitted first
    },
    routerDeps: {
      fetchImpl: trackingFetch,
      lookupImpl: PUBLIC_DNS,
    },
  });

  try {
    const owner = createSeededUser(env.db, env.jwtSecret, 'stock@example.test');

    // Router SSRF block
    const routeSsrf = await reqJson(
      env.base,
      'GET',
      '/api/media/stock?provider=unsplash&q=coffee&base_url=http://127.0.0.1:8080/internal',
      undefined,
      owner.auth
    );
    assert.equal(routeSsrf.status, 400);
    assert.equal(routeSsrf.json.code, 'SSRF_BLOCKED');
    assert.equal(outboundCalls, 0);

    // Unconfigured Giphy returns graceful 200 with setup guidance
    const unconfGiphy = await reqJson(env.base, 'GET', '/api/media/stock?provider=giphy&q=party', undefined, owner.auth);
    assert.equal(unconfGiphy.status, 200);
    assert.equal(unconfGiphy.json.configured, false);
    assert.deepEqual(unconfGiphy.json.items, []);
    assert.equal(unconfGiphy.json.setup.env_var, 'GIPHY_API_KEY');
    assert.equal(outboundCalls, 0);

    // Configured Unsplash
    const unsplashRes = await reqJson(env.base, 'GET', '/api/media/stock?provider=unsplash&q=coffee', undefined, owner.auth);
    assert.equal(unsplashRes.status, 200);
    assert.equal(unsplashRes.json.configured, true);
    assert.equal(unsplashRes.json.items.length, 1);
    assert.equal(unsplashRes.json.items[0].provider, 'unsplash');
    assert.equal(unsplashRes.json.items[0].author_name, 'Jane Lens');

    // Configured Pexels
    const pexelsRes = await reqJson(env.base, 'GET', '/api/media/stock?provider=pexels&q=desk', undefined, owner.auth);
    assert.equal(pexelsRes.status, 200);
    assert.equal(pexelsRes.json.items[0].provider, 'pexels');
    assert.equal(pexelsRes.json.items[0].author_name, 'Alex Frame');

    // Configured Giphy direct search + secret redaction check on failure
    const giphyRes = await searchStockMedia({
      provider: 'giphy',
      query: 'party',
      apiKey: 'giphy_secret_789',
      fetchImpl: trackingFetch,
      lookupImpl: PUBLIC_DNS,
    });
    assert.equal(giphyRes.ok, true);
    assert.equal(giphyRes.items[0].kind, 'gif');
    assert.equal(giphyRes.items[0].mime_type, 'image/gif');
    assert.equal(outboundCalls, 3);

    const failGiphy = await searchStockMedia({
      provider: 'giphy',
      query: 'party',
      apiKey: 'giphy_secret_789',
      fetchImpl: async () => { throw new Error('Connection failed with giphy_secret_789'); },
      lookupImpl: PUBLIC_DNS,
    });
    assert.equal(failGiphy.ok, false);
    assert.ok(!failGiphy.error.includes('giphy_secret_789'));
    assert.ok(failGiphy.error.includes('[redacted]'));
  } finally {
    await env.cleanup();
  }
});

// =========================================================================
// 6. MEDIA_MIGRATION_SQL Idempotency Check
// =========================================================================

test('MEDIA_MIGRATION_SQL is idempotent and ready for integrator fold-in', () => {
  const db = openDb(':memory:');
  try {
    db.exec(MEDIA_MIGRATION_SQL);
    // Executing twice must succeed cleanly (IF NOT EXISTS on table, indexes, trigger)
    db.exec(MEDIA_MIGRATION_SQL);
    const tbl = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='media_assets'").get();
    assert.equal(tbl.name, 'media_assets');
  } finally {
    db.close();
  }
});
