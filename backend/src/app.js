// OmniSocial REST API (Express)
// Security: headers, CORS allowlist, rate limit, sakht validation (type coercion nahi),
// prepared statements har jagah
const express = require('express');
const { hashPassword, verifyPassword, signToken, verifyToken, dummyHash } = require('./auth');
const { karachiNowString } = require('./scheduler');
const { loadKey } = require('./crypto-box');
const { registerConnectTeam, ensureWorkspace, memberRole, audit } = require('./connect-team');

const PLATFORMS = ["Instagram", "Facebook Page", "Facebook Group", "LinkedIn Profile", "LinkedIn Page", "YouTube", "TikTok", "X (Twitter)", "Threads", "Pinterest", "Snapchat", "WhatsApp Business", "Telegram Channel", "Discord", "Reddit", "Google Business Profile", "Bluesky", "Mastodon", "Tumblr"];
const PLATFORM_ALIASES = { facebook: 'Facebook Page', linkedin: 'LinkedIn Profile', x: 'X (Twitter)', twitter: 'X (Twitter)', telegram: 'Telegram Channel', whatsapp: 'WhatsApp Business', googlebusiness: 'Google Business Profile', 'google business': 'Google Business Profile' };
const normPlatform = (v) => {
  if (typeof v !== 'string') return null;
  const raw = v.trim();
  return PLATFORMS.find((x) => x.toLowerCase() === raw.toLowerCase()) || PLATFORM_ALIASES[raw.toLowerCase()] || null;
};

const RESOURCES = {
  posts: {
    table: 'posts',
    fields: {
      platform: ['platform', 40, true], text: ['string', 70000, true], comment: ['string', 5000],
      media: ['url', 500], date: ['date', 20], time: ['time', 10],
      status: ['enum', ['draft', 'review', 'ready', 'posted']], recycle: ['enumNum', [0, 7, 14, 30]], workspace_id: ['int', 1000000000],
    },
  },
  accounts: {
    table: 'accounts',
    fields: { platform: ['platform', 40, true], handle: ['string', 120], note: ['string', 500], connected: ['bool'] },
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
    fields: {
      date: ['date', 20], platform: ['platform', 40],
      followers: ['int', 1000000000000], reach: ['int', 1000000000000],
      engagement: ['int', 1000000000000], posts_count: ['int', 1000000000],
      source: ['enum', ['manual', 'mcp', 'bulkpublish', 'upload-post', 'postfast', 'api']],
    },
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
    fields: { name: ['string', 120, true], url: ['url', 500, true], sort: ['int', 100000] },
  },
};

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Sakht type check: object/number/bool ko string nahi banaya jata, "false" connected nahi,
// khali string int nahi, whitespace-only required field khali mana jata hai.
function cleanValue(rule, value) {
  const [type, arg] = rule;
  if (value === undefined || value === null) return null;
  if (type === 'string') {
    if (typeof value !== 'string') return null;
    const s = value.trim();
    return s.length > arg ? null : s;
  }
  if (type === 'platform') return typeof value === 'string' && value.trim() === '' ? '' : normPlatform(value);
  if (type === 'date') {
    if (typeof value !== 'string') return null;
    const s = value.trim();
    if (s === '') return s;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const d = new Date(s + 'T00:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === s ? s : null;
  }
  if (type === 'time') {
    if (typeof value !== 'string') return null;
    const s = value.trim();
    return s === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : null;
  }
  if (type === 'url') {
    if (typeof value !== 'string') return null;
    const s = value.trim();
    if (s === '') return s;
    if (s.length > arg) return null;
    try { const u = new URL(s); return ['http:', 'https:'].includes(u.protocol) ? s : null; }
    catch { return null; }
  }
  if (type === 'enum') return typeof value === 'string' && arg.includes(value) ? value : null;
  if (type === 'enumNum') return typeof value === 'number' && Number.isInteger(value) && arg.includes(value) ? value : null;
  if (type === 'int') {
    // Sirf asal integer number: "", "100", 1.5, -1, NaN, upper bound se zyada sab reject
    if (typeof value !== 'number' || !Number.isInteger(value)) return null;
    return value >= 0 && value <= arg ? value : null;
  }
  if (type === 'bool') {
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (value === 0 || value === 1) return value;
    return null; // "true"/"false" string reject
  }
  return null;
}

function validateBody(resourceName, resource, body, partial, existing = null) {
  if (!isPlainObject(body)) return { error: 'Data object ki shakal mein bhejo' };
  const out = {};
  for (const [field, rule] of Object.entries(resource.fields)) {
    const required = rule[2] === true;
    if (body[field] === undefined) {
      if (required && !partial) return { error: `${field} lazmi hai` };
      continue;
    }
    const v = cleanValue(rule, body[field]);
    if (v === null) return { error: `${field} sahi nahi hai` };
    if (required && v === '') return { error: `${field} khali nahi ho sakta` };
    out[field] = v;
  }
  if (!partial && Object.keys(out).length === 0) return { error: 'Kuch data bhejo, khali record nahi banta' };
  // Cross-field rules (PUT par existing row se merge karke check)
  const merged = { ...(existing || {}), ...out };
  if (resourceName === 'posts' && merged.status === 'ready' && !merged.date) {
    return { error: 'Ready post ke liye date lazmi hai' };
  }
  if (resourceName === 'analytics' && !partial && !merged.date && !merged.platform) {
    return { error: 'Analytics record mein date ya platform lazmi hai' };
  }
  return { data: out };
}

function parseTrustProxy(raw) {
  if (raw === undefined || raw === null || raw === '' || raw === false || raw === 'false' || raw === '0') return false;
  if (raw === true || raw === 'true') return true;
  const n = Number(raw);
  if (Number.isInteger(n) && n >= 0 && String(raw).trim() !== '') return n;
  return String(raw); // subnet / list string Express ko waisi hi do
}

function createApp(db, options = {}) {
  const secret = options.jwtSecret || process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET set karo (.env dekho)');
  const nodeEnv = options.nodeEnv || process.env.NODE_ENV || 'development';
  if (nodeEnv === 'production' && String(secret).length < 32) {
    throw new Error('Production mein JWT_SECRET kam az kam 32 characters ho');
  }
  const app = express();
  app.disable('x-powered-by');
  // Default trust proxy band: X-Forwarded-For spoof se rate limit bypass na ho.
  // Reverse proxy ke peeche ho to TRUST_PROXY=1 (ya hops ki tadaad) set karo.
  app.set('trust proxy', parseTrustProxy(
    options.trustProxy !== undefined ? options.trustProxy : process.env.TRUST_PROXY));

  // Security headers (helmet jaisay, khud likhay)
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Cache-Control': 'no-store',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Cross-Origin-Opener-Policy': 'same-origin',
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
      res.set('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Rate limit: per IP, har limiter ka alag bucket. Purani entries saaf hoti rehti
  // hain (Map hamesha ke liye barhta nahi rehta).
  const buckets = new Map(); // key -> { windowMs, times: number[] }
  const sweepRateLimits = (now = Date.now()) => {
    for (const [key, bucket] of buckets) {
      bucket.times = bucket.times.filter((t) => now - t < bucket.windowMs);
      if (!bucket.times.length) buckets.delete(key);
    }
  };
  const sweepTimer = setInterval(() => sweepRateLimits(), 60 * 1000);
  sweepTimer.unref();
  app.locals.rateLimitBuckets = buckets;
  app.locals.sweepRateLimits = sweepRateLimits;

  const rateLimit = (name, max, windowMs) => (req, res, next) => {
    const now = Date.now();
    if (buckets.size > 500) sweepRateLimits(now);
    const key = `${name}:${req.ip}`;
    let bucket = buckets.get(key);
    if (!bucket) { bucket = { windowMs, times: [] }; buckets.set(key, bucket); }
    bucket.windowMs = windowMs;
    bucket.times = bucket.times.filter((t) => now - t < windowMs);
    if (bucket.times.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.times[0] + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'Bohat zyada requests, thodi dair baad try karo', retryAfter });
    }
    bucket.times.push(now);
    next();
  };
  // Login/register sakht; /me ka apna alag bucket (page load par bar bar call hota hai,
  // login wali limit kha kar user ko lock nahi karna chahiye)
  app.use('/api/auth/login', rateLimit('auth', 20, 15 * 60 * 1000));
  app.use('/api/auth/register', rateLimit('auth', 20, 15 * 60 * 1000));
  app.use('/api/auth/me', rateLimit('auth-me', 300, 60 * 1000));
  app.use('/api', rateLimit('api', 300, 60 * 1000));

  const requireAuth = (req, res, next) => {
    const header = req.headers.authorization || '';
    const payload = verifyToken(header.replace(/^Bearer\s+/i, ''), secret);
    if (!payload) return res.status(401).json({ error: 'Login lazmi hai' });
    req.userId = payload.sub;
    next();
  };

  app.get('/health', (req, res) => res.json({ ok: true, service: 'omnisocial-backend' }));

  // ---- Auth ----
  const EMAIL_MAX = 254;
  const PASSWORD_MAX = 128;
  const parseCredentials = (body, { withName = false } = {}) => {
    if (!isPlainObject(body)) return { error: 'Data sahi nahi hai' };
    if (typeof body.email !== 'string' || typeof body.password !== 'string') {
      return { error: 'Email aur password lazmi hain' };
    }
    const email = body.email.trim().toLowerCase();
    const password = body.password;
    if (email.length > EMAIL_MAX) return { error: 'Email bohat lambi hai' };
    if (password.length > PASSWORD_MAX) return { error: 'Password bohat lamba hai' };
    let name = '';
    if (withName && body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim().length > 120) return { error: 'Naam sahi nahi hai' };
      name = body.name.trim();
    }
    return { email, password, name };
  };

  app.post('/api/auth/register', (req, res) => {
    const parsed = parseCredentials(req.body, { withName: true });
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const { email, password, name } = parsed;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email sahi nahi hai' });
    if (password.length < 8) return res.status(400).json({ error: 'Password kam az kam 8 characters ho' });
    try {
      const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
        .run(email, hashPassword(password), name);
      const user = { id: Number(info.lastInsertRowid), email, name };
      ensureWorkspace(db, user.id); // personal workspace + owner role
      res.status(201).json({ user, token: signToken({ sub: user.id }, secret) });
    } catch (e) {
      if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'Ye email pehle se registered hai' });
      throw e;
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const parsed = parseCredentials(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const { email, password } = parsed;
    const user = db.prepare('SELECT id, email, name, password_hash FROM users WHERE email = ?').get(email);
    // User ho ya na ho, dummy hash par bhi scrypt chalta hai: jawab ka waqt aur
    // shakal aik jaisi (timing se email enumeration nahi hoti)
    const ok = verifyPassword(password, user ? user.password_hash : dummyHash);
    if (!user || !ok) {
      return res.status(401).json({ error: 'Email ya password ghalat hai' });
    }
    res.json({ user: { id: user.id, email: user.email, name: user.name }, token: signToken({ sub: user.id }, secret) });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, email, name, created_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User nahi mila' });
    res.json({ user });
  });

  // ---- Analytics: har platform ka haal, muqabla, CSV, live-data hook ----
  // Sach: live number tab ayega jab social accounts MCP/BulkPublish se connect
  // hon aur backend .env mein ANALYTICS_API_URL + ANALYTICS_API_KEY ho.
  // Tab tak data manual record aur backend stats se ata hai.
  const analyticsFilter = (req) => {
    const out = { where: ['user_id = ?'], params: [req.userId], platform: null, days: null };
    if (req.query.platform) {
      const platform = normPlatform(String(req.query.platform));
      if (!platform) return { error: 'Platform sahi nahi hai' };
      out.platform = platform;
      out.where.push('platform = ?'); out.params.push(platform);
    }
    if (req.query.days !== undefined && req.query.days !== '' && req.query.days !== 'all') {
      const days = Number(req.query.days);
      if (![7, 30, 90, 365].includes(days)) return { error: 'days 7, 30, 90, 365 ya all ho' };
      out.days = days;
      out.where.push("date >= date('now', ?)");
      out.params.push(`-${days - 1} days`);
    }
    for (const [key, op] of [['from', '>='], ['to', '<=']]) {
      if (req.query[key]) {
        const v = String(req.query[key]);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return { error: `${key} date YYYY-MM-DD ho` };
        out.where.push(`date ${op} ?`); out.params.push(v);
      }
    }
    return out;
  };

  app.get('/api/analytics/summary', requireAuth, (req, res) => {
    const f = analyticsFilter(req);
    if (f.error) return res.status(400).json({ error: f.error });
    const rows = db.prepare(
      `SELECT * FROM stats WHERE ${f.where.join(' AND ')} ORDER BY platform, date, id`
    ).all(...f.params);
    const byPlatform = new Map();
    for (const row of rows) {
      if (!byPlatform.has(row.platform)) byPlatform.set(row.platform, []);
      byPlatform.get(row.platform).push(row);
    }
    const platforms = PLATFORMS
      .filter((name) => !f.platform || name === f.platform)
      .map((name) => {
        const series = byPlatform.get(name) || [];
        const latest = series[series.length - 1] || null;
        const previous = series.length > 1 ? series[series.length - 2] : null;
        const growth = latest && previous ? latest.followers - previous.followers : null;
        return {
          platform: name,
          records: series.length,
          latest,
          previous,
          growth,
          growthPercent: growth !== null && previous.followers > 0
            ? Math.round((growth / previous.followers) * 1000) / 10 : null,
          engagementRate: latest && latest.reach > 0
            ? Math.round((latest.engagement / latest.reach) * 1000) / 10 : null,
          series: series.map((r) => ({
            date: r.date, followers: r.followers, reach: r.reach,
            engagement: r.engagement, posts_count: r.posts_count, source: r.source,
          })),
        };
      });
    const withData = platforms.filter((x) => x.latest);
    res.json({
      days: f.days, platform: f.platform,
      live: Boolean(process.env.ANALYTICS_API_URL && process.env.ANALYTICS_API_KEY),
      totals: {
        platformsWithData: withData.length,
        followers: withData.reduce((n, x) => n + x.latest.followers, 0),
        reach: withData.reduce((n, x) => n + x.latest.reach, 0),
        engagement: withData.reduce((n, x) => n + x.latest.engagement, 0),
        posts: withData.reduce((n, x) => n + x.latest.posts_count, 0),
      },
      platforms,
    });
  });

  app.get('/api/analytics/export.csv', requireAuth, (req, res) => {
    const f = analyticsFilter(req);
    if (f.error) return res.status(400).json({ error: f.error });
    const rows = db.prepare(
      `SELECT date, platform, followers, reach, engagement, posts_count, source
       FROM stats WHERE ${f.where.join(' AND ')} ORDER BY date, platform, id`
    ).all(...f.params);
    const cell = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = ['date,platform,followers,reach,engagement,posts,source',
      ...rows.map((r) => [r.date, r.platform, r.followers, r.reach, r.engagement, r.posts_count, r.source].map(cell).join(',')),
    ].join('\n') + '\n';
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="omnisocial-analytics.csv"',
    });
    res.send(csv);
  });

  // Live data hook: MCP/BulkPublish connect honay ke baad ANALYTICS_API_URL
  // par GET hota hai (Bearer ANALYTICS_API_KEY). Jawab ki shakal:
  // { platforms: [{ platform, date?, followers, reach?, engagement?, posts_count? }] }
  // Key na ho to jhoota number nahi banta, saaf not_connected jawab ata hai.
  app.post('/api/analytics/refresh', requireAuth, async (req, res) => {
    const url = process.env.ANALYTICS_API_URL;
    const key = process.env.ANALYTICS_API_KEY;
    if (!url || !key) {
      return res.json({
        ok: false, live: false, status: 'not_connected',
        message: 'Live analytics abhi connect nahi hai. Social accounts MCP/BulkPublish se connect karo, phir backend .env mein ANALYTICS_API_URL aur ANALYTICS_API_KEY daalo. Tab tak manual record hi asal number hai.',
      });
    }
    const fetchImpl = options.fetchImpl || fetch;
    let payload;
    try {
      const r = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) return res.status(502).json({ error: `Analytics source ka jawab: ${r.status}` });
      payload = await r.json();
    } catch (e) {
      return res.status(502).json({ error: 'Analytics source tak nahi pahuncha' });
    }
    const list = Array.isArray(payload && payload.platforms) ? payload.platforms : null;
    if (!list) return res.status(502).json({ error: 'Analytics source ka data sahi shakal mein nahi aya' });
    const today = karachiNowString().slice(0, 10);
    const saved = [], skipped = [];
    for (const item of list.slice(0, 100)) {
      const { data, error } = validateBody('analytics', RESOURCES.analytics,
        { ...(item || {}), date: (item && item.date) || today, source: 'api' }, false);
      if (error || !data.platform) { skipped.push({ platform: item && item.platform, error: error || 'platform lazmi hai' }); continue; }
      const existing = db.prepare('SELECT id FROM stats WHERE user_id = ? AND platform = ? AND date = ?')
        .get(req.userId, data.platform, data.date);
      if (existing) {
        db.prepare(`UPDATE stats SET followers = ?, reach = ?, engagement = ?, posts_count = ?, source = 'api'
                    WHERE id = ?`).run(data.followers || 0, data.reach || 0, data.engagement || 0, data.posts_count || 0, existing.id);
      } else {
        insertRow(RESOURCES.analytics, req.userId, data);
      }
      saved.push(data.platform);
    }
    res.json({ ok: true, live: true, saved, skipped });
  });

  // ---- CRUD resources (posts, accounts, outreach, analytics, library, bio-links) ----
  const insertRow = (resource, userId, data) => {
    const cols = Object.keys(data);
    const info = db.prepare(
      `INSERT INTO ${resource.table} (user_id${cols.length ? ', ' + cols.join(', ') : ''})
       VALUES (?${cols.map(() => ', ?').join('')})`
    ).run(userId, ...cols.map((c) => data[c]));
    return db.prepare(`SELECT * FROM ${resource.table} WHERE id = ?`).get(Number(info.lastInsertRowid));
  };
  const duplicateReply = (res, name) => res.status(409).json({
    error: name === 'accounts' ? 'Ye account pehle se hai (same platform aur handle)' : 'Ye record pehle se hai',
  });

  for (const [name, resource] of Object.entries(RESOURCES)) {
    const base = `/api/${name}`;
    app.get(base, requireAuth, (req, res) => {
      // Posts team ke saath share hotay hain: apni + jin workspaces mein member ho
      const rows = name === 'posts'
        ? db.prepare(`SELECT * FROM posts WHERE user_id = ? OR workspace_id IN
            (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active')
            ORDER BY id DESC LIMIT 5000`).all(req.userId, req.userId)
        : name === 'analytics'
          ? (() => {
              const f = analyticsFilter(req);
              if (f.error) return null;
              return db.prepare(`SELECT * FROM stats WHERE ${f.where.join(' AND ')} ORDER BY date DESC, id DESC LIMIT 5000`)
                .all(...f.params);
            })()
          : db.prepare(`SELECT * FROM ${resource.table} WHERE user_id = ? ORDER BY id DESC LIMIT 5000`)
              .all(req.userId);
      if (rows === null) return res.status(400).json({ error: 'Analytics filter sahi nahi hai (platform ya days check karo)' });
      res.json({ [name]: rows });
    });
    app.post(base, requireAuth, (req, res) => {
      const { data, error } = validateBody(name, resource, req.body || {}, false);
      if (error) return res.status(400).json({ error });
      if (name === 'posts' && data.workspace_id) {
        // Approval flow: editor draft/review banaye, ready sirf admin/owner approve kare
        const role = memberRole(db, data.workspace_id, req.userId);
        if (!role || role === 'viewer') return res.status(403).json({ error: 'Is team mein post banane ki ijazat nahi hai' });
        if (role === 'editor' && ['ready', 'posted'].includes(data.status || 'draft')) {
          return res.status(403).json({ error: 'Editor post ko review mein bhej sakta hai, ready admin ya owner karega' });
        }
      }
      try {
        const row = insertRow(resource, req.userId, data);
        if (name === 'posts') {
          db.prepare('UPDATE posts SET author_id = ? WHERE id = ?').run(req.userId, row.id);
          if (data.workspace_id && data.status === 'ready') {
            db.prepare('UPDATE posts SET approved_by = ? WHERE id = ?').run(req.userId, row.id);
            audit(db, data.workspace_id, req.userId, 'post.approved', `post ${row.id}`);
          }
          return res.status(201).json(db.prepare('SELECT * FROM posts WHERE id = ?').get(row.id));
        }
        res.status(201).json(row);
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) return duplicateReply(res, name);
        throw e;
      }
    });
    app.put(`${base}/:id`, requireAuth, (req, res) => {
      const existing = name === 'posts'
        ? db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id))
        : db.prepare(`SELECT * FROM ${resource.table} WHERE id = ? AND user_id = ?`)
            .get(Number(req.params.id), req.userId);
      if (!existing) return res.status(404).json({ error: 'Record nahi mila' });
      if (name === 'posts') {
        const targetWs = req.body && req.body.workspace_id !== undefined ? req.body.workspace_id : existing.workspace_id;
        if (targetWs) {
          const role = memberRole(db, targetWs, req.userId);
          if (!role || role === 'viewer') return res.status(403).json({ error: 'Is team ki post badalne ki ijazat nahi hai' });
          if (role === 'editor' && ['ready', 'posted'].includes((req.body || {}).status || '')) {
            return res.status(403).json({ error: 'Editor approve nahi kar sakta, admin ya owner ready karega' });
          }
          if (role === 'editor' && existing.author_id && existing.author_id !== req.userId && existing.user_id !== req.userId) {
            return res.status(403).json({ error: 'Editor sirf apni post badal sakta hai' });
          }
        } else if (existing.user_id !== req.userId) {
          return res.status(404).json({ error: 'Record nahi mila' });
        }
      }
      const { data, error } = validateBody(name, resource, req.body || {}, true, existing);
      if (error) return res.status(400).json({ error });
      const cols = Object.keys(data);
      if (!cols.length) return res.status(400).json({ error: 'Kuch update karne ko nahi bheja' });
      try {
        if (name === 'posts') {
          db.prepare(`UPDATE posts SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
            .run(...cols.map((c) => data[c]), existing.id);
          const wsId = data.workspace_id !== undefined ? data.workspace_id : existing.workspace_id;
          if (wsId && data.status === 'ready' && existing.status !== 'ready') {
            db.prepare('UPDATE posts SET approved_by = ? WHERE id = ?').run(req.userId, existing.id);
            audit(db, wsId, req.userId, 'post.approved', `post ${existing.id}`);
          }
        } else {
          db.prepare(
            `UPDATE ${resource.table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND user_id = ?`
          ).run(...cols.map((c) => data[c]), Number(req.params.id), req.userId);
        }
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) return duplicateReply(res, name);
        throw e;
      }
      res.json(db.prepare(`SELECT * FROM ${resource.table} WHERE id = ?`).get(Number(req.params.id)));
    });
    app.delete(`${base}/:id`, requireAuth, (req, res) => {
      if (name === 'posts') {
        const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id));
        if (!existing) return res.status(404).json({ error: 'Record nahi mila' });
        if (existing.workspace_id) {
          const role = memberRole(db, existing.workspace_id, req.userId);
          const mine = existing.author_id === req.userId || existing.user_id === req.userId;
          if (!role || role === 'viewer' || (role === 'editor' && !mine)) {
            return res.status(403).json({ error: 'Ye post delete karne ki ijazat nahi hai' });
          }
        } else if (existing.user_id !== req.userId) {
          return res.status(404).json({ error: 'Record nahi mila' });
        }
        db.prepare('DELETE FROM posts WHERE id = ?').run(existing.id);
        return res.json({ ok: true });
      }
      const info = db.prepare(`DELETE FROM ${resource.table} WHERE id = ? AND user_id = ?`)
        .run(Number(req.params.id), req.userId);
      if (!info.changes) return res.status(404).json({ error: 'Record nahi mila' });
      res.json({ ok: true });
    });
  }

  // Schedule: ready posts jin ka waqt aa gaya (Asia/Karachi waqt ke hisaab se,
  // server chahe kisi bhi timezone mein ho)
  app.get('/api/posts/due', requireAuth, (req, res) => {
    const rows = db.prepare(
      `SELECT * FROM posts WHERE user_id = ? AND status = 'ready' AND date != ''
       AND (date || ' ' || CASE WHEN time = '' THEN '09:00' ELSE time END) <= ?
       ORDER BY date, time`
    ).all(req.userId, karachiNowString());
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

  const SYNC_KEYS = [
    ['posts', 'posts'], ['accounts', 'accounts'], ['outreach', 'outreach'],
    ['stats', 'analytics'], ['library', 'library'], ['bio', 'bio-links'],
  ];

  app.post('/api/sync', requireAuth, (req, res) => {
    const body = req.body;
    if (!isPlainObject(body)) return res.status(400).json({ error: 'Sync data object hona chahiye' });

    // Pehle poori validation, phir delete/insert. Non-array value ya invalid item
    // par kuch bhi wipe/save nahi hota, aur har masla errors mein report hota hai.
    const errors = [];
    const prepared = {}; // key -> validated data rows (sirf jo keys bheji gayin)
    for (const [key, resourceName] of SYNC_KEYS) {
      if (body[key] === undefined) continue; // absent key = purana data mehfooz
      if (!Array.isArray(body[key])) {
        errors.push({ key, error: `${key} array hona chahiye, purana data mehfooz hai` });
        continue;
      }
      if (body[key].length > 5000) {
        errors.push({ key, error: `${key} mein 5000 se zyada items hain` });
        continue;
      }
      const resource = RESOURCES[resourceName];
      const rows = [];
      const seenAccounts = new Set();
      body[key].forEach((item, index) => {
        const { data, error } = validateBody(resourceName, resource, item, false);
        if (error) { errors.push({ key, index, error }); return; }
        if (resourceName === 'accounts') {
          const dupKey = `${data.platform}\n${data.handle || ''}`;
          if (seenAccounts.has(dupKey)) {
            errors.push({ key, index, error: 'Duplicate account (same platform aur handle)' });
            return;
          }
          seenAccounts.add(dupKey);
        }
        if (resourceName === 'posts') delete data.workspace_id; // sync sirf personal data hai
        rows.push(data);
      });
      prepared[key] = rows;
    }
    if (errors.length) {
      return res.status(400).json({
        error: 'Sync mein kuch items sahi nahi hain, kuch save nahi hua aur purana data mehfooz hai',
        errors,
      });
    }

    const counts = {};
    db.exec('BEGIN');
    try {
      for (const [key, resourceName] of SYNC_KEYS) {
        const resource = RESOURCES[resourceName];
        if (prepared[key] === undefined) {
          counts[key] = db.prepare(`SELECT COUNT(*) c FROM ${resource.table} WHERE user_id = ?`).get(req.userId).c;
          continue;
        }
        // Team wali posts sync se nahi urti
        db.prepare(resourceName === 'posts'
          ? 'DELETE FROM posts WHERE user_id = ? AND workspace_id IS NULL'
          : `DELETE FROM ${resource.table} WHERE user_id = ?`).run(req.userId);
        for (const data of prepared[key]) insertRow(resource, req.userId, data);
        counts[key] = prepared[key].length;
      }
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      if (String(e.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'Duplicate record hai, kuch save nahi hua', errors: [{ error: e.message }] });
      }
      throw e;
    }
    res.json({ ok: true, counts, errors: [] });
  });

  // Social connections + team workspaces (connect-team.js)
  registerConnectTeam(app, db, {
    requireAuth,
    key: loadKey(options.encryptionKey, secret),
    fetchImpl: options.fetchImpl,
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

module.exports = { createApp, RESOURCES, validateBody, parseTrustProxy };
