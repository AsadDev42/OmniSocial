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

function audit(db, workspaceId, actorId, action, target, detail = '') {
  db.prepare('INSERT INTO audit_log (workspace_id, actor_user_id, action, target, detail) VALUES (?, ?, ?, ?, ?)')
    .run(workspaceId || null, actorId || null, action, String(target || '').slice(0, 200), String(detail || '').slice(0, 500));
}

// Har user ka aik personal workspace, pehli dafa khud ban jata hai
function ensureWorkspace(db, userId) {
  const existing = db.prepare(
    `SELECT w.* FROM workspaces w JOIN workspace_members m ON m.workspace_id = w.id
     WHERE m.user_id = ? AND m.status = 'active' ORDER BY w.id LIMIT 1`
  ).get(userId);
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
  if (!workspaceId) return null;
  const row = db.prepare(
    `SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
  ).get(Number(workspaceId), userId);
  return row ? row.role : null;
}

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
});

// Expiry check: token guzar gaya aur refresh token nahi, to reconnect_needed
function markExpired(db, row) {
  if (row.status !== 'connected' || !row.token_expires_at) return row;
  if (new Date(row.token_expires_at.replace(' ', 'T') + 'Z') > new Date()) return row;
  if (row.refresh_token_enc) return row; // refresh hook sambhal lega
  db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ?`)
    .run(row.id);
  audit(db, row.workspace_id, row.connected_by, 'connection.expired', `${row.platform} ${row.handle}`, 'Token expire, refresh token nahi tha');
  return { ...row, status: 'reconnect_needed' };
}

// Refresh hook: expiry se pehle ya expire honay par provider se naya token.
// Provider ka refresh endpoint env se ata hai (BULKPUBLISH_REFRESH_URL waghera),
// code mein koi provider URL hardcode nahi. Endpoint na ho ya fail ho to
// sirf yehi account reconnect_needed hota hai.
async function refreshConnection(db, row, { key, fetchImpl = fetch, env = process.env } = {}) {
  const refreshToken = decryptToken(row.refresh_token_enc, key);
  const url = env[`${String(row.provider).toUpperCase()}_REFRESH_URL`] || env.TOKEN_REFRESH_URL || '';
  if (!refreshToken || !url) {
    if (row.token_expires_at && new Date(row.token_expires_at.replace(' ', 'T') + 'Z') <= new Date()) {
      db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ?`).run(row.id);
      audit(db, row.workspace_id, row.connected_by, 'connection.reconnect_needed', `${row.platform} ${row.handle}`, 'Refresh route nahi mila');
      return { ok: false, status: 'reconnect_needed' };
    }
    return { ok: true, status: row.status, note: 'Token abhi valid hai, refresh ki zaroorat nahi' };
  }
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: refreshToken, platform: row.platform }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) throw new Error(`Provider jawab: ${res.status}`);
    const expiresAt = data.expires_in
      ? new Date(Date.now() + Number(data.expires_in) * 1000).toISOString().slice(0, 19).replace('T', ' ')
      : row.token_expires_at;
    db.prepare(
      `UPDATE social_connections SET access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
       token_expires_at = ?, status = 'connected', last_refreshed_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
    ).run(encryptToken(data.access_token, key),
      data.refresh_token ? encryptToken(data.refresh_token, key) : null, expiresAt, row.id);
    audit(db, row.workspace_id, row.connected_by, 'connection.refreshed', `${row.platform} ${row.handle}`);
    return { ok: true, status: 'connected' };
  } catch (e) {
    db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ?`).run(row.id);
    audit(db, row.workspace_id, row.connected_by, 'connection.refresh_failed', `${row.platform} ${row.handle}`, e.message);
    return { ok: false, status: 'reconnect_needed' };
  }
}

// Scheduler se chalta hai: jin tokens ki expiry qareeb hai, pehle hi refresh kar do
async function refreshDueConnections(db, opts = {}) {
  const rows = db.prepare(
    `SELECT * FROM social_connections WHERE status = 'connected' AND refresh_token_enc IS NOT NULL
     AND token_expires_at IS NOT NULL AND token_expires_at <= datetime('now', '+1 day')`
  ).all();
  const results = [];
  for (const row of rows) results.push({ id: row.id, ...(await refreshConnection(db, row, opts)) });
  return results;
}

function registerConnectTeam(app, db, { requireAuth, key, fetchImpl } = {}) {
  const workspaceFor = (req, res, minRole = 'viewer') => {
    const workspaceId = Number(req.body?.workspace_id || req.query.workspace_id || req.params.id) || null;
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
    const platform = String(req.body.platform || '');
    const handle = String(req.body.handle || '').slice(0, 120);
    const provider = String(req.body.provider || 'bulkpublish').toLowerCase().slice(0, 40);
    if (!PLATFORMS.includes(platform)) return res.status(400).json({ error: 'Platform sahi nahi hai' });
    const state = crypto.randomBytes(24).toString('base64url');
    const existing = db.prepare(
      'SELECT * FROM social_connections WHERE workspace_id = ? AND platform = ? AND handle = ?'
    ).get(ctx.ws.id, platform, handle);
    let id;
    if (existing) {
      id = existing.id;
      db.prepare(
        `UPDATE social_connections SET provider = ?, status = 'pending', state_hash = ?,
         connected_by = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(provider, hashState(state), req.userId, id);
    } else {
      const info = db.prepare(
        `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status, state_hash)
         VALUES (?, ?, ?, ?, ?, 'pending', ?)`
      ).run(ctx.ws.id, req.userId, provider, platform, handle, hashState(state));
      id = Number(info.lastInsertRowid);
    }
    audit(db, ctx.ws.id, req.userId, 'connection.started', `${platform} ${handle}`);
    const connectUrl = process.env[`${provider.toUpperCase()}_CONNECT_URL`]
      || (provider === 'bulkpublish' ? 'https://app.bulkpublish.com' : provider === 'upload-post' ? 'https://www.upload-post.com' : '');
    res.json({ connection_id: id, workspace_id: ctx.ws.id, platform, handle, provider, connect_url: connectUrl, state });
  });

  // Step 2: OAuth approve honay ke baad connection save. Do tareeqay:
  // (a) provider reference: token provider (BulkPublish) ke paas rehta hai,
  //     hum sirf external_account_id save karte hain
  // (b) direct token: access/refresh token encrypted save hota hai, kabhi wapis nahi jata
  app.post('/api/connections/complete', requireAuth, (req, res) => {
    const id = Number(req.body.connection_id);
    const row = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Connection nahi mila' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.admin) {
      return res.status(403).json({ error: 'Connect karne ki ijazat nahi hai' });
    }
    if (!req.body.state || hashState(req.body.state) !== row.state_hash) {
      return res.status(400).json({ error: 'State match nahi hua, connect dobara shuru karo' });
    }
    const expiresAt = req.body.expires_in
      ? new Date(Date.now() + Number(req.body.expires_in) * 1000).toISOString().slice(0, 19).replace('T', ' ')
      : (req.body.token_expires_at || null);
    db.prepare(
      `UPDATE social_connections SET status = 'connected', state_hash = NULL,
       external_account_id = ?, access_token_enc = ?, refresh_token_enc = ?,
       token_expires_at = ?, scopes = ?, connected_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
    ).run(
      String(req.body.external_account_id || row.handle || '').slice(0, 200),
      req.body.access_token ? encryptToken(req.body.access_token, key) : null,
      req.body.refresh_token ? encryptToken(req.body.refresh_token, key) : null,
      expiresAt, String(req.body.scopes || '').slice(0, 500), id
    );
    audit(db, row.workspace_id, req.userId, 'connection.connected', `${row.platform} ${row.handle}`,
      req.body.access_token ? 'Direct token encrypted save' : 'Provider reference save, token provider ke paas');
    res.json({ connection: publicConnection(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id)) });
  });

  const ownConnection = (req, res, minRole = 'admin') => {
    const row = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(Number(req.params.id));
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
       refresh_token_enc = NULL, external_account_id = '', state_hash = NULL,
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
    const name = String(req.body.name || '').trim().slice(0, 120);
    if (!name) return res.status(400).json({ error: 'Workspace ka naam likho' });
    const info = db.prepare('INSERT INTO workspaces (name, owner_id) VALUES (?, ?)').run(name, req.userId);
    const id = Number(info.lastInsertRowid);
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId);
    db.prepare(
      `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at)
       VALUES (?, ?, ?, 'owner', 'active', datetime('now'))`
    ).run(id, req.userId, user.email);
    audit(db, id, req.userId, 'workspace.created', name);
    res.status(201).json({ workspace: { id, name, owner_id: req.userId, role: 'owner' } });
  });

  app.get('/api/workspaces/:id/members', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res);
    if (!ctx) return;
    const members = db.prepare(
      `SELECT m.id, m.user_id, m.email, m.role, m.status, m.created_at, m.accepted_at, u.name
       FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ? ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'editor' THEN 2 ELSE 3 END, m.id`
    ).all(ctx.ws.id);
    res.json({ workspace: { id: ctx.ws.id, name: ctx.ws.name, owner_id: ctx.ws.owner_id }, role: ctx.role, members });
  });

  // Invite by email. Email bhejne ki service lagi nahi hai, is liye invite token
  // aik baar jawab mein milta hai jo owner khud bhej de. Database mein sirf hash hai.
  app.post('/api/workspaces/:id/invite', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    const email = String(req.body.email || '').trim().toLowerCase();
    const role = String(req.body.role || 'editor');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email sahi nahi hai' });
    if (!ROLES.includes(role) || role === 'owner') return res.status(400).json({ error: 'Role admin, editor ya viewer ho sakta hai' });
    if (ctx.role === 'admin' && role === 'admin') return res.status(403).json({ error: 'Admin doosra admin nahi bana sakta, owner karega' });
    const existing = db.prepare('SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ?').get(ctx.ws.id, email);
    if (existing && existing.status === 'active') return res.status(409).json({ error: 'Ye banda pehle se team mein hai' });
    const invitedUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const token = crypto.randomBytes(24).toString('base64url');
    if (existing) {
      db.prepare(
        `UPDATE workspace_members SET role = ?, status = 'invited', invite_token_hash = ?,
         invited_by = ?, user_id = ? WHERE id = ?`
      ).run(role, hashState(token), req.userId, invitedUser ? invitedUser.id : null, existing.id);
    } else {
      db.prepare(
        `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, invite_token_hash, invited_by)
         VALUES (?, ?, ?, ?, 'invited', ?, ?)`
      ).run(ctx.ws.id, invitedUser ? invitedUser.id : null, email, role, hashState(token), req.userId);
    }
    audit(db, ctx.ws.id, req.userId, 'team.invited', email, role);
    res.status(201).json({
      ok: true, email, role, status: 'invited', invite_token: token,
      note: 'Ye token us bande ko bhej do, wo login karke Team section mein daal kar join karega. Token dobara nahi dikhega.',
    });
  });

  app.post('/api/workspaces/:id/accept', requireAuth, (req, res) => {
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId);
    const member = db.prepare(
      `SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ? AND status = 'invited'`
    ).get(Number(req.params.id), user.email);
    if (!member || !req.body.token || hashState(req.body.token) !== member.invite_token_hash) {
      return res.status(400).json({ error: 'Invite token sahi nahi hai ya invite is email ke liye nahi hai' });
    }
    db.prepare(
      `UPDATE workspace_members SET user_id = ?, status = 'active', invite_token_hash = NULL,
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
      .get(Number(req.params.memberId), ctx.ws.id);
    if (!member) return res.status(404).json({ error: 'Member nahi mila' });
    if (member.role === 'owner' && role !== 'owner') {
      const owners = db.prepare(
        `SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active'`
      ).get(ctx.ws.id).c;
      if (owners <= 1) return res.status(400).json({ error: 'Akhri owner ko neeche nahi kar sakte, pehle kisi aur ko owner banao' });
    }
    db.prepare('UPDATE workspace_members SET role = ? WHERE id = ?').run(role, member.id);
    audit(db, ctx.ws.id, req.userId, 'team.role_changed', member.email, `${member.role} se ${role}`);
    res.json({ ok: true, member: { id: member.id, email: member.email, role } });
  });

  app.delete('/api/workspaces/:id/members/:memberId', requireAuth, (req, res) => {
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    const member = db.prepare('SELECT * FROM workspace_members WHERE id = ? AND workspace_id = ?')
      .get(Number(req.params.memberId), ctx.ws.id);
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
    const rows = db.prepare(
      `SELECT a.id, a.action, a.target, a.detail, a.created_at, u.email AS actor_email
       FROM audit_log a LEFT JOIN users u ON u.id = a.actor_user_id
       WHERE a.workspace_id = ? ORDER BY a.id DESC LIMIT 200`
    ).all(ctx.ws.id);
    res.json({ audit: rows });
  });
}

module.exports = {
  registerConnectTeam, ensureWorkspace, memberRole, audit,
  refreshConnection, refreshDueConnections, publicConnection, PLATFORMS, ROLES, ROLE_RANK,
};
