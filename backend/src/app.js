// OmniSocial REST API (Express)
// Security: headers, CORS allowlist, rate limit, validation, prepared statements har jagah
const express = require('express');
const crypto = require('crypto');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('./auth');

const RESOURCES = {
  posts: {
    table: 'posts',
    fields: {
      platform: ['string', 40, true], text: ['string', 5000, true], comment: ['string', 1000],
      media: ['url', 500], date: ['date', 20], time: ['time', 10],
      status: ['enum', ['draft', 'review', 'ready', 'posted']], recycle: ['enumNum', [0, 7, 14, 30]],
    },
  },
  accounts: {
    table: 'accounts',
    fields: { platform: ['string', 40, true], handle: ['string', 120], note: ['string', 500], connected: ['bool'] },
  },
  outreach: {
    table: 'outreach',
    fields: {
      brand: ['string', 120, true], from_account: ['string', 60], date: ['date', 20],
      status: ['enum', ['sent', 'followup', 'replied']],
    },
  },
  analytics: {
    table: 'stats',
    fields: { date: ['date', 20], platform: ['string', 40], followers: ['int'], reach: ['int'] },
  },
  library: {
    table: 'library_items',
    fields: {
      kind: ['enum', ['hashtag', 'prompt', 'template', 'note']],
      name: ['string', 120, true], content: ['string', 5000],
    },
  },
  'bio-links': {
    table: 'bio_links',
    fields: { name: ['string', 120, true], url: ['url', 500, true], sort: ['int'] },
  },
};

function cleanValue(kind, rule, value) {
  const [type, arg] = rule;
  if (value === undefined || value === null) return undefined;
  if (type === 'string') return String(value).slice(0, arg);
  if (type === 'date') {
    const s = String(value).slice(0, arg);
    if (s === '') return s;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const d = new Date(s + 'T00:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === s ? s : null;
  }
  if (type === 'time') { const s = String(value).slice(0, arg); return s === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : null; }
  if (type === 'url') {
    const s = String(value).slice(0, arg);
    if (s === '') return s;
    try { const u = new URL(s); return ['http:', 'https:'].includes(u.protocol) ? s : null; }
    catch { return null; }
  }
  if (type === 'enum') return arg.includes(value) ? value : null;
  if (type === 'enumNum') return arg.includes(Number(value)) ? Number(value) : null;
  if (type === 'int') { const n = Math.trunc(Number(value)); return Number.isFinite(n) ? Math.max(0, n) : null; }
  if (type === 'bool') return value ? 1 : 0;
  return null;
}

function validateBody(resource, body, partial) {
  const out = {};
  for (const [field, rule] of Object.entries(resource.fields)) {
    const required = rule[2] === true;
    if (body[field] === undefined) {
      if (required && !partial) return { error: `${field} lazmi hai` };
      continue;
    }
    const v = cleanValue(field, rule, body[field]);
    if (v === null || v === undefined) return { error: `${field} sahi nahi hai` };
    if (required && v === '') return { error: `${field} khali nahi ho sakta` };
    out[field] = v;
  }
  return { data: out };
}

function createApp(db, options = {}) {
  const secret = options.jwtSecret || process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET set karo (.env dekho)');
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (helmet jaisay, khud likhay)
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Cache-Control': 'no-store',
    });
    next();
  });

  // CORS: sirf allowlist walay origins (CORS_ORIGINS env, comma separated)
  const origins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000,https://asaddev42.github.io')
    .split(',').map((s) => s.trim()).filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && origins.includes(origin)) {
      res.set({ 'Access-Control-Allow-Origin': origin, Vary: 'Origin' });
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Rate limit: per IP, auth par sakht, baqi normal
  const buckets = new Map();
  const rateLimit = (max, windowMs) => (req, res, next) => {
    const key = `${req.ip}:${req.path.startsWith('/api/auth') ? 'auth' : 'api'}`;
    const now = Date.now();
    const bucket = (buckets.get(key) || []).filter((t) => now - t < windowMs);
    if (bucket.length >= max) return res.status(429).json({ error: 'Bohat zyada requests, thodi dair baad try karo' });
    bucket.push(now);
    buckets.set(key, bucket);
    next();
  };
  app.use('/api/auth', rateLimit(20, 15 * 60 * 1000));
  app.use('/api', rateLimit(300, 60 * 1000));

  const requireAuth = (req, res, next) => {
    const header = req.headers.authorization || '';
    const payload = verifyToken(header.replace(/^Bearer\s+/i, ''), secret);
    if (!payload) return res.status(401).json({ error: 'Login lazmi hai' });
    req.userId = payload.sub;
    next();
  };

  app.get('/health', (req, res) => res.json({ ok: true, service: 'omnisocial-backend' }));

  // ---- Auth ----
  app.post('/api/auth/register', (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const name = String(req.body.name || '').slice(0, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email sahi nahi hai' });
    if (password.length < 8) return res.status(400).json({ error: 'Password kam az kam 8 characters ho' });
    try {
      const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
        .run(email, hashPassword(password), name);
      const user = { id: Number(info.lastInsertRowid), email, name };
      res.status(201).json({ user, token: signToken({ sub: user.id }, secret) });
    } catch (e) {
      if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'Ye email pehle se registered hai' });
      throw e;
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = db.prepare('SELECT id, email, name, password_hash FROM users WHERE email = ?').get(email);
    // User ho ya na ho, jawab aik jaisa (email enumeration se bachao)
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Email ya password ghalat hai' });
    }
    res.json({ user: { id: user.id, email: user.email, name: user.name }, token: signToken({ sub: user.id }, secret) });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, email, name, created_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User nahi mila' });
    res.json({ user });
  });

  // ---- CRUD resources (posts, accounts, outreach, analytics, library, bio-links) ----
  for (const [name, resource] of Object.entries(RESOURCES)) {
    const base = `/api/${name}`;
    app.get(base, requireAuth, (req, res) => {
      const rows = db.prepare(`SELECT * FROM ${resource.table} WHERE user_id = ? ORDER BY id DESC LIMIT 5000`)
        .all(req.userId);
      res.json({ [name]: rows });
    });
    app.post(base, requireAuth, (req, res) => {
      const { data, error } = validateBody(resource, req.body || {}, false);
      if (error) return res.status(400).json({ error });
      const cols = Object.keys(data);
      const info = db.prepare(
        `INSERT INTO ${resource.table} (user_id${cols.length ? ', ' + cols.join(', ') : ''})
         VALUES (?${cols.map(() => ', ?').join('')})`
      ).run(req.userId, ...cols.map((c) => data[c]));
      const row = db.prepare(`SELECT * FROM ${resource.table} WHERE id = ?`).get(Number(info.lastInsertRowid));
      res.status(201).json(row);
    });
    app.put(`${base}/:id`, requireAuth, (req, res) => {
      const { data, error } = validateBody(resource, req.body || {}, true);
      if (error) return res.status(400).json({ error });
      const cols = Object.keys(data);
      if (!cols.length) return res.status(400).json({ error: 'Kuch update karne ko nahi bheja' });
      const info = db.prepare(
        `UPDATE ${resource.table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND user_id = ?`
      ).run(...cols.map((c) => data[c]), Number(req.params.id), req.userId);
      if (!info.changes) return res.status(404).json({ error: 'Record nahi mila' });
      res.json(db.prepare(`SELECT * FROM ${resource.table} WHERE id = ?`).get(Number(req.params.id)));
    });
    app.delete(`${base}/:id`, requireAuth, (req, res) => {
      const info = db.prepare(`DELETE FROM ${resource.table} WHERE id = ? AND user_id = ?`)
        .run(Number(req.params.id), req.userId);
      if (!info.changes) return res.status(404).json({ error: 'Record nahi mila' });
      res.json({ ok: true });
    });
  }

  // Schedule: ready posts jin ka waqt aa gaya, queue mein daalo (scheduler bhi yehi karta hai)
  app.get('/api/posts/due', requireAuth, (req, res) => {
    const rows = db.prepare(
      `SELECT * FROM posts WHERE user_id = ? AND status = 'ready' AND date != ''
       AND (date || ' ' || CASE WHEN time = '' THEN '09:00' ELSE time END) <= datetime('now', 'localtime')
       ORDER BY date, time`
    ).all(req.userId);
    res.json({ posts: rows });
  });

  app.get('/api/queue', requireAuth, (req, res) => {
    const rows = db.prepare(
      `SELECT q.*, p.platform, p.text FROM publish_queue q JOIN posts p ON p.id = q.post_id
       WHERE q.user_id = ? ORDER BY q.id DESC LIMIT 200`
    ).all(req.userId);
    res.json({ queue: rows });
  });

  // ---- Sync: frontend ka poora local data aik saath save/load ----
  app.get('/api/sync', requireAuth, (req, res) => {
    const q = (sql) => db.prepare(sql).all(req.userId);
    res.json({
      posts: q('SELECT * FROM posts WHERE user_id = ? ORDER BY id'),
      accounts: q('SELECT * FROM accounts WHERE user_id = ? ORDER BY id'),
      outreach: q('SELECT * FROM outreach WHERE user_id = ? ORDER BY id'),
      stats: q('SELECT * FROM stats WHERE user_id = ? ORDER BY id'),
      library: q('SELECT * FROM library_items WHERE user_id = ? ORDER BY id'),
      bio: q('SELECT * FROM bio_links WHERE user_id = ? ORDER BY sort, id'),
    });
  });

  app.post('/api/sync', requireAuth, (req, res) => {
    const body = req.body || {};
    const counts = {};
    db.exec('BEGIN');
    try {
      const replace = (key, resourceName) => {
        const resource = RESOURCES[resourceName];
        if (body[key] === undefined) { counts[key] = db.prepare(`SELECT COUNT(*) c FROM ${resource.table} WHERE user_id = ?`).get(req.userId).c; return; }
        const items = Array.isArray(body[key]) ? body[key].slice(0, 5000) : [];
        db.prepare(`DELETE FROM ${resource.table} WHERE user_id = ?`).run(req.userId);
        let n = 0;
        for (const item of items) {
          const { data, error } = validateBody(resource, item || {}, false);
          if (error) continue;
          const cols = Object.keys(data);
          db.prepare(
            `INSERT INTO ${resource.table} (user_id${cols.length ? ', ' + cols.join(', ') : ''})
             VALUES (?${cols.map(() => ', ?').join('')})`
          ).run(req.userId, ...cols.map((c) => data[c]));
          n++;
        }
        counts[key] = n;
      };
      replace('posts', 'posts');
      replace('accounts', 'accounts');
      replace('outreach', 'outreach');
      replace('stats', 'analytics');
      replace('library', 'library');
      replace('bio', 'bio-links');
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    res.json({ ok: true, counts });
  });

  app.use((req, res) => res.status(404).json({ error: 'Ye rasta nahi hai' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Data bohat bara hai' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON sahi nahi hai' });
    console.error(err);
    res.status(500).json({ error: 'Server par masla aa gaya' });
  });

  return app;
}

module.exports = { createApp, RESOURCES };
