'use strict';

const { isIP } = require('node:net');
const sharp = require('sharp');
const { rollbackIfActive } = require('./sqlite-transactions');

const MAX_ITEMS = 10;
const VERSION = 1;
const MAX_ORIGINAL_BYTES = 512 * 1024;
const MAX_DRAFT_BYTES = 2 * 1024 * 1024;
const MAX_WORKSPACE_BYTES = 32 * 1024 * 1024;
const MAX_ORIGINAL_PIXELS = 12_000_000;
const MAX_ORIGINAL_SIDE = 8192;
const MAX_PARALLEL_DECODES = 2;
const PNG = Buffer.from('89504e470d0a1a0a', 'hex');

function originalBytes(original) {
  const data = original.data_base64;
  if (typeof data !== 'string' || data.length > Math.ceil(MAX_ORIGINAL_BYTES / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return null;
  const bytes = Buffer.from(data, 'base64');
  if (!bytes.length || bytes.length > MAX_ORIGINAL_BYTES || bytes.toString('base64') !== data) return null;
  // Cheap format rejection before invoking the native image decoder.
  if (original.content_type === 'image/png' && bytes.length > 33 &&
      bytes.subarray(0, 8).equals(PNG) && bytes.toString('ascii', 12, 16) === 'IHDR') return bytes;
  if (original.content_type === 'image/jpeg' && bytes.length > 8 &&
      bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 &&
      bytes.at(-2) === 255 && bytes.at(-1) === 217) return bytes;
  return null;
}
async function isDecodableOriginal(bytes, contentType) {
  try {
    const image = sharp(bytes, {
      failOn: 'warning', limitInputPixels: MAX_ORIGINAL_PIXELS, limitInputChannels: 4,
    });
    const { format, width, height, pages } = await image.metadata();
    if (format !== (contentType === 'image/png' ? 'png' : 'jpeg') ||
        !width || !height || width > MAX_ORIGINAL_SIDE || height > MAX_ORIGINAL_SIDE ||
        width * height > MAX_ORIGINAL_PIXELS || (pages || 1) !== 1) return false;
    // metadata() reads headers only; materializing all pixels checks the image data.
    // Never use the decoded output as the original: keep the exact approved bytes.
    await image.raw({ depth: 'uchar' }).toBuffer();
    return true;
  } catch {
    return false;
  }
}

const CONFLICT = 'This post has saved carousel slides. Clear the saved slides before changing its destination or media, moving, deleting, or publishing it.';
const token = /^[a-zA-Z0-9_-]{1,64}$/;
const visible = /[^\s\p{Cf}]/u;
const controls = /[\p{Cc}\p{Cf}]/u;
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exactKeys = (obj, keys) => plain(obj) && Object.keys(obj).length === keys.length && keys.every(key => Object.hasOwn(obj, key));

function referenceUrl(value) {
  // Storage only. Do not fetch, probe, sign, or infer MIME type from the URL.
  // Signed/credentialed URLs and local addresses are not canonical references.
  if (typeof value !== 'string' || value.length > 1200 || !/^https:\/\//i.test(value) || /[\s\\?#]/u.test(value)) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !host.includes('.') || isIP(host) || /\.(?:localhost|local|internal|lan|home|onion)$/i.test(host)) return null;
    return url.href.length <= 1200 ? url.href : null;
  } catch {
    return null;
  }
}

function parseReplacement(body) {
  if (!exactKeys(body, ['version', 'revision', 'items']) || body.version !== VERSION ||
      !Number.isInteger(body.revision) || body.revision < 0 || body.revision >= 2147483647 ||
      !Array.isArray(body.items) || body.items.length === 1 || body.items.length > MAX_ITEMS) return null;
  const ids = new Set();
  const items = [];
  const uploads = new Map();
  let totalBytes = 0;
  for (const item of body.items) {
    if (!plain(item) || typeof item.id !== 'string' ||
        !token.test(item.id) || ids.has(item.id) || !['image', 'video'].includes(item.kind) ||
        typeof item.name !== 'string' || item.name.length > 120 || !visible.test(item.name) ||
        controls.test(item.name)) return null;
    ids.add(item.id);
    const base = { id: item.id, kind: item.kind, name: item.name.trim() };
    if (exactKeys(item, ['id', 'name', 'kind', 'url'])) {
      const url = referenceUrl(item.url);
      if (!url) return null;
      items.push({ ...base, url });
      continue;
    }
    if (!exactKeys(item, ['id', 'name', 'kind', 'original']) || item.kind !== 'image') return null;
    const original = item.original;
    if (!plain(original) || !['image/png', 'image/jpeg'].includes(original.content_type)) return null;
    let size;
    if (exactKeys(original, ['content_type', 'data_base64'])) {
      const bytes = originalBytes(original);
      if (!bytes) return null;
      uploads.set(item.id, bytes);
      size = bytes.length;
    } else if (exactKeys(original, ['content_type', 'size_bytes']) &&
          Number.isInteger(original.size_bytes) && original.size_bytes > 0 && original.size_bytes <= MAX_ORIGINAL_BYTES) {
      size = original.size_bytes;
    } else return null;
    totalBytes += size;
    if (totalBytes > MAX_DRAFT_BYTES) return null;
    items.push({ ...base, original: { content_type: original.content_type, size_bytes: size } });
  }
  return { revision: body.revision, items, uploads, totalBytes };
}

function readReferences(db, postId) {
  const row = db.prepare('SELECT manifest_version, revision, references_json FROM post_carousel_references WHERE post_id = ?').get(postId);
  return { version: row?.manifest_version ?? VERSION, revision: row?.revision ?? 0, items: row ? JSON.parse(row.references_json) : [] };
}

function hasCarouselReferences(db, postId) {
  return Boolean(db.prepare("SELECT 1 FROM post_carousel_references WHERE post_id = ? AND references_json <> '[]'").get(postId));
}

function registerCarouselReferences(app, db, { requireAuth, strictId, unknownQuery, mayEdit, memberRole, reviewVersion }) {
  function access(req, res, write, beforeReject) {
    const id = strictId(req.params.id);
    const post = id && db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    const role = post?.workspace_id && memberRole(db, post.workspace_id, req.userId);
    if (!role || post.post_type !== 'carousel') {
      if (beforeReject) beforeReject();
      res.status(404).json({ error: 'Workspace carousel not found.' });
      return null;
    }
    if (write && !mayEdit(post, role, req.userId)) {
      if (beforeReject) beforeReject();
      res.status(403).json({ error: 'Only a workspace manager or an authorized editor can change these references.' });
      return null;
    }
    return post;
  }

  let activeDecodes = 0;
  const route = '/api/posts/:id/carousel-references';
  app.get(route, requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'These references do not accept query filters.' });
    const post = access(req, res, false);
    if (post) res.set('Cache-Control', 'no-store').json(readReferences(db, post.id));
  });

  app.get(route + '/:itemId/original', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Originals do not accept query filters.' });
    const post = access(req, res, false);
    if (!post) return;
    const row = token.test(req.params.itemId) && db.prepare(
      'SELECT content_type, bytes FROM post_carousel_originals WHERE post_id = ? AND item_id = ?',
    ).get(post.id, req.params.itemId);
    if (!row) return res.status(404).json({ error: 'Carousel original not found.' });
    return res.set({
      'Content-Type': row.content_type,
      'Cache-Control': 'private, no-store',
      'Content-Disposition': 'attachment',
      'X-Content-Type-Options': 'nosniff',
    }).send(Buffer.from(row.bytes));
  });

  app.put(route, requireAuth, (req, res, next) => {
    replace(req, res).catch(next);
  });

  async function replace(req, res) {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'These references do not accept query filters.' });
    const snapshot = access(req, res, true);
    if (!snapshot) return;
    if (!['draft', 'review'].includes(snapshot.status)) {
      return res.status(409).json({ error: 'Only team drafts and reviews can store carousel references.' });
    }
    const input = parseReplacement(req.body);
    if (!input) {
      return res.status(400).json({ error: 'Provide version 1, the current revision, and either no slides or 2–10 unique slides with stable HTTPS links or PNG/JPEG originals (512 KiB each, 2 MiB total).' });
    }
    if (input.uploads.size) {
      const revision = readReferences(db, snapshot.id).revision;
      if (input.revision !== revision) {
        return res.status(409).json({ error: 'The carousel changed. Reload its references before replacing them.', revision });
      }
      if (activeDecodes >= MAX_PARALLEL_DECODES) {
        return res.set('Retry-After', '1').status(503).json({ error: 'Image checking is busy. Try saving again in a moment.' });
      }
      activeDecodes++;
      try {
        for (const item of input.items) {
          const bytes = input.uploads.get(item.id);
          if (bytes && !(await isDecodableOriginal(bytes, item.original.content_type))) {
            return res.status(400).json({
              error: 'An original must be a readable PNG or JPEG, no more than 12 megapixels and 8,192 pixels on either side.',
              item_id: item.id,
            });
          }
        }
      } finally {
        activeDecodes--;
      }
    }
    // Never await the decoder inside the SQLite write transaction. After decoding,
    // recheck phase, permission, and revision under the lock before storing bytes.
    db.exec('BEGIN IMMEDIATE');
    let updated, reviewReceipt;
    try {
      const post = access(req, res, true, () => rollbackIfActive(db));
      if (!post) return;
      if (!['draft', 'review'].includes(post.status)) {
        rollbackIfActive(db);
        return res.status(409).json({ error: 'Only team drafts and reviews can store carousel references.' });
      }
      const current = readReferences(db, post.id);
      if (input.revision !== current.revision) {
        rollbackIfActive(db);
        return res.status(409).json({ error: 'The carousel changed. Reload its references before replacing them.', revision: current.revision });
      }
      const previous = new Map(db.prepare(`SELECT item_id, content_type, length(bytes) AS size_bytes
        FROM post_carousel_originals WHERE post_id = ?`).all(post.id).map(row => [row.item_id, row]));
      const originalIds = new Set();
      for (const item of input.items) {
        if (!item.original) continue;
        originalIds.add(item.id);
        if (input.uploads.has(item.id)) continue;
        const prior = previous.get(item.id);
        if (!prior || prior.content_type !== item.original.content_type || prior.size_bytes !== item.original.size_bytes) {
          rollbackIfActive(db);
          return res.status(400).json({ error: 'An existing original must match the same saved slide. Reload the carousel before saving.' });
        }
      }
      if (input.totalBytes) {
        const other = db.prepare(`SELECT COALESCE(SUM(length(o.bytes)),0) AS n
          FROM post_carousel_originals o JOIN posts p ON p.id = o.post_id WHERE p.workspace_id = ? AND p.id <> ?`)
          .get(post.workspace_id, post.id).n;
        const before = Array.from(previous.values()).reduce((sum, row) => sum + row.size_bytes, 0);
        if (input.totalBytes > before && other + input.totalBytes > MAX_WORKSPACE_BYTES) {
          rollbackIfActive(db);
          return res.status(413).json({ error: 'Saved carousel originals have reached the 32 MiB workspace limit.' });
        }
      }
      const canDecide = post.status === 'review' && ['admin','owner'].includes(memberRole(db,post.workspace_id,req.userId));
      const previousReview = canDecide && typeof reviewVersion === 'function' ? reviewVersion(post) : null;
      updated = { version: VERSION, revision: current.revision + 1, items: input.items };
      db.prepare(`INSERT INTO post_carousel_references (post_id, revision, references_json) VALUES (?, ?, ?)
        ON CONFLICT(post_id) DO UPDATE SET revision = excluded.revision, references_json = excluded.references_json`)
        .run(post.id, updated.revision, JSON.stringify(updated.items));
      const putOriginal = db.prepare(`INSERT INTO post_carousel_originals (post_id, item_id, content_type, bytes)
        VALUES (?, ?, ?, ?) ON CONFLICT(post_id, item_id) DO UPDATE
        SET content_type = excluded.content_type, bytes = excluded.bytes`);
      const deleteOriginal = db.prepare('DELETE FROM post_carousel_originals WHERE post_id = ? AND item_id = ?');
      for (const item of input.items) {
        if (input.uploads.has(item.id)) putOriginal.run(post.id, item.id, item.original.content_type, input.uploads.get(item.id));
      }
      for (const priorId of previous.keys()) {
        if (!originalIds.has(priorId)) deleteOriginal.run(post.id, priorId);
      }
      if (previousReview) reviewReceipt = { post_id:post.id, workspace_id:post.workspace_id,
        previous:previousReview, current:reviewVersion(post) };
      db.exec('COMMIT');
    } catch (error) {
      rollbackIfActive(db);
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(reviewReceipt ? { ...updated, review_receipt:reviewReceipt } : updated);
  }
}

module.exports = { registerCarouselReferences, hasCarouselReferences, CONFLICT };
