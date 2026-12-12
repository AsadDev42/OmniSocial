#!/usr/bin/env node
// OmniSocial MCP server (stdio, JSON-RPC 2.0)
// AI tools ko posts/accounts/outreach ka access deta hai, seedha SQLite se.
// Chalao: node mcp-server.js   (OMNI_USER_ID env se user select hota hai, default 1)
const { openDb } = require('./src/db');

const db = openDb();
const USER_ID = Number(process.env.OMNI_USER_ID || 1);

// User na ho to owner user bana do, taake MCP seedha chal sake
if (!db.prepare('SELECT id FROM users WHERE id = ?').get(USER_ID)) {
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
    description: 'Nayi post banao. platform, text lazmi; date (YYYY-MM-DD), time (HH:MM), status, comment, media optional.',
    inputSchema: {
      type: 'object',
      properties: {
        platform: { type: 'string' }, text: { type: 'string' }, comment: { type: 'string' },
        media: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' },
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
    description: 'Brand outreach list karo. status filter optional: sent, followup, replied.',
    inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['sent', 'followup', 'replied'] } } },
  },
  {
    name: 'add_outreach',
    description: 'Naya brand outreach record add karo.',
    inputSchema: {
      type: 'object',
      properties: { brand: { type: 'string' }, from_account: { type: 'string' }, date: { type: 'string' }, status: { type: 'string', enum: ['sent', 'followup', 'replied'] } },
      required: ['brand'],
    },
  },
  {
    name: 'analytics_summary',
    description: 'Har platform ka sab se taza record do: followers, reach, engagement, posts, source.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'publish_queue',
    description: 'Publish queue ka haal: kya publish hua, kya copy-paste mein gaya, kya fail.',
    inputSchema: { type: 'object', properties: {} },
  },
];

// Sakht validation: ghalat type/date/time/status chup chaap default nahi banta, error milta hai
const POST_STATUSES = ['draft', 'review', 'ready', 'posted'];
const OUTREACH_STATUSES = ['sent', 'followup', 'replied'];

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

function callTool(name, args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('arguments object hona chahiye');
  switch (name) {
    case 'list_posts': {
      const limit = optLimit(args.limit);
      const status = optStatus(args.status, POST_STATUSES, null);
      return status
        ? db.prepare('SELECT * FROM posts WHERE user_id = ? AND status = ? ORDER BY date, time LIMIT ?').all(USER_ID, status, limit)
        : db.prepare('SELECT * FROM posts WHERE user_id = ? ORDER BY date, time LIMIT ?').all(USER_ID, limit);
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
      const info = db.prepare(
        'INSERT INTO posts (user_id, platform, text, comment, media, date, time, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(USER_ID, platform, text, comment, media, date, time, status);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(info.lastInsertRowid));
    }
    case 'update_post_status': {
      const id = reqId(args.id);
      const status = optStatus(args.status, POST_STATUSES, null);
      if (!status) throw new Error('status lazmi hai');
      const existing = db.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').get(id, USER_ID);
      if (!existing) throw new Error('Post nahi mili');
      if (status === 'ready' && !existing.date) throw new Error('Ready post ke liye pehle date lagao');
      db.prepare("UPDATE posts SET status = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?")
        .run(status, id, USER_ID);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    }
    case 'delete_post': {
      const id = reqId(args.id);
      const info = db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').run(id, USER_ID);
      if (!info.changes) throw new Error('Post nahi mili');
      return { ok: true };
    }
    case 'list_accounts':
      return db.prepare('SELECT * FROM accounts WHERE user_id = ? ORDER BY platform').all(USER_ID);
    case 'list_outreach': {
      const status = optStatus(args.status, OUTREACH_STATUSES, null);
      return status
        ? db.prepare('SELECT * FROM outreach WHERE user_id = ? AND status = ? ORDER BY date DESC').all(USER_ID, status)
        : db.prepare('SELECT * FROM outreach WHERE user_id = ? ORDER BY date DESC').all(USER_ID);
    }
    case 'add_outreach': {
      const brand = reqString(args.brand, 120, 'brand');
      const fromAccount = optString(args.from_account, 60, 'from_account');
      const date = optDate(args.date);
      const status = optStatus(args.status, OUTREACH_STATUSES, 'sent');
      const info = db.prepare('INSERT INTO outreach (user_id, brand, from_account, date, status) VALUES (?, ?, ?, ?, ?)')
        .run(USER_ID, brand, fromAccount, date, status);
      return db.prepare('SELECT * FROM outreach WHERE id = ?').get(Number(info.lastInsertRowid));
    }
    case 'analytics_summary':
      return db.prepare(
        `SELECT s.* FROM stats s WHERE s.user_id = ? AND s.id = (
           SELECT id FROM stats WHERE user_id = s.user_id AND platform = s.platform ORDER BY date DESC, id DESC LIMIT 1)`
      ).all(USER_ID);
    case 'publish_queue':
      return db.prepare(
        `SELECT q.id, q.state, q.detail, q.due_at, p.platform, p.text
         FROM publish_queue q JOIN posts p ON p.id = q.post_id
         WHERE q.user_id = ? ORDER BY q.id DESC LIMIT 50`
      ).all(USER_ID);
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
