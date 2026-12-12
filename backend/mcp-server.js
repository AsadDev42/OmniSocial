#!/usr/bin/env node
// OmniSocial MCP server (stdio, JSON-RPC 2.0)
// AI tools ko posts/accounts/outreach ka access deta hai, seedha SQLite se.
// Chalao: node mcp-server.js   (OMNI_USER_ID env se user select hota hai, default 1)
const { openDb } = require('./src/db');
const { karachiToday } = require('./src/scheduler');

const db = openDb();
const USER_ID = Number(process.env.OMNI_USER_ID || 1);
if (!Number.isInteger(USER_ID) || USER_ID < 1) {
  console.error('OmniSocial MCP: OMNI_USER_ID positive integer ho, maslan OMNI_USER_ID=1');
  process.exit(1);
}

// Issue 72: user khud nahi banta. Ghalat OMNI_USER_ID par saaf error.
// Pehli setup ke liye jaan boojh kar OMNI_CREATE_USER=1 lagao, tabhi banta hai.
if (!db.prepare('SELECT id FROM users WHERE id = ?').get(USER_ID)) {
  if (process.env.OMNI_CREATE_USER !== '1') {
    console.error(`OmniSocial MCP: OMNI_USER_ID=${USER_ID} wala user nahi mila. `
      + 'Backend mein pehle register karo aur sahi id do, '
      + 'ya pehli setup ke liye OMNI_CREATE_USER=1 lagao.');
    process.exit(1);
  }
  const crypto = require('crypto');
  const { hashPassword } = require('./src/auth');
  db.prepare('INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)')
    .run(USER_ID, process.env.OMNI_USER_EMAIL || 'owner@omnisocial.local',
      hashPassword(crypto.randomBytes(24).toString('hex')), 'Owner');
}

const TOOLS = [
  {
    name: 'list_posts',
    description: 'OmniSocial ki posts list karo. status filter optional: draft, review, ready, posted.',
    inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'] }, limit: { type: 'integer', minimum: 1, maximum: 200 } } },
  },
  {
    name: 'create_post',
    description: 'Nayi post banao. platform, text lazmi; account (konsa handle), workspace_id, date (YYYY-MM-DD), time (HH:MM), status, comment, media optional. Workspace post par approval rule lagta hai: editor sirf draft/review.',
    inputSchema: {
      type: 'object',
      properties: {
        platform: { type: 'string' }, text: { type: 'string' }, comment: { type: 'string' },
        media: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' },
        account: { type: 'string' }, workspace_id: { type: 'integer', minimum: 1 },
        status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'] },
      },
      required: ['platform', 'text'],
    },
  },
  {
    name: 'update_post_status',
    description: 'Post ka status badlo (draft/review/ready/posted).',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'integer', minimum: 1 }, status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'] } },
      required: ['id', 'status'],
    },
  },
  {
    name: 'delete_post',
    description: 'Post delete karo id se.',
    inputSchema: { type: 'object', properties: { id: { type: 'integer', minimum: 1 } }, required: ['id'] },
  },
  {
    name: 'list_accounts',
    description: 'Social accounts aur un ka connected status list karo.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_outreach',
    description: 'Brand outreach list karo. status filter optional: sent, followup, followup2, replied, closed.',
    inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['sent', 'followup', 'followup2', 'replied', 'closed'] }, limit: { type: 'integer', minimum: 1, maximum: 200 } } },
  },
  {
    name: 'add_outreach',
    description: 'Naya brand outreach record add karo.',
    inputSchema: {
      type: 'object',
      properties: { brand: { type: 'string' }, from_account: { type: 'string' }, date: { type: 'string' }, status: { type: 'string', enum: ['sent', 'followup', 'followup2', 'replied', 'closed'] } },
      required: ['brand'],
    },
  },
  {
    name: 'analytics_summary',
    description: 'Har platform ka sab se taza record do: followers, reach, engagement, posts, source.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_workspaces',
    description: 'Mere workspaces aur har aik mein mera role list karo.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_connections',
    description: 'Social connections list karo: platform, handle, status, workspace. Token kabhi nahi ata.',
    inputSchema: { type: 'object', properties: { workspace_id: { type: 'integer', minimum: 1 } } },
  },
  {
    name: 'list_team_members',
    description: 'Workspace ke members aur un ke role list karo. workspace_id lazmi hai.',
    inputSchema: { type: 'object', properties: { workspace_id: { type: 'integer', minimum: 1 } }, required: ['workspace_id'] },
  },
  {
    name: 'list_inbox',
    description: 'Unified inbox ke messages list karo: comments/DM jo tool mein likhay gaye. status filter optional: new, read, replied, closed.',
    inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['new', 'read', 'replied', 'closed'] }, limit: { type: 'integer', minimum: 1, maximum: 200 } } },
  },
  {
    name: 'update_post_result',
    description: 'Posted post ka result likho: reach, saves, clicks (jo number milein).',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'integer', minimum: 1 }, reach: { type: 'integer', minimum: 0 },
        saves: { type: 'integer', minimum: 0 }, clicks: { type: 'integer', minimum: 0 } },
      required: ['id'],
    },
  },
  {
    name: 'publish_queue',
    description: 'Publish queue ka haal: kya publish hua, kya copy-paste mein gaya, kya fail.',
    inputSchema: { type: 'object', properties: {} },
  },
];

// Sakht validation: ghalat type/date/time/status chup chaap default nahi banta, error milta hai
const POST_STATUSES = ['draft', 'review', 'ready', 'posted'];
const OUTREACH_STATUSES = ['sent', 'followup', 'followup2', 'replied', 'closed'];

const PLATFORMS = ["Instagram", "Facebook Page", "Facebook Group", "LinkedIn Profile", "LinkedIn Page", "YouTube", "TikTok", "X (Twitter)", "Threads", "Pinterest", "Snapchat", "WhatsApp Business", "Telegram Channel", "Discord", "Reddit", "Google Business Profile", "Bluesky", "Mastodon", "Tumblr"];
const PLATFORM_ALIASES = { facebook: 'Facebook Page', linkedin: 'LinkedIn Profile', x: 'X (Twitter)', twitter: 'X (Twitter)', telegram: 'Telegram Channel', whatsapp: 'WhatsApp Business', 'google business': 'Google Business Profile' };
const normPlatform = (v) => PLATFORMS.find((x) => x.toLowerCase() === String(v || '').trim().toLowerCase()) || PLATFORM_ALIASES[String(v || '').trim().toLowerCase()] || null;
function reqString(v, max, label) {
  if (typeof v !== 'string' || !v.trim()) throw new Error(`${label} lazmi hai aur khali nahi ho sakta`);
  if (v.trim().length > max) throw new Error(`${label} bohat lamba hai (max ${max})`);
  return v.trim();
}
function optString(v, max, label) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v !== 'string') throw new Error(`${label} text hona chahiye`);
  if (v.trim().length > max) throw new Error(`${label} bohat lamba hai (max ${max})`);
  return v.trim();
}
function optDate(v, label = 'date') {
  const s = optString(v, 20, label);
  if (!s) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`${label} YYYY-MM-DD mein do`);
  const d = new Date(s + 'T00:00:00Z');
  if (isNaN(d) || d.toISOString().slice(0, 10) !== s) throw new Error(`${label} asal tareekh nahi hai`);
  return s;
}
function optTime(v) {
  const s = optString(v, 10, 'time');
  if (!s) return '';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw new Error('time HH:MM mein do (00:00 se 23:59)');
  return s;
}
function optStatus(v, allowed, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v !== 'string' || !allowed.includes(v)) {
    throw new Error(`status sahi nahi hai, in mein se aik do: ${allowed.join(', ')}`);
  }
  return v;
}
function reqId(v) {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) throw new Error('id positive integer hona chahiye');
  return v;
}
function optLimit(v) {
  if (v === undefined || v === null) return 50;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 200) {
    throw new Error('limit 1 se 200 ke darmiyan integer hona chahiye');
  }
  return v;
}
function optUrl(v, label = 'media') {
  const s = optString(v, 500, label);
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch { throw new Error(`${label} link sahi nahi hai`); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error(`${label} link http/https hona chahiye`);
  return s;
}

const ROLE_RANK = { viewer: 1, editor: 2, admin: 3, owner: 4 };
function memberRole(workspaceId) {
  if (!workspaceId) return null;
  const row = db.prepare(
    "SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'"
  ).get(workspaceId, USER_ID);
  return row ? row.role : null;
}
function optWorkspaceId(v) {
  if (v === undefined || v === null) return null;
  return reqId(v);
}

function callTool(name, args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('arguments object hona chahiye');
  switch (name) {
    case 'list_posts': {
      const limit = optLimit(args.limit);
      const status = optStatus(args.status, POST_STATUSES, null);
      const visible = `(user_id = ? OR workspace_id IN
        (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active'))`;
      return status
        ? db.prepare(`SELECT * FROM posts WHERE ${visible} AND status = ? ORDER BY (date = ''), date, time LIMIT ?`).all(USER_ID, USER_ID, status, limit)
        : db.prepare(`SELECT * FROM posts WHERE ${visible} ORDER BY (date = ''), date, time LIMIT ?`).all(USER_ID, USER_ID, limit);
    }
    case 'create_post': {
      const platform = normPlatform(reqString(args.platform, 40, 'platform'));
      if (!platform) throw new Error('platform sahi nahi hai');
      const text = reqString(args.text, 70000, 'text');
      const comment = optString(args.comment, 5000, 'comment');
      const media = optUrl(args.media);
      const date = optDate(args.date);
      const time = optTime(args.time);
      const status = optStatus(args.status, POST_STATUSES, 'draft');
      if (status === 'ready' && !date) throw new Error('Ready post ke liye date lazmi hai');
      const account = optString(args.account, 120, 'account');
      const workspaceId = optWorkspaceId(args.workspace_id);
      let approvedBy = null;
      if (workspaceId) {
        const role = memberRole(workspaceId);
        if (!role || role === 'viewer') throw new Error('Is workspace mein post banane ki ijazat nahi hai');
        if (role === 'editor' && ['ready', 'posted'].includes(status)) {
          throw new Error('Editor post ko review mein bhej sakta hai, ready admin ya owner karega');
        }
        if (status === 'ready') approvedBy = USER_ID;
      }
      const info = db.prepare(
        `INSERT INTO posts (user_id, platform, account, text, comment, media, date, time, status, workspace_id, author_id, approved_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(USER_ID, platform, account, text, comment, media, date, time, status, workspaceId, USER_ID, approvedBy);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(info.lastInsertRowid));
    }
    case 'update_post_status': {
      const id = reqId(args.id);
      const status = optStatus(args.status, POST_STATUSES, null);
      if (!status) throw new Error('status lazmi hai');
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
      if (!existing) throw new Error('Post nahi mili');
      if (existing.workspace_id) {
        const role = memberRole(existing.workspace_id);
        if (!role || role === 'viewer') throw new Error('Is team ki post badalne ki ijazat nahi hai');
        if (role === 'editor' && ['ready', 'posted'].includes(status)) {
          throw new Error('Editor approve nahi kar sakta, admin ya owner ready karega');
        }
        if (role === 'editor' && existing.author_id && existing.author_id !== USER_ID && existing.user_id !== USER_ID) {
          throw new Error('Editor sirf apni post badal sakta hai');
        }
      } else if (existing.user_id !== USER_ID) throw new Error('Post nahi mili');
      if (status === 'ready' && !existing.date) throw new Error('Ready post ke liye pehle date lagao');
      db.prepare("UPDATE posts SET status = ?, approved_by = CASE WHEN ? = 'ready' AND workspace_id IS NOT NULL THEN ? WHEN ? != 'ready' THEN NULL ELSE approved_by END, updated_at = datetime('now') WHERE id = ?")
        .run(status, status, USER_ID, status, id);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    }
    case 'delete_post': {
      const id = reqId(args.id);
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
      if (!existing) throw new Error('Post nahi mili');
      if (existing.workspace_id) {
        const role = memberRole(existing.workspace_id);
        const mine = existing.author_id === USER_ID || existing.user_id === USER_ID;
        if (!role || role === 'viewer' || (role === 'editor' && !mine)) {
          throw new Error('Ye post delete karne ki ijazat nahi hai');
        }
      } else if (existing.user_id !== USER_ID) throw new Error('Post nahi mili');
      db.prepare('DELETE FROM posts WHERE id = ?').run(id);
      return { ok: true };
    }
    case 'list_accounts': {
      // Asal connections pehle (har account alag row), phir purani accounts
      // table walay jo connections mein nahi hain
      const conns = db.prepare(
        `SELECT c.platform, c.handle, c.status, c.provider, c.workspace_id, c.connected_at
         FROM social_connections c
         JOIN workspace_members m ON m.workspace_id = c.workspace_id
         WHERE m.user_id = ? AND m.status = 'active'
         ORDER BY c.platform, c.handle`).all(USER_ID)
        .map((r) => ({ ...r, source: 'connection', connected: r.status === 'connected' ? 1 : 0 }));
      const seen = new Set(conns.map((r) => `${r.platform}\n${r.handle}`));
      const legacy = db.prepare('SELECT platform, handle, note, connected FROM accounts WHERE user_id = ? ORDER BY platform')
        .all(USER_ID)
        .filter((r) => !seen.has(`${r.platform}\n${r.handle}`))
        .map((r) => ({ ...r, status: r.connected ? 'connected' : 'disconnected', source: 'accounts' }));
      return [...conns, ...legacy];
    }
    case 'list_workspaces':
      return db.prepare(
        `SELECT w.id, w.name, w.owner_id, m.role FROM workspaces w
         JOIN workspace_members m ON m.workspace_id = w.id
         WHERE m.user_id = ? AND m.status = 'active' ORDER BY w.id`).all(USER_ID);
    case 'list_connections': {
      const wsId = optWorkspaceId(args.workspace_id);
      const rows = db.prepare(
        `SELECT c.id, c.workspace_id, c.provider, c.platform, c.handle, c.status,
                c.token_expires_at, c.connected_at, c.last_checked_at
         FROM social_connections c
         JOIN workspace_members m ON m.workspace_id = c.workspace_id
         WHERE m.user_id = ? AND m.status = 'active' ${wsId ? 'AND c.workspace_id = ?' : ''}
         ORDER BY c.platform, c.handle`).all(...(wsId ? [USER_ID, wsId] : [USER_ID]));
      return rows;
    }
    case 'list_team_members': {
      const wsId = reqId(args.workspace_id);
      const myRole = memberRole(wsId);
      if (!myRole) throw new Error('Is workspace ke members dekhne ki ijazat nahi hai');
      const rows = db.prepare(
        `SELECT m.id, m.user_id, m.email, m.role, m.status, m.accepted_at, u.name
         FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
         WHERE m.workspace_id = ? ORDER BY m.id`).all(wsId);
      // Cycle 8 (229): API ki tarah MCP par bhi viewer/editor ko sab ki
      // email nahi dikhti, sirf admin/owner aur apni email
      if (!['admin', 'owner'].includes(myRole)) {
        return rows.map((m) => (m.user_id === USER_ID ? m
          : { ...m, email: m.email ? m.email.replace(/^[^@]+/, '•••') : m.email }));
      }
      return rows;
    }
    case 'list_outreach': {
      const status = optStatus(args.status, OUTREACH_STATUSES, null);
      const limit = optLimit(args.limit);
      const rows = status
        ? db.prepare('SELECT * FROM outreach WHERE user_id = ? AND status = ? ORDER BY date DESC LIMIT ?').all(USER_ID, status, limit)
        : db.prepare('SELECT * FROM outreach WHERE user_id = ? ORDER BY date DESC LIMIT ?').all(USER_ID, limit);
      return rows.map((r) => {
        try { return { ...r, status_dates: JSON.parse(r.status_dates || '{}') }; }
        catch { return { ...r, status_dates: {} }; }
      });
    }
    case 'add_outreach': {
      const brand = reqString(args.brand, 120, 'brand');
      const fromAccount = optString(args.from_account, 60, 'from_account');
      const date = optDate(args.date);
      const status = optStatus(args.status, OUTREACH_STATUSES, 'sent');
      if (db.prepare('SELECT id FROM outreach WHERE user_id = ? AND lower(brand) = lower(?)').get(USER_ID, brand)) {
        throw new Error('Ye brand outreach mein pehle se hai');
      }
      const statusDate = date || karachiToday(); // Cycle 5: Karachi tareekh, UTC nahi
      const info = db.prepare(
        'INSERT INTO outreach (user_id, brand, from_account, date, status, status_date, status_dates) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(USER_ID, brand, fromAccount, statusDate, status, statusDate,
        // Cycle 9 (259): sent ki tareekh bhi likhti hai, warna followup
        // due wala hisaab MCP walay record par andaza lagata tha
        JSON.stringify({ sent: statusDate, [status]: statusDate }));
      return db.prepare('SELECT * FROM outreach WHERE id = ?').get(Number(info.lastInsertRowid));
    }
    case 'analytics_summary':
      // Cycle 7 (215): har platform+account ka sab se taza record
      return db.prepare(
        `SELECT s.* FROM stats s WHERE s.user_id = ? AND s.platform != '' AND s.id = (
           SELECT id FROM stats WHERE user_id = s.user_id AND platform = s.platform
             AND account = s.account ORDER BY date DESC, id DESC LIMIT 1)
         ORDER BY s.platform, s.account`
      ).all(USER_ID);
    case 'list_inbox': {
      const status = optStatus(args.status, ['new', 'read', 'replied', 'closed'], null);
      const limit = optLimit(args.limit);
      return status
        ? db.prepare('SELECT * FROM inbox_messages WHERE user_id = ? AND status = ? ORDER BY id DESC LIMIT ?').all(USER_ID, status, limit)
        : db.prepare('SELECT * FROM inbox_messages WHERE user_id = ? ORDER BY id DESC LIMIT ?').all(USER_ID, limit);
    }
    case 'update_post_result': {
      const id = reqId(args.id);
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
      if (!existing) throw new Error('Post nahi mili');
      if (existing.workspace_id) {
        // Cycle 8 (230): viewer sirf dekhta hai, result editor ya upar likhe
        const role = memberRole(existing.workspace_id);
        if (!role || role === 'viewer') throw new Error('Is team ki post ka result likhne ki ijazat nahi hai');
      } else if (existing.user_id !== USER_ID) throw new Error('Post nahi mili');
      const num = (v, label) => {
        if (v === undefined || v === null) return null;
        // Cycle 9 (259): API wali hi had, be-had bara number SQLite par girta tha
        if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 1000000000000) throw new Error(`${label} 0 se 1000000000000 tak poora number ho`);
        return v;
      };
      const reach = num(args.reach, 'reach'), saves = num(args.saves, 'saves'), clicks = num(args.clicks, 'clicks');
      if (reach === null && saves === null && clicks === null) throw new Error('reach, saves ya clicks mein se aik number do');
      db.prepare(`UPDATE posts SET
          result_reach = COALESCE(?, result_reach),
          result_saves = COALESCE(?, result_saves),
          result_clicks = COALESCE(?, result_clicks),
          updated_at = datetime('now') WHERE id = ?`).run(reach, saves, clicks, id);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    }
    case 'publish_queue':
      return db.prepare(
        `SELECT q.id, q.state, q.detail, q.due_at, p.platform, p.text
         FROM publish_queue q JOIN posts p ON p.id = q.post_id
         WHERE q.user_id = ? OR p.workspace_id IN
           (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active')
         ORDER BY q.id DESC LIMIT 50`
      ).all(USER_ID, USER_ID);
    default:
      throw new Error(`Ye tool nahi hai: ${name}`);
  }
}

const SUPPORTED_PROTOCOLS = ['2024-11-05', '2025-03-26', '2025-06-18'];

function handle(msg) {
  const { id, method, params } = msg || {};
  const reply = (result) => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  // Notifications ka jawab nahi jata
  if (id === undefined && typeof method === 'string' && method.startsWith('notifications/')) return null;
  try {
    if (method === 'initialize') {
      // Client ki bheji hui koi bhi version wapas echo nahi hoti: supported ho
      // to wohi, warna hamari sab se nayi supported version
      const requested = params && params.protocolVersion;
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested)
        ? requested : SUPPORTED_PROTOCOLS[SUPPORTED_PROTOCOLS.length - 1];
      return reply({
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: 'omnisocial', version: '1.0.0' },
      });
    }
    if (method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: TOOLS });
    if (method === 'tools/call') {
      if (!params || typeof params.name !== 'string' || !params.name) {
        return fail(-32602, 'tools/call mein tool ka name lazmi hai');
      }
      const result = callTool(params.name, params.arguments || {});
      return reply({ content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] });
    }
    return fail(-32601, `Method nahi hai: ${method}`);
  } catch (e) {
    return reply({ content: [{ type: 'text', text: `Masla: ${e.message}` }], isError: true });
  }
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  // Cycle 5: newline na aye to buffer be-had nahi barhta
  if (buffer.length > 1024 * 1024) {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Message bohat bara hai' } }) + '\n');
    buffer = '';
    return;
  }
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON sahi nahi hai' } }) + '\n');
      continue;
    }
    const out = handle(msg);
    if (out) process.stdout.write(JSON.stringify(out) + '\n');
  }
});
