'use strict';

/* What the pages may say about a post: does it go out on its own, and if not, the one step that is missing. */
const autoPublish = require('./channels/auto-publish');
const { memberRole } = require('./connect-team');

const POST_FIELDS = ['platform', 'account', 'text', 'comment', 'media', 'media_files', 'post_type', 'platform_meta', 'variants', 'youtube_title', 'thread_items', 'thread_delay_minutes', 'alt_texts', 'date', 'time', 'timezone'];

function registerAutoPublish(app, db, { requireAuth, state, normPlatform }) {
  const bad = (res, error) => res.status(400).json({ error });
  const id = (v) => (/^[1-9]\d{0,9}$/.test(String(v ?? '')) ? Number(v) : 0);

  // Every connected account of one workspace, and every Ready post the person may see.
  app.get('/api/auto-publish', requireAuth, (req, res) => {
    if (Object.keys(req.query).some((k) => k !== 'workspace_id')) return bad(res, 'Unknown filter.');
    const ws = req.query.workspace_id === undefined ? 0 : id(req.query.workspace_id);
    if (req.query.workspace_id !== undefined && (!ws || !memberRole(db, ws, req.userId))) return res.status(404).json({ error: 'Workspace not found' });
    const where = ws ? 'c.workspace_id = ?' : "c.workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active')";
    const accounts = db.prepare(`SELECT c.* FROM social_connections c WHERE ${where} AND c.status IN ('connected','reconnect_needed') ORDER BY c.platform, c.id LIMIT 1000`).all(ws || req.userId)
      .map((c) => ({ connection_id: c.id, workspace_id: c.workspace_id, platform: c.platform, account: c.handle, ...autoPublish.accountState(db, c, state()) }));
    const rows = db.prepare(`SELECT p.* FROM posts p WHERE p.status = 'ready' AND ((p.user_id = ? AND p.workspace_id IS NULL)
      OR p.workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active')) ORDER BY p.date DESC, p.id DESC LIMIT 500`).all(req.userId, req.userId);
    res.json({ auto_publish_schema: 1, accounts, posts: Object.fromEntries(rows.map((p) => [p.id, autoPublish.postState(db, p, state())])) });
  });

  // The same question for a post that is still being written. Nothing is saved.
  app.post('/api/auto-publish/check', requireAuth, (req, res) => {
    const b = req.body;
    if (!b || typeof b !== 'object' || Array.isArray(b) || Object.keys(b).some((k) => k !== 'workspace_id' && !POST_FIELDS.includes(k))) return bad(res, 'Unknown field.');
    const platform = normPlatform(b.platform), ws = b.workspace_id === undefined || b.workspace_id === null ? null : id(b.workspace_id);
    if (!platform) return bad(res, 'Choose a platform.');
    if (ws === 0 || (ws && !memberRole(db, ws, req.userId))) return res.status(404).json({ error: 'Workspace not found' });
    const files = autoPublish.cleanMediaFiles(b.media_files);
    if (files.error) return bad(res, files.error);
    const text = (v) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : JSON.stringify(v));
    const post = { id: 0, user_id: req.userId, status: 'ready' };
    for (const f of POST_FIELDS) post[f] = text(b[f]);
    Object.assign(post, { platform, workspace_id: ws, media_files: files.value, thread_delay_minutes: Number(b.thread_delay_minutes) || 0 });
    res.json(autoPublish.postState(db, post, state()));
  });
}

module.exports = { registerAutoPublish };
