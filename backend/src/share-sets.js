'use strict';
/* One link for a client to approve many posts: a week, a month or any choice.
   A set holds the ids of the posts. What the client sees is always the post as it is now. Every answer keeps a
   fingerprint of the version it was about, so a post that changed after an answer asks again.
   The token and the password are stored as hashes only. A wrong password never tells more than "wrong password". */
const crypto = require('node:crypto');
const { rollbackIfActive } = require('./sqlite-transactions');
const { hashPasswordAsync, verifyPasswordAsync } = require('./auth');

const MAX_POSTS = 100;
const MAX_ACTIVE = 200;
const MAX_ANSWERS = 2000;
const WINDOW_MS = 15 * 60 * 1000;
const WRONG_PER_PERSON = 5;
const WRONG_PER_LINK = 30;
const ENDED = 'This link no longer works, request a new link';

const plainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const list = (v) => { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const letters = (t) => (Intl.Segmenter ? [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(t)].length : [...t].length);

const short = (t, n) => { const all = Intl.Segmenter ? [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(t)].map((x) => x.segment) : [...t]; return all.length > n ? all.slice(0, n - 1).join('').trimEnd() + '\u2026' : t; };

/* Links of a workspace that goes away, or of a person who leaves it, stop working. */
function closeShareSets(db, workspaceId, userId = null) {
  db.prepare(`UPDATE share_sets SET revoked = 1 WHERE review_scope = ?${userId ? ' AND user_id = ?' : ''}`)
    .run(`w:${workspaceId}`, ...(userId ? [userId] : []));
}

function registerShareSets(app, db, o) {
  const { requireAuth, strictId, unknownBody, unknownQuery, badChars, hasVisible, memberRole, rateLimit, shareKey, tokenKey,
    tokenHash, expiryIso, nowIso, reviewScopeFor, reviewAccessWhere, reviewAccessArgs, reviewBinding, captionBinding, reviewCarousel, sharePostView,
    shareBrand, mayChangePost, readyCheck, pendingDelivery, isDue, today, bumpSync, audit, signFile } = o;

  const bindingOf = (p, base = reviewBinding) => crypto.createHash('sha256')
    .update(base(p) + JSON.stringify(list(p.media_files).map((f) => [f.kind, f.asset_id || f.name || '']))).digest('hex');
  // Answers from before options counted stay valid when the post was not saved since then.
  const upgrade = db.prepare('UPDATE share_set_answers SET binding = ? WHERE id = ?');
  for (const row of db.prepare(`SELECT a.id AS answer_id, a.binding, p.*, ${reviewCarousel} FROM share_set_answers a JOIN posts p ON p.id = a.post_id
      LEFT JOIN post_carousel_references cr ON cr.post_id = p.id WHERE julianday(p.updated_at) < julianday(a.created_at)`).all()) {
    if (row.binding === bindingOf(row, captionBinding) && row.binding !== bindingOf(row)) upgrade.run(bindingOf(row), row.answer_id);
  }
  const versionOf = (p) => bindingOf(p).slice(0, 24);
  const postsOf = (set) => db.prepare(`SELECT p.*, ${reviewCarousel} FROM share_set_posts x JOIN posts p ON p.id = x.post_id
      LEFT JOIN post_carousel_references cr ON cr.post_id = p.id
      WHERE x.set_id = ? AND p.youtube_title IS NULL AND p.team_video_asset_id IS NULL
      ORDER BY CASE WHEN COALESCE(p.date, '') = '' THEN 1 ELSE 0 END, p.date, p.time, p.id`).all(set.id)
    .filter((p) => reviewScopeFor(p) === set.review_scope);
  const answersOf = (set) => {
    const last = new Map();
    for (const a of db.prepare('SELECT * FROM share_set_answers WHERE set_id = ? ORDER BY id').all(set.id)) last.set(a.post_id, a);
    return last;
  };
  /* waiting: no answer yet. changed: the post is not the one the answer was about. */
  const stateOf = (post, answer) => (!answer ? (post.status === 'posted' ? 'posted' : 'waiting')
    : answer.binding !== bindingOf(post) ? (post.status === 'posted' ? 'posted' : 'changed')
      : answer.decision === 'approve' ? 'approved' : 'changes');

  const pictures = (post) => list(post.media_files).slice(0, 35).map((f) => {
    const row = f.asset_id ? db.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").get(f.asset_id) : null;
    const mine = row && (post.workspace_id ? row.workspace_id === post.workspace_id
      : db.prepare('SELECT 1 FROM workspaces WHERE id = ? AND owner_id = ?').get(row.workspace_id, post.user_id));
    return { kind: f.kind === 'video' ? 'video' : 'image', name: String(f.name || ''), alt: String(f.alt || ''),
      url: mine ? signFile(row, '') : null, poster: mine && row.thumbnail_key ? signFile(row, 'thumb') : null };
  });
  const publicPost = (post, answer) => {
    const state = stateOf(post, answer);
    return { id: post.id, ...sharePostView(post), files: pictures(post), version: versionOf(post), state,
      request: state === 'changes' ? answer.body : '', due_now: Boolean(post.date && isDue(post)),
      ...(post.workspace_id && post.post_type === 'carousel' ? { carousel_slides_private: true } : {}) };
  };
  const countOf = (rows) => rows.reduce((n, r) => { n[r.state]++; return n; }, { waiting: 0, approved: 0, changes: 0, changed: 0, posted: 0 });

  const setView = (set) => {
    const last = answersOf(set);
    const posts = postsOf(set).map((p) => { const a = last.get(p.id); return { id: p.id, platform: p.platform, account: p.account, date: p.date, state: stateOf(p, a), ...(a ? { note: a.body, by: a.name, at: a.created_at } : {}) }; });
    return { id: set.id, name: set.name, workspace_id: set.review_scope.startsWith('w:') ? Number(set.review_scope.slice(2)) : null,
      created_at: set.created_at, expires_at: set.expires_at, revoked: Boolean(set.revoked), has_password: Boolean(set.password_hash),
      total: posts.length, counts: countOf(posts), posts, last_answer_at: [...last.values()].reduce((m, a) => (a.created_at > m ? a.created_at : m), '') || null };
  };

  /* ---------- the person who sends the link ---------- */
  app.use('/api/share-sets', (req, res, next) => (req.method === 'POST' ? rateLimit('share-sets-write', 60, WINDOW_MS, tokenKey)(req, res, next) : next()));

  app.post('/api/share-sets', requireAuth, async (req, res, next) => {
    try {
      const b = req.body;
      if (unknownQuery(req, []) || !plainObject(b) || unknownBody(b, ['name', 'days', 'password', 'post_ids', 'brand'])) return res.status(400).json({ error: 'Use name, days, password, post_ids and brand for this link.' });
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      if (!name || !hasVisible(name) || name.length > 400 || letters(name) > 80 || badChars(name) || /[\r\n\t]/.test(name)) return res.status(400).json({ error: 'Give the link a name of up to 80 characters.' });
      const days = b.days === undefined ? 14 : b.days;
      if (!Number.isInteger(days) || days < 1 || days > 90) return res.status(400).json({ error: 'days must be a whole number from 1 to 90' });
      const password = b.password === undefined || b.password === null ? '' : b.password;
      if (typeof password !== 'string' || (password && (password.length < 4 || password.length > 100 || badChars(password)))) return res.status(400).json({ error: 'A password has 4 to 100 characters.' });
      const brand = b.brand === undefined ? null : shareBrand(b.brand);
      if (b.brand !== undefined && !brand) return res.status(400).json({ error: 'brand can hold a name, a colour like #1f3a5f, and light and dark logos as small PNG pictures.' });
      const ids = Array.isArray(b.post_ids) ? [...new Set(b.post_ids)] : [];
      if (!ids.length || ids.length > MAX_POSTS || !ids.every((id) => Number.isSafeInteger(id) && id > 0)) return res.status(400).json({ error: `Choose 1 to ${MAX_POSTS} posts.` });

      const posts = ids.map((id) => db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
      for (const [i, post] of posts.entries()) {
        const role = post && post.workspace_id ? memberRole(db, post.workspace_id, req.userId) : null;
        if (!post || (post.workspace_id ? !role : post.user_id !== req.userId)) return res.status(404).json({ error: 'Post not found', post_id: ids[i] });
        if (post.workspace_id && (role === 'viewer' || (role === 'editor' && post.author_id !== req.userId && post.user_id !== req.userId))) return res.status(403).json({ error: 'You do not have permission to share this post', post_id: post.id });
        if (post.youtube_title || post.team_video_asset_id) return res.status(409).json({ code: 'not_shareable', error: 'A client link cannot show a post with its own YouTube title or a team video yet. Leave it out.', post_id: post.id });
      }
      const scope = reviewScopeFor(posts[0]);
      if (posts.some((p) => reviewScopeFor(p) !== scope)) return res.status(409).json({ code: 'mixed_places', error: 'One link can hold posts of one team only. Make a second link for the others.' });
      const secret = password ? await hashPasswordAsync(password) : null;
      const raw = crypto.randomBytes(32).toString('base64url'), expires = expiryIso(days * 24 * 60);
      let id;
      db.exec('BEGIN IMMEDIATE');
      try {
        if (db.prepare('SELECT COUNT(*) c FROM share_sets WHERE user_id = ? AND revoked = 0 AND expires_at > ?').get(req.userId, nowIso()).c >= MAX_ACTIVE) {
          rollbackIfActive(db);
          return res.status(429).json({ error: `You have ${MAX_ACTIVE} open links. Close an old one first.` });
        }
        id = Number(db.prepare('INSERT INTO share_sets (user_id, review_scope, name, token_hash, password_hash, brand, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run(req.userId, scope, name, tokenHash(raw), secret, brand, expires, nowIso()).lastInsertRowid);
        const add = db.prepare('INSERT INTO share_set_posts (set_id, post_id) SELECT ?, id FROM posts WHERE id = ?');
        for (const p of ids) add.run(id, p);
        if (posts[0].workspace_id) audit(db, posts[0].workspace_id, req.userId, 'post.shared', `${ids.length} posts`, name);
        db.exec('COMMIT');
      } catch (e) { rollbackIfActive(db); throw e; }
      return res.set('Cache-Control', 'no-store').status(201).json({ id, token: raw, expires_at: expires, total: ids.length, has_password: Boolean(secret) });
    } catch (e) { return next(e); }
  });

  app.get('/api/share-sets', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' });
    const rows = db.prepare(`SELECT s.* FROM share_sets s WHERE (${reviewAccessWhere}) ORDER BY s.id DESC LIMIT 100`).all(...reviewAccessArgs(req.userId));
    return res.set('Cache-Control', 'no-store').json({ share_sets: rows.map(setView) });
  });

  app.delete('/api/share-sets/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, []) || unknownBody(req.body, [])) return res.status(400).json({ error: 'Query/body contains an unknown field' });
    const id = strictId(req.params.id);
    const done = id ? db.prepare(`UPDATE share_sets AS s SET revoked = 1 WHERE s.id = ? AND s.revoked = 0 AND (${reviewAccessWhere})`).run(id, ...reviewAccessArgs(req.userId)) : { changes: 0 };
    if (!done.changes) return res.status(404).json({ error: 'Share link not found.' });
    return res.json({ ok: true, revoked: true });
  });

  /* ---------- the client ---------- */
  app.use('/api/share-set', rateLimit('share-set', 120, WINDOW_MS, shareKey));
  app.use('/api/share-set', rateLimit('share-set-ip', 600, WINDOW_MS));

  const findSet = (raw) => {
    const token = String(raw || '').trim();
    if (!token || token.length > 200) return null;
    const set = db.prepare('SELECT * FROM share_sets WHERE token_hash = ?').get(tokenHash(token));
    return set && !set.revoked && set.expires_at > nowIso() ? set : null;
  };
  /* A try is counted before the password is checked, so many tries at once do not slip through. */
  async function passwordOk(req, res, set) {
    if (!set.password_hash) return true;
    const given = req.body.password;
    if (given === undefined || given === '') { res.status(401).json({ code: 'password_needed', error: 'This link has a password.' }); return false; }
    const keys = [[`share-set-wrong:${set.id}:${req.ip}`, WRONG_PER_PERSON], [`share-set-wrong:${set.id}`, WRONG_PER_LINK]], now = Date.now();
    for (const [key, max] of keys) {
      db.prepare('DELETE FROM rate_limits WHERE key = ? AND ts < ?').run(key, now - WINDOW_MS);
      const got = db.prepare('SELECT COUNT(*) c, MIN(ts) t FROM rate_limits WHERE key = ?').get(key);
      if (got.c >= max) {
        const wait = Math.max(1, Math.ceil((got.t + WINDOW_MS - now) / 1000));
        res.set('Retry-After', String(wait)).status(429).json({ code: 'too_many_tries', error: 'Too many wrong passwords. Try again in 15 minutes.', retryAfter: wait });
        return false;
      }
    }
    const marks = keys.map(([key]) => db.prepare('INSERT INTO rate_limits (key, ts) VALUES (?, ?)').run(key, now).lastInsertRowid);
    if (typeof given === 'string' && given.length <= 100 && await verifyPasswordAsync(given, set.password_hash)) {
      for (const id of marks) db.prepare('DELETE FROM rate_limits WHERE rowid = ?').run(id);
      return true;
    }
    res.status(401).json({ code: 'password_wrong', error: 'This password is not right.' });
    return false;
  }
  const openView = (set) => {
    const last = answersOf(set), posts = postsOf(set).map((p) => publicPost(p, last.get(p.id)));
    return { name: set.name, expires_at: set.expires_at, posts, counts: countOf(posts), ...(set.brand ? { brand: JSON.parse(set.brand) } : {}) };
  };

  app.post('/api/share-set/:token/open', async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      if (unknownQuery(req, []) || !plainObject(req.body) || unknownBody(req.body, ['password'])) return res.status(400).json({ error: 'Unknown field' });
      const set = findSet(req.params.token);
      if (!set) return res.status(404).json({ error: ENDED });
      if (!await passwordOk(req, res, set)) return undefined;
      return res.json(openView(set));
    } catch (e) { return next(e); }
  });

  /* Approve: a dated post becomes ready, where the person who made the link may do that. Changes: the post goes back to draft with the note. */
  function applyAnswer(set, post, decision, note, who) {
    const may = mayChangePost({ ...post, post_id: post.id, user_id: set.user_id, feedback_only: 0 }), owner = post.workspace_id ? set.user_id : post.user_id;
    if (!may || post.status === 'posted' || pendingDelivery(post.id)) return false;
    let done = 0;
    if (decision === 'approve') {
      const check = readyCheck(post);
      if (check.error || !post.date || !['draft', 'review', 'ready'].includes(post.status)) return false;
      done = db.prepare("UPDATE posts SET status = 'ready', time = COALESCE(NULLIF(time, ''), ?), approved_by = ? WHERE id = ? AND status IN ('draft', 'review', 'ready')")
        .run(post.time || check.data?.time || '09:00', owner, post.id).changes;
    } else {
      /* one line of the history holds 120 characters. The whole note stays with the answer. */
      const history = list(post.history).slice(-29).concat({ at: today(), what: short(`Sent back by ${short(who.replace(/:/g, ' '), 40)}: ${note.replace(/\s+/g, ' ')}`, 120) });
      done = db.prepare("UPDATE posts SET status = 'draft', approved_by = NULL, history = ? WHERE id = ? AND status IN ('draft', 'review', 'ready')").run(JSON.stringify(history), post.id).changes;
    }
    return done > 0;
  }

  app.post('/api/share-set/:token/answer', async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const b = req.body;
      if (unknownQuery(req, []) || !plainObject(b) || unknownBody(b, ['password', 'name', 'decision', 'body', 'posts', 'rest'])) return res.status(400).json({ error: 'Unknown field' });
      const first = findSet(req.params.token);
      if (!first) return res.status(404).json({ error: ENDED });
      if (!await passwordOk(req, res, first)) return undefined;
      const { decision } = b;
      if (!['approve', 'changes'].includes(decision)) return res.status(400).json({ error: 'Decision must be approve or changes' });
      if ((b.name !== undefined && typeof b.name !== 'string') || (b.body !== undefined && typeof b.body !== 'string') || (b.rest !== undefined && typeof b.rest !== 'boolean')) return res.status(400).json({ error: 'Name and comment must be text' });
      const name = String(b.name || '').trim(), note = hasVisible(b.body || '') ? b.body.trim() : '';
      if (name.length > 1280 || note.length > 32000 || letters(name) > 80 || letters(note) > 2000 || badChars(name) || badChars(note) || /[\r\n\t]/.test(name) || (name && !hasVisible(name))) return res.status(400).json({ error: 'Name must be at most 80 and comment at most 2000 characters' });
      if (decision === 'changes' && !note) return res.status(400).json({ error: 'Describe what should change before submitting.' });
      const asked = Array.isArray(b.posts) ? b.posts : [];
      if (!asked.length || asked.length > MAX_POSTS || !asked.every((x) => plainObject(x) && Number.isSafeInteger(x.id) && typeof x.version === 'string') || new Set(asked.map((x) => x.id)).size !== asked.length) return res.status(400).json({ error: 'Say which posts this is about.' });
      if (!b.rest && asked.length > 1) return res.status(400).json({ error: 'Answer one post at a time, or approve all that are left.' });
      if (b.rest && decision !== 'approve') return res.status(400).json({ error: 'Only approving works for all posts at once.' });

      let set, applied = 0, recorded = 0, skipped = 0, due = 0, personal = null;
      db.exec('BEGIN IMMEDIATE');
      try {
        set = findSet(req.params.token);
        if (!set) { rollbackIfActive(db); return res.status(404).json({ error: ENDED }); }
        const mine = new Map(postsOf(set).map((p) => [p.id, p])), last = answersOf(set);
        /* a post that is not in this link is never named, not even as "it exists" */
        if (asked.some((x) => !mine.has(x.id)) && !b.rest) { rollbackIfActive(db); return res.status(404).json({ error: 'This post is not in the link any more. Open the link again.' }); }
        if (db.prepare('SELECT COUNT(*) c FROM share_set_answers WHERE set_id = ?').get(set.id).c + asked.length > MAX_ANSWERS) { rollbackIfActive(db); return res.status(429).json({ error: 'This link has too many answers' }); }
        for (const x of asked) {
          const post = mine.get(x.id);
          if (!post) { skipped++; continue; }
          const state = stateOf(post, last.get(post.id)), same = versionOf(post) === x.version;
          if (b.rest) { if (!same || !['waiting', 'changed'].includes(state) || post.status === 'posted') { skipped++; continue; } }
          else if (!same) { rollbackIfActive(db); return res.status(409).json({ code: 'review_changed', error: 'This post changed while you were reading. Look at it again.', ...openView(set) }); }
          else if (post.status === 'posted') { rollbackIfActive(db); return res.status(409).json({ code: 'already_posted', error: 'This post is already posted.' }); }
          const did = applyAnswer(set, post, decision, note, name || 'your client');
          if (did) { applied++; if (!post.workspace_id) personal = post.user_id; }
          const now = db.prepare(`SELECT p.*, ${reviewCarousel} FROM posts p LEFT JOIN post_carousel_references cr ON cr.post_id = p.id WHERE p.id = ?`).get(post.id);
          if (did && decision === 'approve' && isDue(now)) due++;
          db.prepare('INSERT INTO share_set_answers (set_id, post_id, binding, name, body, decision, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(set.id, post.id, bindingOf(now), name, note, decision, nowIso());
          recorded++;
          audit(db, post.workspace_id || null, null, 'post.share_' + decision, `post ${post.id}`, (name ? name + ': ' : '') + (note || set.name));
        }
        if (personal) bumpSync(personal);
        db.exec('COMMIT');
      } catch (e) { rollbackIfActive(db); throw e; }
      return res.status(201).json({ ok: true, recorded, applied, skipped, due_immediately: due, ...openView(set) });
    } catch (e) { return next(e); }
  });
  return { versionOf, pictures }; // the link for one post shows and checks the same
}

module.exports = { registerShareSets, closeShareSets };
