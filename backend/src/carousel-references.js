'use strict';

const { isIP } = require('node:net');

const MAX_ITEMS = 10;
const VERSION = 1;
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
  for (const item of body.items) {
    if (!exactKeys(item, ['id', 'name', 'kind', 'url']) || typeof item.id !== 'string' ||
        !token.test(item.id) || ids.has(item.id) || !['image', 'video'].includes(item.kind) ||
        typeof item.name !== 'string' || item.name.length > 120 || !visible.test(item.name) ||
        controls.test(item.name)) return null;
    const url = referenceUrl(item.url);
    if (!url) return null;
    ids.add(item.id);
    items.push({ id: item.id, kind: item.kind, name: item.name.trim(), url });
  }
  return { revision: body.revision, items };
}

function readReferences(db, postId) {
  const row = db.prepare('SELECT manifest_version, revision, references_json FROM post_carousel_references WHERE post_id = ?').get(postId);
  return { version: row?.manifest_version ?? VERSION, revision: row?.revision ?? 0, items: row ? JSON.parse(row.references_json) : [] };
}

function hasCarouselReferences(db, postId) {
  return Boolean(db.prepare("SELECT 1 FROM post_carousel_references WHERE post_id = ? AND references_json <> '[]'").get(postId));
}

function registerCarouselReferences(app, db, { requireAuth, strictId, unknownQuery, mayEdit, memberRole }) {
  function access(req, res, write) {
    const id = strictId(req.params.id);
    const post = id && db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    const role = post?.workspace_id && memberRole(db, post.workspace_id, req.userId);
    if (!role || post.post_type !== 'carousel') {
      res.status(404).json({ error: 'Workspace carousel not found.' });
      return null;
    }
    if (write && !mayEdit(post, role, req.userId)) {
      res.status(403).json({ error: 'Only a workspace manager or an authorized editor can change these references.' });
      return null;
    }
    return post;
  }

  const route = '/api/posts/:id/carousel-references';
  app.get(route, requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'These references do not accept query filters.' });
    const post = access(req, res, false);
    if (post) res.set('Cache-Control', 'no-store').json(readReferences(db, post.id));
  });

  app.put(route, requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'These references do not accept query filters.' });
    // Serialize any other writer before verifying access, phase, and revision.
    db.exec('BEGIN IMMEDIATE');
    let updated;
    try {
      const post = access(req, res, true);
      if (!post) { db.exec('ROLLBACK'); return; }
      if (!['draft', 'review'].includes(post.status)) {
        db.exec('ROLLBACK');
        return res.status(409).json({ error: 'Only team drafts and reviews can store carousel references.' });
      }
      const input = parseReplacement(req.body);
      if (!input) {
        db.exec('ROLLBACK');
        return res.status(400).json({ error: 'Provide version 1, the current revision, and either no slides or 2–10 unique slides with stable HTTPS references.' });
      }
      const current = readReferences(db, post.id);
      if (input.revision !== current.revision) {
        db.exec('ROLLBACK');
        return res.status(409).json({ error: 'The carousel changed. Reload its references before replacing them.', revision: current.revision });
      }
      updated = { version: VERSION, revision: current.revision + 1, items: input.items };
      db.prepare(`INSERT INTO post_carousel_references (post_id, revision, references_json) VALUES (?, ?, ?)
        ON CONFLICT(post_id) DO UPDATE SET revision = excluded.revision, references_json = excluded.references_json`)
        .run(post.id, updated.revision, JSON.stringify(updated.items));
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(updated);
  });
}

module.exports = { registerCarouselReferences, hasCarouselReferences, CONFLICT };
