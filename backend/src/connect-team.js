// Social connections (aik baar connect, marzi se disconnect) + Team workspaces
// Usool:
// - OAuth token kabhi frontend ko wapis nahi jata, database mein AES-256-GCM encrypted hai
// - BulkPublish mode mein asal OAuth token BulkPublish ke paas rehta hai, hum sirf
//   provider reference (external account id) save karte hain, token humaray paas ata hi nahi
// - Disconnect par token foran delete, status disconnected, audit log mein entry
// - Token expire ho to refresh hook chalta hai; refresh na ho sakay to sirf usi
//   account par reconnect_needed lagta hai, baqi accounts chaltay rehtay hain
const crypto = require('crypto');
const { encryptToken, decryptToken, hashState } = require('./crypto-box');

const PLATFORMS = ["Instagram", "Facebook Page", "Facebook Group", "LinkedIn Profile", "LinkedIn Page", "YouTube", "TikTok", "X (Twitter)", "Threads", "Pinterest", "Snapchat", "WhatsApp Business", "Telegram Channel", "Discord", "Reddit", "Google Business Profile", "Bluesky", "Mastodon", "Tumblr"];
const ROLES = ['owner', 'admin', 'editor', 'viewer'];
const ROLE_RANK = { viewer: 1, editor: 2, admin: 3, owner: 4 };
const PROVIDERS = ['bulkpublish', 'upload-post', 'manual'];
// Env naam ka saaf usool (issue 76): upload-post -> UPLOAD_POST_*
// Cycle 8 (240): jis URL par key/token jata hai wo https ho (localhost
// test ke liye chalta hai), http par secret saaf safar nahi karta
const secretUrlOk = (url) => {
  try { const u = new URL(url);
    // Cycle 12 (333): password wala URL secret bhejne ke liye nahi chalta
    return !u.username && !u.password
      && (u.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(u.hostname));
  } catch { return false; }
};
// Cycle 10 (275): rastay/body wala id '0x1' ya true se record 1 nahi khulta
const strictId = (v) => {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 1000000000) return v;
  if (typeof v === 'string' && /^\d+$/.test(v)) {
    const n = Number(v);
    if (n >= 1 && n <= 1000000000) return n;
  }
  return null;
};
// Cycle 11 (302): provider ka jawab be-had bara ho to pehle had check
async function readJsonCapped(res) {
  if (res && typeof res.text === 'function') {
    const txt = await res.text();
    if (txt.length > 1000000) throw new Error('Provider ka jawab bohat bara hai');
    try { return JSON.parse(txt); } catch { return {}; }
  }
  return res.json().catch(() => ({}));
}
const providerEnv = (provider, suffix, env = process.env) =>
  env[`${String(provider).toUpperCase().replace(/-/g, '_')}_${suffix}`] || '';

function audit(db, workspaceId, actorId, action, target, detail = '') {
  db.prepare('INSERT INTO audit_log (workspace_id, actor_user_id, action, target, detail) VALUES (?, ?, ?, ?, ?)')
    .run(workspaceId || null, actorId || null, action, String(target || '').slice(0, 200), String(detail || '').slice(0, 500));
}

// Har user ka aik personal workspace, pehli dafa khud ban jata hai
function ensureWorkspace(db, userId) {
  // Cycle 11 (308): personal workspace wohi hai jis ka owner khud ho.
  // Pehle sab se pehla workspace milta tha, doosri team mein invite
  // honay par connections wahan ja sakti theen.
  const existing = db.prepare(
    `SELECT w.* FROM workspaces w JOIN workspace_members m ON m.workspace_id = w.id
     WHERE m.user_id = ? AND m.status = 'active' AND w.owner_id = ?
     ORDER BY w.id LIMIT 1`
  ).get(userId, userId);
  if (existing) return existing;
  const user = db.prepare('SELECT email, name FROM users WHERE id = ?').get(userId);
  const info = db.prepare('INSERT INTO workspaces (name, owner_id) VALUES (?, ?)')
    .run('Meri team', userId);
  const workspaceId = Number(info.lastInsertRowid);
  db.prepare(
    `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at)
     VALUES (?, ?, ?, 'owner', 'active', datetime('now'))`
  ).run(workspaceId, userId, user ? user.email : '');
  audit(db, workspaceId, userId, 'workspace.created', 'Meri team');
  return db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId);
}

function memberRole(db, workspaceId, userId) {
  // Cycle 14 (378): true/[1]/'0x1' Number() se workspace 1 nahi khulta
  const id = strictId(workspaceId);
  if (!id) return null;
  const row = db.prepare(
    `SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
  ).get(id, userId);
  return row ? row.role : null;
}

// Cycle 5: expiry kabhi 'YYYY-MM-DD HH:MM:SS' (UTC) kabhi ISO '...Z' ati hai;
// dono ko asal waqt mein badlo, ghalat string par null (expire nahi mana jata)
function parseExpiry(value) {
  if (!value) return null;
  const raw = String(value).trim();
  const d = new Date(raw.replace(' ', 'T') + (/Z$|[+-]\d{2}:?\d{2}$/.test(raw) ? '' : 'Z'));
  return isNaN(d) ? null : d;
}
const expiryState = (row) => {
  const exp = parseExpiry(row.token_expires_at);
  if (!exp || row.status !== 'connected') return null;
  const ms = exp - new Date();
  if (ms <= 0) return 'expired';
  if (ms <= 7 * 24 * 3600 * 1000) return 'expiring_soon';
  return 'ok';
};

const publicConnection = (row) => ({
  id: row.id,
  workspace_id: row.workspace_id,
  provider: row.provider,
  platform: row.platform,
  handle: row.handle,
  status: row.status,
  scopes: row.scopes,
  token_expires_at: row.token_expires_at,
  has_token: !!row.access_token_enc,
  connected_at: row.connected_at,
  last_checked_at: row.last_checked_at,
  last_refreshed_at: row.last_refreshed_at,
  updated_at: row.updated_at,
  pending_reconnect: Boolean(row.state_hash) && row.status === 'connected',
  expiry_state: expiryState(row),
});

// Expiry check: token guzar gaya aur refresh token nahi, to reconnect_needed
function markExpired(db, row) {
  if (row.status !== 'connected' || !row.token_expires_at) return row;
  const exp = parseExpiry(row.token_expires_at);
  if (!exp || exp > new Date()) return row;
  if (row.refresh_token_enc) return row; // refresh hook sambhal lega
  db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ? AND status = 'connected'`).run(row.id);
  audit(db, row.workspace_id, row.connected_by, 'connection.expired', `${row.platform} ${row.handle}`, 'Token expire, refresh token nahi tha');
  return { ...row, status: 'reconnect_needed' };
}

// Refresh hook: expiry se pehle ya expire honay par provider se naya token.
// Provider ka refresh endpoint env se ata hai (BULKPUBLISH_REFRESH_URL waghera),
// code mein koi provider URL hardcode nahi. Endpoint na ho ya fail ho to
// sirf yehi account reconnect_needed hota hai.
async function refreshConnection(db, row, { key, fetchImpl = fetch, env = process.env } = {}) {
  const refreshToken = decryptToken(row.refresh_token_enc, key);
  const rawUrl = providerEnv(row.provider, 'REFRESH_URL', env) || env.TOKEN_REFRESH_URL || '';
  const url = rawUrl && secretUrlOk(rawUrl) ? rawUrl : '';
  if (!refreshToken || !url) {
    const expAt = parseExpiry(row.token_expires_at);
    if (expAt && expAt <= new Date()) {
      db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ? AND status = ? AND refresh_token_enc IS ?`).run(row.id, row.status, row.refresh_token_enc);
      audit(db, row.workspace_id, row.connected_by, 'connection.reconnect_needed', `${row.platform} ${row.handle}`, 'Refresh route nahi mila');
      return { ok: false, status: 'reconnect_needed' };
    }
    return { ok: true, status: row.status, note: 'Token abhi valid hai, refresh ki zaroorat nahi' };
  }
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: refreshToken, platform: row.platform }),
    });
    const data = await readJsonCapped(res);
    if (!res.ok || typeof data.access_token !== 'string' || !data.access_token) throw new Error(`Provider jawab: ${res.status}`);
    // Cycle 6 (204): ghalat expires_in par purani expiry rehti hai,
    // connection be-wajah reconnect par nahi jata
    const secs = Number(data.expires_in);
    const expiresAt = Number.isFinite(secs) && secs > 0 && secs <= 10 * 365 * 24 * 3600
      ? new Date(Date.now() + secs * 1000).toISOString().slice(0, 19).replace('T', ' ')
      : row.token_expires_at;
    // Cycle 10 (276): refresh chaltay hue disconnect ho jaye to naya
    // token wapis zinda nahi hota. Update sirf tab jab haal aur purana
    // refresh token waisa hi ho jaisa refresh shuru honay par tha.
    const upd = db.prepare(
      `UPDATE social_connections SET access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
       token_expires_at = ?, status = 'connected', last_refreshed_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ? AND status = ? AND refresh_token_enc IS ?`
    ).run(encryptToken(data.access_token, key),
      typeof data.refresh_token === 'string' && data.refresh_token
        ? encryptToken(data.refresh_token, key) : null,
      expiresAt, row.id, row.status, row.refresh_token_enc);
    if (!upd.changes) {
      const cur = db.prepare('SELECT status FROM social_connections WHERE id = ?').get(row.id);
      return { ok: false, status: cur ? cur.status : 'disconnected',
        note: 'Connection beech mein badal gaya, naya token save nahi kiya' };
    }
    audit(db, row.workspace_id, row.connected_by, 'connection.refreshed', `${row.platform} ${row.handle}`);
    return { ok: true, status: 'connected' };
  } catch (e) {
    // Cycle 9 (256): token abhi valid ho aur provider aik dafa jawab na
    // de to account reconnect par nahi jata, connected rehta hai.
    // last_checked_at lagta hai taake scheduler har minute dobara na maray.
    const expAt = parseExpiry(row.token_expires_at);
    const stillValid = expAt && expAt > new Date();
    if (stillValid) {
      db.prepare(`UPDATE social_connections SET last_checked_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND status = ? AND refresh_token_enc IS ?`).run(row.id, row.status, row.refresh_token_enc);
      audit(db, row.workspace_id, row.connected_by, 'connection.refresh_failed', `${row.platform} ${row.handle}`, e.message + ' (token abhi valid hai, connected raha)');
      return { ok: false, status: 'connected', note: 'Refresh nahi hua lekin token abhi valid hai, account connected raha' };
    }
    db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', last_checked_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND status = ? AND refresh_token_enc IS ?`).run(row.id, row.status, row.refresh_token_enc);
    audit(db, row.workspace_id, row.connected_by, 'connection.refresh_failed', `${row.platform} ${row.handle}`, e.message);
    return { ok: false, status: 'reconnect_needed' };
  }
}

// Scheduler se chalta hai: jin tokens ki expiry qareeb hai, pehle hi refresh kar do
async function refreshDueConnections(db, opts = {}) {
  // Cycle 6 (203): expiry ISO 'T...Z' shakal mein string compare se
  // choot jati thi, ab asal waqt mein badal kar jaanch hoti hai
  const soon = Date.now() + 24 * 3600 * 1000;
  const rows = db.prepare(
    `SELECT * FROM social_connections WHERE status = 'connected' AND refresh_token_enc IS NOT NULL
     AND token_expires_at IS NOT NULL`
  ).all().filter((r) => {
    const e = parseExpiry(r.token_expires_at);
    if (!e || e.getTime() > soon) return false;
    // Cycle 9 (256): fail honay ke baad 1 ghanta ruk kar dobara try,
    // har minute provider ko nahi marna (expire ho chuka ho to foran)
    if (e.getTime() > Date.now() && r.last_checked_at) {
      const checked = parseExpiry(r.last_checked_at);
      if (checked && Date.now() - checked.getTime() < 3600 * 1000) return false;
    }
    return true;
  });
  const results = [];
  for (const row of rows) results.push({ id: row.id, ...(await refreshConnection(db, row, opts)) });
  return results;
}

function registerConnectTeam(app, db, { requireAuth, key, fetchImpl, allowDirectToken } = {}) {
  const workspaceFor = (req, res, minRole = 'viewer') => {
    // Cycle 6 (206): rasta wala id pehle, body/query usay badal nahi sakte
    // Cycle 8 (233): ghalat id (abc/0) par chup chaap personal workspace
    // nahi khulta, saaf 404 ata hai
    const rawId = req.params.id || req.body?.workspace_id || req.query.workspace_id;
    // Cycle 9 (257): true/[1]/'0x1' Number() se 1 ban jatay thay, ghalat
    // type wala id workspace 1 khol deta tha. Sirf asal integer ya digits.
    const idOk = (typeof rawId === 'number' && Number.isInteger(rawId) && rawId >= 1)
      || (typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId) >= 1);
    if (rawId !== undefined && rawId !== null && rawId !== '' && !idOk) {
      res.status(404).json({ error: 'Workspace nahi mila' }); return null;
    }
    const workspaceId = Number(rawId) || null;
    const ws = workspaceId
      ? db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId)
      : ensureWorkspace(db, req.userId);
    if (!ws) { res.status(404).json({ error: 'Workspace nahi mila' }); return null; }
    const role = memberRole(db, ws.id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK[minRole]) {
      res.status(403).json({ error: 'Is workspace mein ye karne ki ijazat nahi hai' });
      return null;
    }
    return { ws, role };
  };

  // ---------- Connections ----------
  app.get('/api/connections', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res);
    if (!ctx) return;
    const rows = db.prepare('SELECT * FROM social_connections WHERE workspace_id = ? ORDER BY platform, handle')
      .all(ctx.ws.id).map((r) => publicConnection(markExpired(db, r)));
    res.json({ workspace_id: ctx.ws.id, role: ctx.role, connections: rows });
  });

  // Step 1: connect shuru karo. Jawab mein provider ka connect page aur aik state
  // milta hai. Asad wahan aik baar OAuth approve karta hai, bas.
  app.post('/api/connections/start', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    // Cycle 9 (258): object/array String() se '[object Object]' handle ban
    // jata tha. Type sakht hai, jaisay baqi API par hai.
    if ((req.body.platform !== undefined && typeof req.body.platform !== 'string')
        || (req.body.handle !== undefined && typeof req.body.handle !== 'string')
        || (req.body.provider !== undefined && typeof req.body.provider !== 'string')) {
      return res.status(400).json({ error: 'Platform, handle aur provider text mein likho' });
    }
    const platform = String(req.body.platform || '');
    // Cycle 12 (341): lamba handle chup chaap kat kar doosra account
    // nahi banta, saaf mana hai
    if (String(req.body.handle || '').trim().length > 120) {
      return res.status(400).json({ error: 'Account handle 120 characters ke andar rakho' });
    }
    const handle = String(req.body.handle || '').trim();
    const provider = String(req.body.provider || 'bulkpublish').toLowerCase();
    if (!PLATFORMS.includes(platform)) return res.status(400).json({ error: 'Platform sahi nahi hai' });
    if (!PROVIDERS.includes(provider)) return res.status(400).json({ error: 'Provider sahi nahi hai (bulkpublish, upload-post ya manual)' });
    if (!handle.trim()) return res.status(400).json({ error: 'Account handle lazmi hai, baghair handle konsa account connect hoga ye saaf nahi' });
    const state = crypto.randomBytes(24).toString('base64url');
    // Cycle 14 (377): '@handle' aur 'handle' aik hi connection hai,
    // doosri row ban kar guard ko kai account nahi dikhati
    const existing = db.prepare(
      `SELECT * FROM social_connections WHERE workspace_id = ? AND platform = ?
       AND lower(ltrim(handle, '@')) = lower(ltrim(?, '@')) ORDER BY id LIMIT 1`
    ).get(ctx.ws.id, platform, handle);
    let id;
    if (existing) {
      id = existing.id;
      // Cycle 12 (326): chalta connection doosray provider par le
      // jane se purana token/external id naye provider ke naam lag
      // jata tha aur status connected hi rehta tha. Provider badalna
      // hai to pehle disconnect karo, phir naye provider se connect.
      if (existing.status === 'connected' && existing.provider !== provider) {
        return res.status(409).json({
          error: `Ye account pehle se ${existing.provider} se connected hai. Provider badalna hai to pehle disconnect karo, phir ${provider} se connect karo.`,
        });
      }
      // Issue 161: chalta hua connection dobara connect shuru karne par
      // pending nahi hota; purana connected haal mehfooz rehta hai jab tak
      // naya connect mukammal na ho jaye (beech mein cancel ho to purana chalega).
      db.prepare(
        `UPDATE social_connections SET provider = ?,
         status = CASE WHEN status = 'connected' THEN 'connected' ELSE 'pending' END,
         state_hash = ?, state_expires_at = datetime('now', '+30 minutes'),
         connected_by = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(provider, hashState(state), req.userId, id);
    } else {
      const info = db.prepare(
        `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status, state_hash, state_expires_at)
         VALUES (?, ?, ?, ?, ?, 'pending', ?, datetime('now', '+30 minutes'))`
      ).run(ctx.ws.id, req.userId, provider, platform, handle, hashState(state));
      id = Number(info.lastInsertRowid);
    }
    audit(db, ctx.ws.id, req.userId, 'connection.started', `${platform} ${handle}`);
    const connectUrl = providerEnv(provider, 'CONNECT_URL')
      || (provider === 'bulkpublish' ? 'https://app.bulkpublish.com' : provider === 'upload-post' ? 'https://www.upload-post.com' : '');
    res.json({ connection_id: id, workspace_id: ctx.ws.id, platform, handle, provider, connect_url: connectUrl, state });
  });

  // Step 2: OAuth approve honay ke baad connection save. Do tareeqay:
  // (a) provider reference: token provider (BulkPublish) ke paas rehta hai,
  //     hum sirf external_account_id save karte hain
  // (b) direct token: access/refresh token encrypted save hota hai, kabhi wapis nahi jata
  app.post('/api/connections/complete', requireAuth, async (req, res) => {
    const id = strictId(req.body.connection_id);
    const row = id ? db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id) : null;
    if (!row) return res.status(404).json({ error: 'Connection nahi mila' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.admin) {
      return res.status(403).json({ error: 'Connect karne ki ijazat nahi hai' });
    }
    // Cycle 9 (258): complete par bhi type sakht, object token/scopes
    // '[object Object]' ban kar save nahi hotay
    for (const f of ['state', 'external_account_id', 'access_token', 'refresh_token', 'scopes']) {
      if (req.body[f] !== undefined && req.body[f] !== null && typeof req.body[f] !== 'string') {
        return res.status(400).json({ error: `${f} text mein bhejo` });
      }
    }
    // Cycle 13 (349): lambi value chup chaap kat kar doosri pehchan
    // nahi banti, aur be-had bara token encrypted save nahi hota
    if (String(req.body.external_account_id || '').length > 200
        || String(req.body.scopes || '').length > 500
        || String(req.body.access_token || '').length > 8192
        || String(req.body.refresh_token || '').length > 8192
        || String(req.body.state || '').length > 200) {
      return res.status(400).json({ error: 'Connect ki maloomat bohat lambi hai, dobara shuru karo' });
    }
    if (!req.body.state || hashState(req.body.state) !== row.state_hash) {
      return res.status(400).json({ error: 'State match nahi hua, connect dobara shuru karo' });
    }
    if (row.state_expires_at && row.state_expires_at <= new Date().toISOString().slice(0, 19).replace('T', ' ')) {
      return res.status(400).json({ error: 'Connect ka waqt guzar gaya (30 minute), dobara shuru karo' });
    }
    // Issue 89: direct token browser se hota hua server nahi ayega. Default
    // band hai; sirf apnay server par jaan boojh kar ALLOW_DIRECT_TOKEN=1 ho
    // tab khulta hai. Aam rasta provider verify (server se server) hai.
    if ((req.body.access_token || req.body.refresh_token)
        && !(allowDirectToken || process.env.ALLOW_DIRECT_TOKEN === '1')) {
      return res.status(400).json({
        error: 'Direct token browser se nahi liya jata. Provider par connect karke verify wala rasta istemal karo, token provider ke paas rahega.',
        status: row.status,
      });
    }
    // Issue 51: sirf OK dabane se connected nahi lagta. Ya direct token aye
    // (encrypted save hota hai), ya provider ka verify endpoint server se
    // confirm kare ke ye account asal mein connect hai. Dono na hon to
    // connection pending rehta hai, jhoota connected nahi lagta.
    let verifiedExternalId = '';
    if (!req.body.access_token) {
      const verifyUrlRaw = providerEnv(row.provider, 'VERIFY_URL');
      const verifyUrl = verifyUrlRaw && secretUrlOk(verifyUrlRaw) ? verifyUrlRaw : '';
      if (!verifyUrl) {
        audit(db, row.workspace_id, req.userId, 'connection.unverified', `${row.platform} ${row.handle}`,
          'Provider verify route set nahi, connected nahi lagaya');
        return res.status(409).json({
          error: 'Provider se connection confirm nahi ho saka. Backend .env mein '
            + `${String(row.provider).toUpperCase().replace(/-/g, '_')}_VERIFY_URL lagao, `
            + 'Tab tak ye pending hai, connected nahi.',
          status: row.status,
        });
      }
      try {
        const doFetch = fetchImpl || fetch;
        const vr = await doFetch(verifyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json',
            // Cycle 6 (202): har provider ko usi ki key jati hai,
            // BulkPublish ki key doosray provider ko kabhi nahi
            ...(providerEnv(row.provider, 'API_KEY') ? { Authorization: `Bearer ${providerEnv(row.provider, 'API_KEY')}` } : {}) },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ platform: row.platform, handle: row.handle,
            external_account_id: String(req.body.external_account_id || '') }),
        });
        const vdata = await readJsonCapped(vr);
        const handleOk = !vdata.handle
          || String(vdata.handle).toLowerCase().replace(/^@/, '') === String(row.handle).toLowerCase().replace(/^@/, '');
        // Cycle 7 (222): provider doosray platform ka account confirm
        // kare to connected nahi lagta
        const platformOk = !vdata.platform
          || String(vdata.platform).toLowerCase() === String(row.platform).toLowerCase();
        if (!vr.ok || vdata.ok !== true || !handleOk || !platformOk) {
          audit(db, row.workspace_id, req.userId, 'connection.unverified', `${row.platform} ${row.handle}`,
            'Provider ne account confirm nahi kiya');
          return res.status(409).json({
            error: 'Provider ne ye account connected confirm nahi kiya. Provider par pehle connect karo, phir yahan dobara try karo.',
            status: row.status,
          });
        }
        // Cycle 13 (349): provider object/array bheje to
        // '[object Object]' pehchan ban kar save nahi hoti
        const rawExt = vdata.external_account_id ?? vdata.account_id ?? '';
        if ((typeof rawExt !== 'string' && typeof rawExt !== 'number')
            || String(rawExt).length > 200) {
          return res.status(409).json({
            error: 'Provider ne account ki pehchan sahi shakal mein nahi bheji, connected nahi lagaya.',
            status: row.status,
          });
        }
        verifiedExternalId = String(rawExt);
      } catch (e) {
        return res.status(502).json({ error: 'Provider verify tak nahi pahuncha, connected nahi lagaya. Dobara try karo.' });
      }
    }
    // (verifiedExternalId verify walay rastay se ata hai)
    // Cycle 5: expires_in number ho aur token_expires_at asal tareekh ho,
    // warna ghalat expiry connection ko foran expire dikha deti thi
    let expiresAt = null;
    if (req.body.expires_in !== undefined && req.body.expires_in !== null && req.body.expires_in !== '') {
      const secs = req.body.expires_in;
      if (typeof secs !== 'number' || !Number.isFinite(secs) || secs <= 0 || secs > 10 * 365 * 24 * 3600) {
        return res.status(400).json({ error: 'expires_in sahi number nahi hai' });
      }
      expiresAt = new Date(Date.now() + secs * 1000).toISOString().slice(0, 19).replace('T', ' ');
    } else if (req.body.token_expires_at) {
      const parsed = parseExpiry(req.body.token_expires_at);
      if (!parsed) return res.status(400).json({ error: 'token_expires_at asal tareekh nahi hai' });
      expiresAt = parsed.toISOString().slice(0, 19).replace('T', ' ');
    }
    db.prepare(
      `UPDATE social_connections SET status = 'connected', state_hash = NULL, state_expires_at = NULL,
       external_account_id = ?, access_token_enc = ?, refresh_token_enc = ?,
       token_expires_at = ?, scopes = ?, connected_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ? AND state_hash = ?`
    ).run(
      String((typeof verifiedExternalId === 'string' && verifiedExternalId)
        || req.body.external_account_id || row.handle || ''),
      req.body.access_token ? encryptToken(req.body.access_token, key) : null,
      req.body.refresh_token ? encryptToken(req.body.refresh_token, key) : null,
      expiresAt, String(req.body.scopes || ''), id, row.state_hash
    );
    // Cycle 4 (181): do complete aik saath ayen to sirf pehla jeet-ta hai
    if (!db.prepare('SELECT changes() c').get().c) {
      return res.status(409).json({ error: 'Connect pehle hi mukammal ho chuka hai, dobara shuru karo', status: row.status });
    }
    audit(db, row.workspace_id, req.userId, 'connection.connected', `${row.platform} ${row.handle}`,
      req.body.access_token ? 'Direct token encrypted save' : 'Provider reference save, token provider ke paas');
    res.json({ connection: publicConnection(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id)) });
  });

  const ownConnection = (req, res, minRole = 'admin') => {
    const connId = strictId(req.params.id);
    const row = connId ? db.prepare('SELECT * FROM social_connections WHERE id = ?').get(connId) : null;
    if (!row) { res.status(404).json({ error: 'Connection nahi mila' }); return null; }
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK[minRole]) {
      res.status(403).json({ error: 'Is connection par ye karne ki ijazat nahi hai' });
      return null;
    }
    return row;
  };

  // Marzi se disconnect, kabhi bhi: token foran delete, status foran badal jata hai
  app.delete('/api/connections/:id', requireAuth, (req, res) => {
    const row = ownConnection(req, res);
    if (!row) return;
    db.prepare(
      `UPDATE social_connections SET status = 'disconnected', access_token_enc = NULL,
       refresh_token_enc = NULL, external_account_id = '', state_hash = NULL, state_expires_at = NULL,
       token_expires_at = NULL, updated_at = datetime('now') WHERE id = ?`
    ).run(row.id);
    audit(db, row.workspace_id, req.userId, 'connection.disconnected', `${row.platform} ${row.handle}`, 'Token delete kar diya');
    res.json({ ok: true, connection: publicConnection(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(row.id)) });
  });

  app.post('/api/connections/:id/refresh', requireAuth, async (req, res) => {
    const row = ownConnection(req, res);
    if (!row) return;
    if (row.status === 'disconnected') return res.status(400).json({ error: 'Ye account disconnected hai, pehle connect karo' });
    const result = await refreshConnection(db, row, { key, fetchImpl });
    res.json({ ...result, connection: publicConnection(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(row.id)) });
  });

  // ---------- Workspaces aur team ----------
  app.get('/api/workspaces', requireAuth, (req, res) => {
    ensureWorkspace(db, req.userId);
    const rows = db.prepare(
      `SELECT w.id, w.name, w.owner_id, m.role FROM workspaces w
       JOIN workspace_members m ON m.workspace_id = w.id
       WHERE m.user_id = ? AND m.status = 'active' ORDER BY w.id`
    ).all(req.userId);
    res.json({ workspaces: rows });
  });

  app.post('/api/workspaces', requireAuth, (req, res) => {
    if (typeof req.body.name !== 'string') return res.status(400).json({ error: 'Workspace ka naam likho' });
    // Cycle 12 (341): lamba naam chup chaap nahi kat-ta
    if (req.body.name.trim().length > 120) return res.status(400).json({ error: 'Workspace ka naam 120 characters ke andar rakho' });
    const name = req.body.name.trim();
    if (!name) return res.status(400).json({ error: 'Workspace ka naam likho' });
    // Cycle 4 (180): workspace + owner member + audit aik saath, adhoora nahi
    let id;
    db.exec('SAVEPOINT ws_create');
    try {
      const info = db.prepare('INSERT INTO workspaces (name, owner_id) VALUES (?, ?)').run(name, req.userId);
      id = Number(info.lastInsertRowid);
      const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId);
      db.prepare(
        `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at)
         VALUES (?, ?, ?, 'owner', 'active', datetime('now'))`
      ).run(id, req.userId, user.email);
      audit(db, id, req.userId, 'workspace.created', name);
      db.exec('RELEASE ws_create');
    } catch (e) { db.exec('ROLLBACK TO ws_create'); db.exec('RELEASE ws_create'); throw e; }
    res.status(201).json({ workspace: { id, name, owner_id: req.userId, role: 'owner' } });
  });


  // Basic: workspace rename/delete/leave — pehle ye tha hi nahi, banda phansa rehta tha
  app.put('/api/workspaces/:id', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 120) return res.status(400).json({ error: 'Workspace ka naam 1-120 characters rakho' });
    db.prepare('UPDATE workspaces SET name = ? WHERE id = ?').run(name, ctx.ws.id);
    audit(db, ctx.ws.id, req.userId, 'workspace.renamed', name);
    res.json({ ok: true, workspace: { id: ctx.ws.id, name } });
  });

  app.delete('/api/workspaces/:id', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    const mine = db.prepare('SELECT COUNT(*) c FROM workspaces WHERE owner_id = ?').get(req.userId).c;
    if (mine <= 1) return res.status(400).json({ error: 'Akhri workspace delete nahi hota, pehle doosra banao' });
    db.exec('SAVEPOINT ws_delete');
    try {
      db.prepare('DELETE FROM workspace_members WHERE workspace_id = ?').run(ctx.ws.id);
      db.prepare('UPDATE posts SET workspace_id = NULL WHERE workspace_id = ?').run(ctx.ws.id);
      db.prepare('DELETE FROM workspaces WHERE id = ?').run(ctx.ws.id);
      db.exec('RELEASE ws_delete');
    } catch (e) { db.exec('ROLLBACK TO ws_delete'); db.exec('RELEASE ws_delete'); throw e; }
    res.json({ ok: true, deleted: true });
  });

  app.post('/api/workspaces/:id/leave', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'viewer');
    if (!ctx) return;
    if (ctx.role === 'owner') {
      const owners = db.prepare(
        `SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active'`
      ).get(ctx.ws.id).c;
      if (owners <= 1) return res.status(400).json({ error: 'Tum akhri owner ho. Pehle kisi ko owner banao ya workspace delete karo' });
    }
    db.prepare('DELETE FROM workspace_members WHERE workspace_id = ? AND user_id = ?').run(ctx.ws.id, req.userId);
    audit(db, ctx.ws.id, req.userId, 'team.left', ctx.ws.name);
    res.json({ ok: true, left: true });
  });

  app.get('/api/workspaces/:id/members', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res);
    if (!ctx) return;
    let members = db.prepare(
      `SELECT m.id, m.user_id, m.email, m.role, m.status, m.created_at, m.accepted_at, m.invite_expires_at, u.name
       FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ? ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'editor' THEN 2 ELSE 3 END, m.id`
    ).all(ctx.ws.id);
    // Cycle 7 (221): viewer/editor ko sab ki email nahi dikhti, sirf
    // admin/owner (jo invite/manage karte hain) poori email dekhte hain.
    // Apni email hamesha apni dikhti hai.
    if (!['admin', 'owner'].includes(ctx.role)) {
      members = members.map((m) => (m.user_id === req.userId ? m : {
        ...m,
        email: m.email ? m.email.replace(/^[^@]+/, '•••') : m.email,
      }));
    }
    res.json({ workspace: { id: ctx.ws.id, name: ctx.ws.name, owner_id: ctx.ws.owner_id }, role: ctx.role, members });
  });

  // Invite by email. Email bhejne ki service lagi nahi hai, is liye invite token
  // aik baar jawab mein milta hai jo owner khud bhej de. Database mein sirf hash hai.
  app.post('/api/workspaces/:id/invite', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    if (typeof req.body.email !== 'string' || req.body.email.trim().length > 254) return res.status(400).json({ error: 'Email sahi nahi hai' });
    const email = req.body.email.trim().toLowerCase();
    const role = String(req.body.role || 'editor');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email sahi nahi hai' });
    if (!ROLES.includes(role) || role === 'owner') return res.status(400).json({ error: 'Role admin, editor ya viewer ho sakta hai' });
    if (ctx.role === 'admin' && role === 'admin') return res.status(403).json({ error: 'Admin doosra admin nahi bana sakta, owner karega' });
    const existing = db.prepare('SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ?').get(ctx.ws.id, email);
    if (existing && existing.status === 'active') return res.status(409).json({ error: 'Ye banda pehle se team mein hai' });
    // Cycle 11 (307): admin dobara invite karke invite hue admin/owner
    // ka role neeche nahi kar sakta
    if (ctx.role === 'admin' && existing && ['admin', 'owner'].includes(existing.role)) {
      return res.status(403).json({ error: 'Admin doosray admin ka invite nahi badal sakta, owner karega' });
    }
    const invitedUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const token = crypto.randomBytes(24).toString('base64url');
    if (existing) {
      db.prepare(
        `UPDATE workspace_members SET role = ?, status = 'invited', invite_token_hash = ?,
         invite_expires_at = datetime('now', '+7 days'),
         invited_by = ?, user_id = ? WHERE id = ?`
      ).run(role, hashState(token), req.userId, invitedUser ? invitedUser.id : null, existing.id);
    } else {
      db.prepare(
        `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, invite_token_hash, invite_expires_at, invited_by)
         VALUES (?, ?, ?, ?, 'invited', ?, datetime('now', '+7 days'), ?)`
      ).run(ctx.ws.id, invitedUser ? invitedUser.id : null, email, role, hashState(token), req.userId);
    }
    audit(db, ctx.ws.id, req.userId, 'team.invited', email, role);
    res.status(201).json({
      ok: true, email, role, status: 'invited', invite_token: token,
      invite_expires_at: db.prepare('SELECT invite_expires_at FROM workspace_members WHERE workspace_id = ? AND email = ?').get(ctx.ws.id, email).invite_expires_at,
      note: 'Ye token us bande ko bhej do, wo login karke Team section mein daal kar join karega. Token dobara nahi dikhega aur 7 din mein expire ho jayega.',
    });
  });

  app.post('/api/workspaces/:id/accept', requireAuth, (req, res) => {
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User nahi mila' });
    const acceptWsId = strictId(req.params.id);
    const member = acceptWsId ? db.prepare(
      `SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ? AND status = 'invited'`
    ).get(acceptWsId, user.email) : null;
    if (!member || !req.body.token || hashState(req.body.token) !== member.invite_token_hash) {
      return res.status(400).json({ error: 'Invite token sahi nahi hai ya invite is email ke liye nahi hai' });
    }
    if (member.invite_expires_at && member.invite_expires_at <= new Date().toISOString().slice(0, 19).replace('T', ' ')) {
      return res.status(400).json({ error: 'Invite expire ho gaya hai (7 din), owner se naya invite mango' });
    }
    db.prepare(
      `UPDATE workspace_members SET user_id = ?, status = 'active', invite_token_hash = NULL, invite_expires_at = NULL,
       accepted_at = datetime('now') WHERE id = ?`
    ).run(req.userId, member.id);
    audit(db, member.workspace_id, req.userId, 'team.joined', user.email, member.role);
    res.json({ ok: true, role: member.role });
  });

  app.put('/api/workspaces/:id/members/:memberId', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    const role = String(req.body.role || '');
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Role sahi nahi hai' });
    const member = db.prepare('SELECT * FROM workspace_members WHERE id = ? AND workspace_id = ?')
      .get(strictId(req.params.memberId) || -1, ctx.ws.id);
    if (!member) return res.status(404).json({ error: 'Member nahi mila' });
    // Cycle 5: invite wala banda owner nahi banta jab tak join na kar le,
    // warna workspace ka owner_id puranay owner par atka rehta tha
    if (role === 'owner' && member.status !== 'active') {
      return res.status(400).json({ error: 'Invite wala banda pehle join kare, phir owner bane ga' });
    }
    if (member.role === 'owner' && role !== 'owner') {
      const owners = db.prepare(
        `SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active'`
      ).get(ctx.ws.id).c;
      if (owners <= 1) return res.status(400).json({ error: 'Akhri owner ko neeche nahi kar sakte, pehle kisi aur ko owner banao' });
    }
    db.prepare('UPDATE workspace_members SET role = ? WHERE id = ?').run(role, member.id);
    // Cycle 6 (205): owner neeche jaye aur owner_id usi par tha to
    // baqi owner par le jao, scheduler guard puranay ko na dekhe
    if (member.role === 'owner' && role !== 'owner' && ctx.ws.owner_id === member.user_id) {
      const nextOwner = db.prepare(
        `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active' AND user_id IS NOT NULL ORDER BY id LIMIT 1`
      ).get(ctx.ws.id);
      if (nextOwner) db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(nextOwner.user_id, ctx.ws.id);
    }
    // Cycle 4 (176): naya owner bane to workspace ka owner_id bhi wahi ho,
    // warna scheduler/BulkPublish guard puranay owner ko dekhta rehta hai.
    if (role === 'owner' && member.user_id) {
      db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(member.user_id, ctx.ws.id);
    }
    audit(db, ctx.ws.id, req.userId, 'team.role_changed', member.email, `${member.role} se ${role}`);
    res.json({ ok: true, member: { id: member.id, email: member.email, role } });
  });

  app.delete('/api/workspaces/:id/members/:memberId', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    const member = db.prepare('SELECT * FROM workspace_members WHERE id = ? AND workspace_id = ?')
      .get(strictId(req.params.memberId) || -1, ctx.ws.id);
    if (!member) return res.status(404).json({ error: 'Member nahi mila' });
    if (member.role === 'owner') return res.status(400).json({ error: 'Owner ko team se nahi nikaal sakte' });
    if (ctx.role === 'admin' && member.role === 'admin') {
      return res.status(403).json({ error: 'Admin doosray admin ko nahi nikaal sakta, owner karega' });
    }
    db.prepare('DELETE FROM workspace_members WHERE id = ?').run(member.id);
    audit(db, ctx.ws.id, req.userId, 'team.removed', member.email, member.role);
    res.json({ ok: true });
  });

  app.get('/api/workspaces/:id/audit', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    const rawLimit = req.query.limit === undefined ? '200' : req.query.limit;
    const rawOffset = req.query.offset === undefined ? '0' : req.query.offset;
    if (typeof rawLimit !== 'string' || typeof rawOffset !== 'string'
        || !/^\d+$/.test(rawLimit) || !/^\d+$/.test(rawOffset)
        || Number(rawLimit) < 1 || Number(rawLimit) > 500 || Number(rawOffset) > 1000000000) {
      return res.status(400).json({ error: 'limit 1-500 aur offset 0 se 1000000000 tak ho' });
    }
    const limit = Number(rawLimit), offset = Number(rawOffset);
    const total = db.prepare('SELECT COUNT(*) c FROM audit_log WHERE workspace_id = ?').get(ctx.ws.id).c;
    const rows = db.prepare(
      `SELECT a.id, a.action, a.target, a.detail, a.created_at, u.email AS actor_email
       FROM audit_log a LEFT JOIN users u ON u.id = a.actor_user_id
       WHERE a.workspace_id = ? ORDER BY a.id DESC LIMIT ? OFFSET ?`
    ).all(ctx.ws.id, limit, offset);
    res.json({ audit: rows, total, limit, offset });
  });
}

module.exports = {
  registerConnectTeam, ensureWorkspace, memberRole, audit, secretUrlOk,
  refreshConnection, refreshDueConnections, publicConnection, parseExpiry, expiryState, PLATFORMS, ROLES, ROLE_RANK, PROVIDERS, providerEnv,
};
