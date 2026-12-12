// OmniSocial REST API (Express)
// Security: headers, CORS allowlist, rate limit, sakht validation (type coercion nahi),
// prepared statements har jagah
const express = require('express');
const crypto = require('crypto');
const { hashPassword, verifyPassword, signToken, verifyToken, dummyHash } = require('./auth');
const { karachiNowString, getSchedulerState } = require('./scheduler');
const { loadKey } = require('./crypto-box');
const { registerConnectTeam, ensureWorkspace, memberRole, audit, secretUrlOk } = require('./connect-team');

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
      platform: ['platform', 40, true], account: ['string', 120], text: ['string', 70000, true], comment: ['string', 5000],
      media: ['url', 500], date: ['date', 20], time: ['time', 10],
      status: ['enum', ['draft', 'review', 'ready', 'posted']], recycle: ['enumNum', [0, 7, 14, 30]], workspace_id: ['int', 1000000000], sort_order: ['int', 100000000],
      history: ['jsonText', 20000], variants: ['jsonText', 20000],
      result_reach: ['int', 1000000000000], result_saves: ['int', 1000000000000],
      result_clicks: ['int', 1000000000000],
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
      status: ['enum', ['sent', 'followup', 'followup2', 'replied', 'closed']],
      status_date: ['date', 20], status_dates: ['statusDates'],
      note: ['string', 1000], website_issue: ['string', 1000], reply: ['string', 1000], next_action: ['string', 500],
    },
  },
  analytics: {
    table: 'stats',
    fields: {
      date: ['date', 20], platform: ['platform', 40], account: ['string', 120],
      followers: ['int', 1000000000000], reach: ['int', 1000000000000],
      engagement: ['int', 1000000000000], posts_count: ['int', 1000000000],
      source: ['enum', ['manual', 'mcp', 'bulkpublish', 'upload-post', 'postfast', 'api']],
    },
  },
  library: {
    table: 'library_items',
    fields: {
      kind: ['enum', ['hashtag', 'prompt', 'template', 'note']],
      name: ['string', 120, true], content: ['string', 5000], sort: ['int', 100000],
    },
  },
  inbox: {
    table: 'inbox_messages',
    fields: {
      platform: ['platform', 40], account: ['string', 120], sender: ['string', 120],
      message: ['string', 5000, true], reply: ['string', 5000],
      status: ['enum', ['new', 'read', 'replied', 'closed']], received_at: ['date', 20],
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
  if (type === 'statusDates') {
    // Outreach history: {sent:'YYYY-MM-DD', followup:...} object ya JSON string.
    // Sirf maloom status aur asal tareekhein save hoti hain, baqi reject.
    let obj = value;
    if (typeof value === 'string') {
      if (value.trim() === '') return '{}';
      try { obj = JSON.parse(value); } catch { return null; }
    }
    if (!isPlainObject(obj)) return null;
    const allowed = ['sent', 'followup', 'followup2', 'replied', 'closed'];
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (!allowed.includes(k)) return null;
      const d = cleanValue(['date', 20], v);
      if (!d) return null;
      out[k] = d;
    }
    return JSON.stringify(out);
  }
  if (type === 'jsonText') {
    // History/variants: JSON array ya object, string ya asal value dono chalain
    let obj = value;
    if (typeof value === 'string') {
      if (value.trim() === '') return '{}';
      if (value.length > arg) return null;
      try { obj = JSON.parse(value); } catch { return null; }
    }
    if (!obj || typeof obj !== 'object') return null;
    const s = JSON.stringify(obj);
    return s.length > arg ? null : s;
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
    if (resourceName === 'posts' && field === 'workspace_id'
        && (body[field] === null || body[field] === 0)) {
      out[field] = null; continue;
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
  // Cycle 9 (265): mustaqbil ka analytics record latest ban kar chart
  // kharab karta tha (live refresh par ye rok pehle se thi, manual/API par nahi)
  if (resourceName === 'analytics' && merged.date
      && merged.date > karachiNowString().slice(0, 10)) {
    return { error: 'Analytics date mustaqbil ki nahi ho sakti' };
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

  // Request pehchan + saaf log (issue 79): method, rasta, status, waqt.
  // Token/password/body kabhi log nahi hota.
  let reqSeq = 0;
  app.use((req, res, next) => {
    req.id = `req-${Date.now().toString(36)}-${++reqSeq}`;
    res.set('X-Request-Id', req.id);
    const started = Date.now();
    res.on('finish', () => {
      if (process.env.OMNI_QUIET_LOG !== '1') {
        console.log(`[api] ${req.id} ${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`);
      }
    });
    next();
  });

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

  // Issue 66: had backup import (10 MB) ke barabar; tool sync hisso mein bhejta hai
  app.use(express.json({ limit: '10mb' }));
  // Cycle 8 (244): JSON null/array body par req.body.x crash (500) nahi,
  // saaf validation error ata hai
  app.use((req, res, next) => {
    if (req.body === null || req.body === undefined) req.body = {};
    next();
  });

  // Rate limit (issue 80): per IP, hisaab database mein hai taake restart
  // ya doosray process par limit na uray. Purani entries saaf hoti rehti hain.
  const sweepRateLimits = (now = Date.now()) => {
    db.prepare('DELETE FROM rate_limits WHERE ts < ?').run(now - 15 * 60 * 1000);
  };
  const sweepTimer = setInterval(() => sweepRateLimits(), 60 * 1000);
  sweepTimer.unref();
  app.locals.sweepRateLimits = sweepRateLimits;
  // Purana test/compat: buckets ab database mein hain, ye sirf ginati deta hai
  app.locals.rateLimitCount = () => db.prepare('SELECT COUNT(*) c FROM rate_limits').get().c;

  const rateLimit = (name, max, windowMs) => (req, res, next) => {
    const now = Date.now();
    const key = `${name}:${req.ip}`;
    db.prepare('DELETE FROM rate_limits WHERE key = ? AND ts < ?').run(key, now - windowMs);
    const rows = db.prepare('SELECT ts FROM rate_limits WHERE key = ? ORDER BY ts').all(key);
    if (rows.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((rows[0].ts + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'Bohat zyada requests, thodi dair baad try karo', retryAfter });
    }
    db.prepare('INSERT INTO rate_limits (key, ts) VALUES (?, ?)').run(key, now);
    next();
  };
  // Login/register sakht; /me ka apna alag bucket (page load par bar bar call hota hai,
  // login wali limit kha kar user ko lock nahi karna chahiye)
  app.use('/api/auth/login', rateLimit('auth', 20, 15 * 60 * 1000));
  app.use('/api/auth/register', rateLimit('auth', 20, 15 * 60 * 1000));
  app.use('/api/auth/me', rateLimit('auth-me', 300, 60 * 1000));
  app.use('/api/workspaces/:id/accept', rateLimit('invite-accept', 20, 15 * 60 * 1000));
  app.use('/api/auth/forgot-password', rateLimit('auth-reset', 10, 15 * 60 * 1000));
  app.use('/api/auth/reset-password', rateLimit('auth-reset', 10, 15 * 60 * 1000));
  app.use('/api/auth/verify-email', rateLimit('auth-verify', 20, 15 * 60 * 1000));
  app.use('/api/auth/resend-verify', rateLimit('auth-verify', 20, 15 * 60 * 1000)); // Cycle 8 (231): webhook spam rok
  app.use('/api/share', rateLimit('share-public', 60, 15 * 60 * 1000));
  app.use('/api', rateLimit('api', 300, 60 * 1000));

  const requireAuth = (req, res, next) => {
    const header = req.headers.authorization || '';
    const payload = verifyToken(header.replace(/^Bearer\s+/i, ''), secret);
    if (!payload) return res.status(401).json({ error: 'Login lazmi hai' });
    // Cycle 6 (199/74): delete hua user ya logout/password-change ke baad
    // purana token nahi chalta, token_version milna lazmi hai
    const u = db.prepare('SELECT token_version FROM users WHERE id = ?').get(payload.sub);
    if (!u || (payload.tv || 0) !== u.token_version) {
      return res.status(401).json({ error: 'Login khatam ho gaya hai, dobara login karo' });
    }
    req.userId = payload.sub;
    next();
  };

  // /health asal rasta hai; /api/health puranay tool ke liye alias hai (issue 64)
  app.get(['/health', '/api/health'], (req, res) => {
    try {
      db.prepare('SELECT 1').get();
      // Issue 167: public health mein sirf haal, andar ki ghalti ki tafseel nahi
      const s = getSchedulerState();
      const scheduler = { running: s.running, started_at: s.started_at,
        last_run_at: s.last_run_at, last_results: s.last_results, has_error: Boolean(s.last_error) };
      res.json({ ok: true, service: 'omnisocial-backend', db: true, scheduler });
    } catch {
      res.status(503).json({ ok: false, service: 'omnisocial-backend', db: false });
    }
  });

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

  // Cycle 7 (74): password reset aur email verify. Token database mein
  // sirf hash mein rehta hai, asal token sirf AUTH_WEBHOOK_URL par jata
  // hai (owner apna email service/webhook lagaye). Webhook na ho to bhi
  // jawab aam rehta hai, token API jawab mein kabhi nahi ata. Server
  // chalane walay ke paas reset-password CLI bhi hai.
  const tokenHash = (raw) => crypto.createHash('sha256').update(String(raw)).digest('hex');
  const expiryIso = (mins) => new Date(Date.now() + mins * 60000).toISOString().slice(0, 19).replace('T', ' ');
  const nowIso = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
  async function sendAuthToken(type, email, token, expiresAt) {
    const url = options.authWebhookUrl || process.env.AUTH_WEBHOOK_URL;
    if (!url || !secretUrlOk(url)) return false; // Cycle 8 (240)
    try {
      const doFetch = options.fetchImpl || fetch;
      const r = await doFetch(url, {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/json',
          ...(process.env.AUTH_WEBHOOK_SECRET
            ? { Authorization: `Bearer ${process.env.AUTH_WEBHOOK_SECRET}` } : {}) },
        body: JSON.stringify({ type, email, token, expires_at: expiresAt }),
      });
      return Boolean(r && r.ok);
    } catch { return false; }
  }
  async function issueAuthToken(user, kind) {
    const raw = crypto.randomBytes(32).toString('base64url');
    const mins = kind === 'reset' ? 60 : 24 * 60;
    const expiresAt = expiryIso(mins);
    if (kind === 'reset') {
      db.prepare('UPDATE users SET reset_token_hash = ?, reset_expires_at = ? WHERE id = ?')
        .run(tokenHash(raw), expiresAt, user.id);
    } else {
      db.prepare('UPDATE users SET verify_token_hash = ?, verify_expires_at = ? WHERE id = ?')
        .run(tokenHash(raw), expiresAt, user.id);
    }
    await sendAuthToken(kind === 'reset' ? 'password_reset' : 'email_verify',
      user.email, raw, expiresAt);
    return expiresAt;
  }

  app.post('/api/auth/register', async (req, res) => {
    // Issue 87: live backend par register band karna ho to ALLOW_REGISTRATION=0
    // (ya createApp option registrationOpen:false). Invite se team join phir
    // bhi un bandon ke liye hai jin ka account pehle se hai.
    const regOpen = options.registrationOpen !== undefined
      ? options.registrationOpen : process.env.ALLOW_REGISTRATION !== '0';
    if (!regOpen) return res.status(403).json({ error: 'Is server par naya account band hai. Owner se rabta karo.' });
    const parsed = parseCredentials(req.body, { withName: true });
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const { email, password, name } = parsed;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email sahi nahi hai' });
    if (password.length < 8) return res.status(400).json({ error: 'Password kam az kam 8 characters ho' });
    try {
      // Cycle 6 (211): user + personal workspace aik saath, adhoora account nahi
      db.exec('SAVEPOINT register_user');
      let user;
      try {
        const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
          .run(email, hashPassword(password), name);
        user = { id: Number(info.lastInsertRowid), email, name };
        ensureWorkspace(db, user.id); // personal workspace + owner role
        db.exec('RELEASE register_user');
      } catch (e2) { db.exec('ROLLBACK TO register_user'); db.exec('RELEASE register_user'); throw e2; }
      await issueAuthToken(user, 'verify');
      res.status(201).json({ user: { ...user, email_verified: false },
        token: signToken({ sub: user.id, tv: 0 }, secret) });
    } catch (e) {
      // Issue 80: jawab aam rakho, email pehle se hai ya nahi ye pata na chale
      if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'Account nahi ban saka. Agar pehle account hai to login karo, warna thodi dair baad try karo.' });
      throw e;
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const parsed = parseCredentials(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const { email, password } = parsed;
    const user = db.prepare('SELECT id, email, name, password_hash, token_version, email_verified_at FROM users WHERE email = ?').get(email);
    // User ho ya na ho, dummy hash par bhi scrypt chalta hai: jawab ka waqt aur
    // shakal aik jaisi (timing se email enumeration nahi hoti)
    const ok = verifyPassword(password, user ? user.password_hash : dummyHash);
    if (!user || !ok) {
      return res.status(401).json({ error: 'Email ya password ghalat hai' });
    }
    res.json({ user: { id: user.id, email: user.email, name: user.name,
      email_verified: Boolean(user.email_verified_at) },
      token: signToken({ sub: user.id, tv: user.token_version }, secret) });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, email, name, created_at, email_verified_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User nahi mila' });
    res.json({ user: { ...user, email_verified: Boolean(user.email_verified_at) } });
  });

  // Email verify: token webhook se mila tha, yahan confirm hota hai
  app.post('/api/auth/verify-email', (req, res) => {
    const raw = String((req.body || {}).token || '');
    if (!raw) return res.status(400).json({ error: 'Verify token lazmi hai' });
    const user = db.prepare('SELECT id, verify_expires_at FROM users WHERE verify_token_hash = ?')
      .get(tokenHash(raw));
    if (!user || !user.verify_expires_at || user.verify_expires_at <= nowIso()) {
      return res.status(400).json({ error: 'Verify token sahi nahi hai ya expire ho gaya hai, naya mango' });
    }
    db.prepare(`UPDATE users SET email_verified_at = datetime('now'),
      verify_token_hash = NULL, verify_expires_at = NULL WHERE id = ?`).run(user.id);
    res.json({ ok: true, email_verified: true });
  });
  app.post('/api/auth/resend-verify', requireAuth, async (req, res) => {
    const user = db.prepare('SELECT id, email, email_verified_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User nahi mila' });
    if (user.email_verified_at) return res.json({ ok: true, email_verified: true });
    await issueAuthToken(user, 'verify');
    res.json({ ok: true, email_verified: false,
      message: 'Verify token bhej diya gaya hai (server par AUTH_WEBHOOK_URL laga ho tab email jayegi)' });
  });

  // Password bhool gaya: jawab hamesha aam hai, email hai ya nahi ye
  // pata nahi chalta. Token 1 ghantay mein expire, aik dafa chalta hai.
  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = String((req.body || {}).email || '').trim().toLowerCase();
    const user = email
      ? db.prepare('SELECT id, email FROM users WHERE email = ?').get(email) : null;
    if (user) await issueAuthToken(user, 'reset');
    res.json({ ok: true,
      message: 'Agar is email ka account hai to reset token bhej diya gaya hai. Token 1 ghantay mein expire ho jayega.' });
  });
  app.post('/api/auth/reset-password', (req, res) => {
    const raw = String((req.body || {}).token || '');
    const nextPw = (req.body || {}).new_password;
    if (!raw) return res.status(400).json({ error: 'Reset token lazmi hai' });
    if (typeof nextPw !== 'string' || nextPw.length < 8 || nextPw.length > PASSWORD_MAX) {
      return res.status(400).json({ error: 'Naya password 8 se 128 characters ho' });
    }
    const user = db.prepare('SELECT id, reset_expires_at FROM users WHERE reset_token_hash = ?')
      .get(tokenHash(raw));
    if (!user || !user.reset_expires_at || user.reset_expires_at <= nowIso()) {
      return res.status(400).json({ error: 'Reset token sahi nahi hai ya expire ho gaya hai, naya mango' });
    }
    // Naya password lagtay hi puranay saaray token band (token_version)
    db.prepare(`UPDATE users SET password_hash = ?, token_version = token_version + 1,
      reset_token_hash = NULL, reset_expires_at = NULL WHERE id = ?`)
      .run(hashPassword(nextPw), user.id);
    res.json({ ok: true, message: 'Password badal gaya hai, ab naye password se login karo' });
  });

  // Issue 74: logout server par bhi token band karta hai (saaray devices),
  // password badalna bhi puranay token band kar deta hai. Password bhool
  // jao to server par reset-password CLI hai (email service lagi nahi).
  app.post('/api/auth/logout', requireAuth, (req, res) => {
    db.prepare('UPDATE users SET token_version = token_version + 1 WHERE id = ?').run(req.userId);
    res.json({ ok: true });
  });
  app.post('/api/auth/change-password', requireAuth, (req, res) => {
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.userId);
    const cur = (req.body || {}).current_password;
    const nextPw = (req.body || {}).new_password;
    if (!verifyPassword(cur, user.password_hash)) {
      return res.status(401).json({ error: 'Maujooda password ghalat hai' });
    }
    if (typeof nextPw !== 'string' || nextPw.length < 8 || nextPw.length > PASSWORD_MAX) {
      return res.status(400).json({ error: 'Naya password 8 se 128 characters ho' });
    }
    db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?')
      .run(hashPassword(nextPw), req.userId);
    const tv = db.prepare('SELECT token_version FROM users WHERE id = ?').get(req.userId).token_version;
    res.json({ ok: true, token: signToken({ sub: req.userId, tv }, secret) });
  });

  // Issue 90: apna data export aur account delete (password confirm ke saath)
  app.get('/api/auth/export', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, email, name, created_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User nahi mila' });
    const q = (sql) => db.prepare(sql).all(req.userId);
    res.json({ exported_at: new Date().toISOString(), user,
      posts: q('SELECT * FROM posts WHERE user_id = ? ORDER BY id'),
      accounts: q('SELECT * FROM accounts WHERE user_id = ? ORDER BY id'),
      outreach: q('SELECT * FROM outreach WHERE user_id = ? ORDER BY id'),
      stats: q('SELECT * FROM stats WHERE user_id = ? ORDER BY id'),
      library: q('SELECT * FROM library_items WHERE user_id = ? ORDER BY id'),
      bio: q('SELECT * FROM bio_links WHERE user_id = ? ORDER BY id'),
      workspaces: q(`SELECT w.id, w.name, w.owner_id, m.role FROM workspaces w
        JOIN workspace_members m ON m.workspace_id = w.id WHERE m.user_id = ? ORDER BY w.id`),
      // Token kabhi export nahi hota, sirf connection ka haal
      inbox: q('SELECT * FROM inbox_messages WHERE user_id = ? ORDER BY id'),
      // Cycle 8 (236): share link/comment bhi export mein, token hash kabhi nahi
      share_links: q('SELECT id, post_id, expires_at, revoked, created_at FROM share_links WHERE user_id = ? ORDER BY id'),
      share_comments: q(`SELECT c.id, c.share_id, c.name, c.body, c.decision, c.created_at
        FROM share_comments c JOIN share_links s ON s.id = c.share_id
        WHERE s.user_id = ? ORDER BY c.id`),
      publish_queue: q('SELECT * FROM publish_queue WHERE user_id = ? ORDER BY id'),
      connections: q(`SELECT c.workspace_id, c.provider, c.platform, c.handle, c.status, c.connected_at
        FROM social_connections c JOIN workspace_members m ON m.workspace_id = c.workspace_id
        WHERE m.user_id = ? ORDER BY c.id`),
    });
  });
  app.delete('/api/auth/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User nahi mila' });
    if (!verifyPassword((req.body || {}).password, user.password_hash)) {
      return res.status(401).json({ error: 'Account delete ke liye sahi password lazmi hai' });
    }
    db.exec('BEGIN');
    try {
      // Cycle 7 (219): owner account delete kare to poori team ka
      // workspace cascade se nahi urta. Baqi active member (sab se
      // uncha role) naya owner banta hai; koi na ho tabhi workspace
      // personal samajh kar saath jata hai.
      const owned = db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').all(req.userId);
      for (const ws of owned) {
        const next = db.prepare(
          `SELECT user_id FROM workspace_members
           WHERE workspace_id = ? AND status = 'active' AND user_id IS NOT NULL AND user_id != ?
           ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1
                    WHEN 'editor' THEN 2 ELSE 3 END, id LIMIT 1`).get(ws.id, req.userId);
        if (next) {
          db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(next.user_id, ws.id);
          db.prepare(`UPDATE workspace_members SET role = 'owner'
            WHERE workspace_id = ? AND user_id = ?`).run(ws.id, next.user_id);
          // Team posts ka user_id naye owner par, warna cascade se ur jati theen
          db.prepare('UPDATE posts SET user_id = ? WHERE workspace_id = ? AND user_id = ?')
            .run(next.user_id, ws.id, req.userId);
        }
      }
      // Doosri team (jis ka owner koi aur hai) mein likhi posts bhi
      // cascade se na urain: user_id workspace owner par le jao
      db.prepare(`UPDATE posts SET user_id = (SELECT owner_id FROM workspaces
          WHERE workspaces.id = posts.workspace_id)
        WHERE user_id = ? AND workspace_id IS NOT NULL
          AND EXISTS (SELECT 1 FROM workspaces WHERE workspaces.id = posts.workspace_id
                      AND workspaces.owner_id != ?)`)
        .run(req.userId, req.userId);
      // Doosron ki team mein likhi posts reh jayen, sirf naam ka link toote
      db.prepare('UPDATE posts SET author_id = NULL WHERE author_id = ?').run(req.userId);
      db.prepare('UPDATE posts SET approved_by = NULL WHERE approved_by = ?').run(req.userId);
      db.prepare('UPDATE social_connections SET connected_by = NULL WHERE connected_by = ?').run(req.userId);
      db.prepare('UPDATE workspace_members SET invited_by = NULL WHERE invited_by = ?').run(req.userId);
      db.prepare('UPDATE audit_log SET actor_user_id = NULL WHERE actor_user_id = ?').run(req.userId);
      db.prepare('DELETE FROM users WHERE id = ?').run(req.userId);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    res.json({ ok: true, deleted: true });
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
      // Cycle 6 (201): din Karachi ke hisaab se, server UTC ho tab bhi
      const start = new Date(karachiNowString().slice(0, 10) + 'T00:00:00Z');
      start.setUTCDate(start.getUTCDate() - (days - 1));
      out.where.push('date >= ?');
      out.params.push(start.toISOString().slice(0, 10));
    }
    for (const [key, op] of [['from', '>='], ['to', '<=']]) {
      if (req.query[key]) {
        const v = String(req.query[key]);
        const d = new Date(v + 'T00:00:00Z');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(d) || d.toISOString().slice(0, 10) !== v) {
          return { error: `${key} asal date YYYY-MM-DD ho` };
        }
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
    // Cycle 7 (215): hisaab platform+account par hai. Pehle 4 Instagram
    // accounts aik series mein ghul jatay thay, latest/growth ghalat ata tha.
    const byKey = new Map();
    for (const row of rows) {
      const k = `${row.platform}\n${row.account || ''}`;
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(row);
    }
    const keys = [];
    for (const name of PLATFORMS) {
      if (f.platform && name !== f.platform) continue;
      const accounts = [...byKey.keys()]
        .filter((k) => k.startsWith(name + '\n')).map((k) => k.slice(name.length + 1));
      if (!accounts.length) keys.push([name, '']);
      else accounts.sort().forEach((acc) => keys.push([name, acc]));
    }
    const platforms = keys
      .map(([name, account]) => {
        const series = byKey.get(`${name}\n${account}`) || [];
        const latest = series[series.length - 1] || null;
        const previous = series.length > 1 ? series[series.length - 2] : null;
        const growth = latest && previous ? latest.followers - previous.followers : null;
        return {
          platform: name,
          account,
          records: series.length,
          latest,
          previous,
          growth,
          growthPercent: growth !== null && previous.followers > 0
            ? Math.round((growth / previous.followers) * 1000) / 10 : null,
          engagementRate: latest && latest.reach > 0
            ? Math.round((latest.engagement / latest.reach) * 1000) / 10 : null,
          // Cycle 4 (185): series aakhri 365 record tak, jawab phoolta nahi
          series: series.slice(-365).map((r) => ({
            date: r.date, account: r.account || '', followers: r.followers, reach: r.reach,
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
      `SELECT date, platform, account, followers, reach, engagement, posts_count, source
       FROM stats WHERE ${f.where.join(' AND ')} ORDER BY date, platform, id`
    ).all(...f.params);
    const cell = (v) => {
      let s = String(v ?? '');
      // Cycle 6 (200): spreadsheet formula injection rok, = + - @ se shuru
      // honay wali value text ban jati hai, formula nahi chalti
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = ['date,platform,account,followers,reach,engagement,posts,source',
      ...rows.map((r) => [r.date, r.platform, r.account || '', r.followers, r.reach, r.engagement, r.posts_count, r.source].map(cell).join(',')),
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
    if (!url || !key || !secretUrlOk(url)) { // Cycle 8 (240): key http par nahi jati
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
      // Cycle 8 (246): mustaqbil ki tareekh wala record latest ban kar
      // chart kharab karta tha, wo skip hota hai
      if (data.date > today) { skipped.push({ platform: data.platform, error: 'date mustaqbil ki hai' }); continue; }
      const existing = db.prepare('SELECT id FROM stats WHERE user_id = ? AND platform = ? AND account = ? AND date = ?')
        .get(req.userId, data.platform, data.account || '', data.date);
      if (existing) {
        // Cycle 4 (175): source jo field na bheje, purana number waisa rahe, 0 na ho jaye
        const cur = db.prepare('SELECT * FROM stats WHERE id = ?').get(existing.id);
        const pick = (k) => (data[k] !== undefined ? data[k] : cur[k]);
        db.prepare(`UPDATE stats SET followers = ?, reach = ?, engagement = ?, posts_count = ?, source = 'api'
                    WHERE id = ?`).run(pick('followers'), pick('reach'), pick('engagement'), pick('posts_count'), existing.id);
      } else {
        insertRow(RESOURCES.analytics, req.userId, data);
      }
      const savedKey = data.platform + (data.account ? ' — ' + data.account : '');
      if (!saved.includes(savedKey)) saved.push(savedKey); // Cycle 8 (246): duplicate ginati nahi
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
      // Issue 73: limit/offset + aam filter/search. Default pehle jaisa
      // (5000 tak) taake purana tool na toote; jawab mein total bhi ata hai.
      const limitRaw = req.query.limit === undefined ? 5000 : Number(req.query.limit);
      const offsetRaw = req.query.offset === undefined ? 0 : Number(req.query.offset);
      if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 5000
          || !Number.isInteger(offsetRaw) || offsetRaw < 0) {
        return res.status(400).json({ error: 'limit 1-5000 aur offset 0 ya zyada ho' });
      }
      const where = [], params = [];
      if (name === 'posts') {
        where.push(`(user_id = ? OR workspace_id IN
          (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active'))`);
        params.push(req.userId, req.userId);
      } else if (name !== 'analytics') {
        where.push('user_id = ?'); params.push(req.userId);
      }
      if (name === 'analytics') {
        const f = analyticsFilter(req);
        if (f.error) return res.status(400).json({ error: 'Analytics filter sahi nahi hai (platform ya days check karo)' });
        where.push(...f.where); params.push(...f.params);
      }
      if (req.query.status && ['posts', 'outreach', 'inbox'].includes(name)) {
        const allowed = name === 'posts' ? ['draft', 'review', 'ready', 'posted']
          : name === 'inbox' ? ['new', 'read', 'replied', 'closed']
          : ['sent', 'followup', 'followup2', 'replied', 'closed'];
        if (!allowed.includes(String(req.query.status))) {
          return res.status(400).json({ error: 'status sahi nahi hai' });
        }
        where.push('status = ?'); params.push(String(req.query.status));
      }
      if (req.query.platform && ['posts', 'accounts'].includes(name)) {
        const platform = normPlatform(String(req.query.platform));
        if (!platform) return res.status(400).json({ error: 'Platform sahi nahi hai' });
        where.push('platform = ?'); params.push(platform);
      }
      if (req.query.q) {
        const q = `%${String(req.query.q).slice(0, 120).replace(/[%_]/g, '')}%`;
        const cols = { posts: ['text', 'platform', 'account'], outreach: ['brand'],
          accounts: ['platform', 'handle'], library: ['name', 'content'],
          'bio-links': ['name', 'url'], analytics: ['platform', 'date'],
          inbox: ['sender', 'message', 'platform', 'account'] }[name] || [];
        if (cols.length) {
          where.push(`(${cols.map((c) => `${c} LIKE ?`).join(' OR ')})`);
          cols.forEach(() => params.push(q));
        }
      }
      const order = name === 'analytics' ? 'date DESC, id DESC' : 'id DESC';
      const total = db.prepare(`SELECT COUNT(*) c FROM ${resource.table} WHERE ${where.join(' AND ')}`)
        .get(...params).c;
      const rows = db.prepare(
        `SELECT * FROM ${resource.table} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`
      ).all(...params, limitRaw, offsetRaw);
      res.json({ [name]: rows, total, limit: limitRaw, offset: offsetRaw });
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
      // Issue 158: aik hi brand outreach mein dobara add nahi hota (API par bhi)
      if (name === 'outreach') {
        const dup = db.prepare('SELECT id FROM outreach WHERE user_id = ? AND lower(brand) = lower(?)')
          .get(req.userId, data.brand);
        if (dup) return res.status(409).json({ error: 'Ye brand outreach mein pehle se hai' });
      }
      // Issue 157: aik platform + aik tareekh = aik hi analytics record,
      // dobara aye to update hota hai, duplicate nahi banta
      if (name === 'analytics' && data.platform && data.date) {
        const existing = db.prepare('SELECT * FROM stats WHERE user_id = ? AND platform = ? AND account = ? AND date = ?')
          .get(req.userId, data.platform, data.account || '', data.date);
        if (existing) {
          const cols = Object.keys(data);
          db.prepare(`UPDATE stats SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
            .run(...cols.map((c) => data[c]), existing.id);
          return res.json(db.prepare('SELECT * FROM stats WHERE id = ?').get(existing.id));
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
        // Approval bypass rok (issue 68): workspace se nikaalna ya doosray
        // workspace mein le jana sirf maujooda workspace ka admin/owner karay.
        const curRole = existing.workspace_id
          ? memberRole(db, existing.workspace_id, req.userId) : null;
        if (existing.workspace_id && req.body && req.body.workspace_id !== undefined
            && (req.body.workspace_id || null) !== existing.workspace_id
            && !['admin', 'owner'].includes(curRole)) {
          return res.status(403).json({ error: 'Workspace se nikaalna ya badalna admin ya owner karega' });
        }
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
        } else if (existing.user_id !== req.userId
            && !['admin', 'owner'].includes(curRole)) {
          // Personal post sirf apni; workspace se nikaalna admin/owner kar sakta
          // hai chahe post kisi editor ne banayi ho
          return res.status(404).json({ error: 'Record nahi mila' });
        }
      }
      const { data, error } = validateBody(name, resource, req.body || {}, true, existing);
      if (error) return res.status(400).json({ error });
      // Cycle 8 (234): outreach brand badal kar duplicate banana PUT par
      // bhi rukta hai, sirf POST par nahi
      if (name === 'outreach' && data.brand !== undefined) {
        const dup = db.prepare('SELECT id FROM outreach WHERE user_id = ? AND lower(brand) = lower(?) AND id != ?')
          .get(req.userId, data.brand, existing.id);
        if (dup) return res.status(409).json({ error: 'Ye brand outreach mein pehle se hai' });
      }
      // Cycle 7 (216): editor ready/posted post ka text badlay to post
      // dobara review mein jati hai, approved_by saaf. Pehle approved
      // post chup chaap badal jati thi aur ready hi rehti thi.
      if (name === 'posts' && existing.workspace_id
          && memberRole(db, existing.workspace_id, req.userId) === 'editor'
          && ['ready', 'posted'].includes(existing.status)) {
        const contentFields = ['platform', 'account', 'text', 'comment', 'media',
          'date', 'time', 'recycle', 'variants'];
        const changed = contentFields.some((f) => data[f] !== undefined
          && String(data[f] ?? '') !== String(existing[f] ?? ''));
        if (changed) data.status = 'review';
      }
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
          // Ready se hatay to purana approved_by nahi rehta (216)
          if (data.status !== undefined && data.status !== 'ready'
              && existing.approved_by !== null) {
            db.prepare('UPDATE posts SET approved_by = NULL WHERE id = ?').run(existing.id);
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
    // Cycle 5: due list par bhi limit, jawab kabhi be-had bara nahi
    const limit = req.query.limit === undefined ? 500 : Number(req.query.limit);
    const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
    if (!Number.isInteger(limit) || limit < 1 || limit > 5000
        || !Number.isInteger(offset) || offset < 0) {
      return res.status(400).json({ error: 'limit 1-5000 aur offset 0 ya zyada ho' });
    }
    // Cycle 7 (220): team workspace ki due posts admin/editor ko bhi
    // dikhti hain, sirf banane walay ko nahi
    const where = `(user_id = ? OR workspace_id IN
         (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active'))
       AND status = 'ready' AND date != ''
       AND (date || ' ' || CASE WHEN time = '' THEN '09:00' ELSE time END) <= ?`;
    const total = db.prepare(`SELECT COUNT(*) c FROM posts WHERE ${where}`)
      .get(req.userId, req.userId, karachiNowString()).c;
    const rows = db.prepare(
      `SELECT * FROM posts WHERE ${where} ORDER BY date, time, id LIMIT ? OFFSET ?`
    ).all(req.userId, req.userId, karachiNowString(), limit, offset);
    res.json({ posts: rows, total, limit, offset });
  });

  app.get('/api/queue', requireAuth, (req, res) => {
    // Cycle 4 (183): limit/offset, purani fail row bhi mil sakti hai
    const limit = req.query.limit === undefined ? 200 : Number(req.query.limit);
    const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
    if (!Number.isInteger(limit) || limit < 1 || limit > 1000
        || !Number.isInteger(offset) || offset < 0) {
      return res.status(400).json({ error: 'limit 1-1000 aur offset 0 ya zyada ho' });
    }
    const where = `q.user_id = ? OR p.workspace_id IN
         (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active')`;
    const total = db.prepare(
      `SELECT COUNT(*) c FROM publish_queue q JOIN posts p ON p.id = q.post_id WHERE ${where}`
    ).get(req.userId, req.userId).c;
    const rows = db.prepare(
      `SELECT q.*, p.platform, p.account, p.workspace_id, p.text FROM publish_queue q JOIN posts p ON p.id = q.post_id
       WHERE ${where} ORDER BY q.id DESC LIMIT ? OFFSET ?`
    ).all(req.userId, req.userId, limit, offset);
    res.json({ queue: rows, total, limit, offset });
  });

  // Cycle 4 (179): fail hui post ko dobara line mein lagana. Failed record
  // hat-tay hain, post ready rehti hai, scheduler aglay round mein uthayega.
  app.post('/api/queue/:postId/retry', requireAuth, (req, res) => {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.postId));
    if (!post) return res.status(404).json({ error: 'Post nahi mili' });
    if (post.workspace_id) {
      const role = memberRole(db, post.workspace_id, req.userId);
      if (!['admin', 'owner'].includes(role)) {
        return res.status(403).json({ error: 'Publish dobara lagana admin ya owner karega' });
      }
    } else if (post.user_id !== req.userId) {
      return res.status(404).json({ error: 'Post nahi mili' });
    }
    if (post.status !== 'ready') return res.status(400).json({ error: 'Sirf ready post dobara publish line mein lagti hai' });
    const info = db.prepare("DELETE FROM publish_queue WHERE post_id = ? AND state = 'failed'").run(post.id);
    res.json({ ok: true, cleared: Number(info.changes) });
  });

  // ---- Sync: frontend ka poora local data aik saath save/load ----
  app.get('/api/sync', requireAuth, (req, res) => {
    const q = (sql) => db.prepare(sql).all(req.userId);
    const parseDates = (row) => {
      try { return { ...row, status_dates: JSON.parse(row.status_dates || '{}') }; }
      catch { return { ...row, status_dates: {} }; }
    };
    res.json({
      // Cycle 9 (250): sync sirf personal hai, team post yahan aye to
      // pull par duplicate ban jati thi (team wali alag se mehfooz hai)
      posts: q('SELECT * FROM posts WHERE user_id = ? AND workspace_id IS NULL ORDER BY sort_order, id'),
      accounts: q('SELECT * FROM accounts WHERE user_id = ? ORDER BY id'),
      outreach: q('SELECT * FROM outreach WHERE user_id = ? ORDER BY id').map(parseDates),
      stats: q('SELECT * FROM stats WHERE user_id = ? ORDER BY id'),
      library: q('SELECT * FROM library_items WHERE user_id = ? ORDER BY sort, id'),
      bio: q('SELECT * FROM bio_links WHERE user_id = ? ORDER BY sort, id'),
      inbox: q('SELECT * FROM inbox_messages WHERE user_id = ? ORDER BY id'),
    });
  });

  const SYNC_KEYS = [
    ['posts', 'posts'], ['accounts', 'accounts'], ['outreach', 'outreach'],
    ['stats', 'analytics'], ['library', 'library'], ['bio', 'bio-links'],
    ['inbox', 'inbox'],
  ];

  app.post('/api/sync', requireAuth, (req, res) => {
    const body = req.body;
    if (!isPlainObject(body)) return res.status(400).json({ error: 'Sync data object hona chahiye' });

    // Pehle poori validation, phir delete/insert. Non-array value ya invalid item
    // par kuch bhi wipe/save nahi hota, aur har masla errors mein report hota hai.
    const errors = [];
    // Cycle 6 (207): ghalat/anjaan key chup chaap ignore nahi hoti,
    // warna typo par data save hue baghair ok mil jata tha
    const knownKeys = new Set(SYNC_KEYS.map(([k]) => k));
    for (const k of Object.keys(body)) {
      if (!knownKeys.has(k)) errors.push({ key: k, error: `${k} sync ka hisa nahi hai` });
    }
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
      body[key].forEach((rawItem, index) => {
        let item = rawItem;
        if (isPlainObject(item)) {
          item = { ...item };
          if (resourceName === 'posts' && item.sort_order === undefined
              && Number.isFinite(Number(item.order))) {
            item.sort_order = Math.max(0, Math.round(Number(item.order)));
          }
          if (resourceName === 'outreach') {
            if (item.status_date === undefined && item.statusDate !== undefined) item.status_date = item.statusDate;
            if (item.status_dates === undefined && item.statusDates !== undefined) item.status_dates = item.statusDates;
          }
          if ((resourceName === 'bio-links' || resourceName === 'library')
              && item.sort === undefined) item.sort = index;
        }
        const { data, error } = validateBody(resourceName, resource, item, false);
        if (error) { errors.push({ key, index, error }); return; }
        // Issue 65: server wali id saath aye to wahi record update hoga
        const sid = isPlainObject(rawItem) ? Number(rawItem.server_id || rawItem.id) : NaN;
        if (Number.isInteger(sid) && sid > 0 && sid < 1000000000) data._sync_id = sid;
        if (resourceName === 'accounts') {
          const dupKey = `${data.platform}\n${data.handle || ''}`;
          if (seenAccounts.has(dupKey)) {
            errors.push({ key, index, error: 'Duplicate account (same platform aur handle)' });
            return;
          }
          seenAccounts.add(dupKey);
        }
        if (resourceName === 'posts') delete data.workspace_id; // sync sirf personal data hai
        if (resourceName === 'analytics' && data.platform && data.date) {
          const prevIdx = rows.findIndex((r) => r.platform === data.platform
            && (r.account || '') === (data.account || '') && r.date === data.date);
          if (prevIdx >= 0) rows.splice(prevIdx, 1); // aakhri record jeet-ta hai, duplicate nahi
        }
        if (resourceName === 'outreach'
            && rows.some((r) => String(r.brand).toLowerCase() === String(data.brand).toLowerCase())) {
          errors.push({ key, index, error: 'Duplicate brand outreach mein hai' });
          return;
        }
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
        // Issue 65: pehchan wala record update hota hai, delete+dobara nahi
        // banta. Is se post ki id, created_at/author aur publish queue ki
        // history mehfooz rehti hai. Jo record sync mein nahi aya, sirf
        // wahi delete hota hai. Team wali posts sync se nahi urti.
        const personalWhere = resourceName === 'posts'
          ? 'user_id = ? AND workspace_id IS NULL' : 'user_id = ?';
        const existingRows = db.prepare(
          `SELECT * FROM ${resource.table} WHERE ${personalWhere}`).all(req.userId);
        const byId = new Map(existingRows.map((r) => [r.id, r]));
        const claimed = new Set();
        const naturalKey = (d) => resourceName === 'posts'
          ? [d.platform, d.account || '', d.text, d.date || ''].join('\n')
          : resourceName === 'outreach' ? String(d.brand).toLowerCase()
          : resourceName === 'accounts' ? `${d.platform}\n${d.handle || ''}`
          : resourceName === 'analytics' ? `${d.platform || ''}\n${d.account || ''}\n${d.date || ''}`
          : resourceName === 'inbox' ? `${d.platform || ''}\n${d.sender || ''}\n${d.message || ''}`
          : resourceName === 'bio-links' ? `${d.name}\n${d.url}`
          : resourceName === 'library' ? `${d.kind}\n${d.name}` : null;
        const byNatural = new Map();
        for (const r of existingRows) {
          const k = naturalKey(r);
          if (k && !byNatural.has(k)) byNatural.set(k, r);
        }
        for (const raw of prepared[key]) {
          const { _sync_id, ...data } = raw;
          let match = (_sync_id && byId.get(_sync_id) && !claimed.has(_sync_id))
            ? byId.get(_sync_id) : null;
          if (!match) {
            const k = naturalKey(data);
            const cand = k ? byNatural.get(k) : null;
            if (cand && !claimed.has(cand.id)) match = cand;
          }
          if (match) {
            claimed.add(match.id);
            const cols = Object.keys(data);
            if (cols.length) {
              db.prepare(`UPDATE ${resource.table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
                .run(...cols.map((c) => data[c]), match.id);
            }
          } else {
            insertRow(resource, req.userId, data);
          }
        }
        // Sirf wo puranay record delete hotay hain jo sync mein aye hi nahi
        for (const r of existingRows) {
          if (!claimed.has(r.id)) db.prepare(`DELETE FROM ${resource.table} WHERE id = ?`).run(r.id);
        }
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


  // ---- Client share link (142): sirf dekhne wala link, comment/approve ----
  // Token hash mein save hota hai, 14 din mein expire, kabhi bhi band ho
  // sakta hai. Public jawab mein sirf post ki asal cheezain hain, koi
  // token/account/team ki andar wali baat nahi.
  const sharePostView = (post) => ({
    platform: post.platform, account: post.account, text: post.text,
    comment: post.comment, media: post.media, date: post.date,
    time: post.time, status: post.status,
  });
  const findShare = (raw) => {
    if (!raw || String(raw).length > 200) return null;
    const row = db.prepare(
      `SELECT s.*, p.platform, p.account, p.text, p.comment, p.media,
              p.date, p.time, p.status, p.workspace_id, p.user_id AS post_user_id
       FROM share_links s JOIN posts p ON p.id = s.post_id
       WHERE s.token_hash = ?`).get(tokenHash(String(raw)));
    if (!row || row.revoked || row.expires_at <= nowIso()) return null;
    return row;
  };
  app.post('/api/posts/:id/share', requireAuth, (req, res) => {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id));
    if (!post) return res.status(404).json({ error: 'Post nahi mili' });
    if (post.workspace_id) {
      const role = memberRole(db, post.workspace_id, req.userId);
      const mine = post.author_id === req.userId || post.user_id === req.userId;
      if (!role || role === 'viewer' || (role === 'editor' && !mine)) {
        return res.status(403).json({ error: 'Is post ka share link banane ki ijazat nahi hai' });
      }
    } else if (post.user_id !== req.userId) {
      return res.status(404).json({ error: 'Post nahi mili' });
    }
    const daysRaw = Number((req.body || {}).days || 14);
    const days = Number.isInteger(daysRaw) && daysRaw >= 1 && daysRaw <= 90 ? daysRaw : 14;
    const raw = crypto.randomBytes(32).toString('base64url');
    const expiresAt = expiryIso(days * 24 * 60);
    const info = db.prepare(
      'INSERT INTO share_links (post_id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)')
      .run(post.id, req.userId, tokenHash(raw), expiresAt);
    if (post.workspace_id) {
      audit(db, post.workspace_id, req.userId, 'post.shared', `post ${post.id}`);
    }
    res.status(201).json({ id: Number(info.lastInsertRowid), token: raw,
      expires_at: expiresAt,
      note: 'Ye link jis ke paas hai wo post dekh kar comment ya approve kar sakta hai. Link dobara nahi dikhega.' });
  });
  app.delete('/api/share/:id', requireAuth, (req, res) => {
    const info = db.prepare(
      'UPDATE share_links SET revoked = 1 WHERE id = ? AND user_id = ? AND revoked = 0')
      .run(Number(req.params.id), req.userId);
    if (!info.changes) return res.status(404).json({ error: 'Share link nahi mila' });
    res.json({ ok: true, revoked: true });
  });
  app.get('/api/share/:token', (req, res) => {
    const row = findShare(req.params.token);
    if (!row) return res.status(404).json({ error: 'Ye link ab kaam nahi karta, naya link mango' });
    const comments = db.prepare(
      `SELECT name, body, decision, created_at FROM share_comments
       WHERE share_id = ? ORDER BY id`).all(row.id);
    res.json({ post: sharePostView(row), expires_at: row.expires_at, comments });
  });
  app.post('/api/share/:token/comment', (req, res) => {
    const row = findShare(req.params.token);
    if (!row) return res.status(404).json({ error: 'Ye link ab kaam nahi karta, naya link mango' });
    // Cycle 8 (247): ghalat type/decision chup chaap comment nahi banta
    const rawName = (req.body || {}).name, rawBody = (req.body || {}).body;
    if ((rawName !== undefined && typeof rawName !== 'string')
        || (rawBody !== undefined && typeof rawBody !== 'string')) {
      return res.status(400).json({ error: 'Naam aur comment text mein likho' });
    }
    if ((req.body || {}).decision !== undefined
        && !['comment', 'approve', 'changes'].includes(req.body.decision)) {
      return res.status(400).json({ error: 'Decision comment, approve ya changes ho' });
    }
    const name = String(rawName || '').trim().slice(0, 80);
    const body = String(rawBody || '').trim().slice(0, 2000);
    const decision = (req.body || {}).decision || 'comment';
    if (!body && decision === 'comment') {
      return res.status(400).json({ error: 'Comment likho, ya approve/changes chuno' });
    }
    const count = db.prepare('SELECT COUNT(*) c FROM share_comments WHERE share_id = ?')
      .get(row.id).c;
    if (count >= 200) return res.status(429).json({ error: 'Is link par bohat comment aa gaye hain' });
    db.prepare('INSERT INTO share_comments (share_id, name, body, decision) VALUES (?, ?, ?, ?)')
      .run(row.id, name, body, decision);
    // Cycle 8 (235): approve/changes ka asal asar post par bhi parta hai.
    // Approve: date ho to ready (posted wapis nahi ata). Changes: ready
    // post review mein wapis. Personal post par bhi audit record banta hai.
    let postStatus = row.status;
    if (decision === 'approve' && row.date && ['draft', 'review'].includes(row.status)) {
      db.prepare("UPDATE posts SET status = 'ready' WHERE id = ?").run(row.post_id);
      postStatus = 'ready';
    } else if (decision === 'changes' && row.status === 'ready') {
      db.prepare("UPDATE posts SET status = 'review', approved_by = NULL WHERE id = ?").run(row.post_id);
      postStatus = 'review';
    }
    audit(db, row.workspace_id || null, null, 'post.share_' + decision,
      `post ${row.post_id}`, (name ? name + ': ' : '') + body.slice(0, 200));
    res.status(201).json({ ok: true, decision, post_status: postStatus });
  });

  // Social connections + team workspaces (connect-team.js)
  registerConnectTeam(app, db, {
    requireAuth,
    key: loadKey(options.encryptionKey, secret),
    fetchImpl: options.fetchImpl,
    allowDirectToken: options.allowDirectToken,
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
