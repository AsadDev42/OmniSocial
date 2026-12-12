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
    inputSchema: { type: 'object', properties: { status: { type: 'string' }, limit: { type: 'number' } } },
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
      properties: { id: { type: 'number' }, status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'] } },
      required: ['id', 'status'],
    },
  },
  {
    name: 'delete_post',
    description: 'Post delete karo id se.',
    inputSchema: { type: 'object', properties: { id: { type: 'number' } }, required: ['id'] },
  },
  {
    name: 'list_accounts',
    description: 'Social accounts aur un ka connected status list karo.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_outreach',
    description: 'Brand outreach list karo. status filter optional: sent, followup, replied.',
    inputSchema: { type: 'object', properties: { status: { type: 'string' } } },
  },
  {
    name: 'add_outreach',
    description: 'Naya brand outreach record add karo.',
    inputSchema: {
      type: 'object',
      properties: { brand: { type: 'string' }, from_account: { type: 'string' }, date: { type: 'string' } },
      required: ['brand'],
    },
  },
  {
    name: 'analytics_summary',
    description: 'Har platform ka sab se taza followers/reach record do.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'publish_queue',
    description: 'Publish queue ka haal: kya publish hua, kya copy-paste mein gaya, kya fail.',
    inputSchema: { type: 'object', properties: {} },
  },
];

const str = (v, n) => String(v ?? '').slice(0, n);

function callTool(name, args = {}) {
  switch (name) {
    case 'list_posts': {
      const limit = Math.min(200, Math.max(1, Number(args.limit) || 50));
      const rows = args.status
        ? db.prepare('SELECT * FROM posts WHERE user_id = ? AND status = ? ORDER BY date, time LIMIT ?').all(USER_ID, str(args.status, 20), limit)
        : db.prepare('SELECT * FROM posts WHERE user_id = ? ORDER BY date, time LIMIT ?').all(USER_ID, limit);
      return rows;
    }
    case 'create_post': {
      if (!str(args.platform, 40).trim() || !str(args.text, 5000).trim()) throw new Error('platform aur text lazmi hain');
      if (args.date && !/^\d{4}-\d{2}-\d{2}$/.test(args.date)) throw new Error('date YYYY-MM-DD mein do');
      if (args.media && !/^https?:\/\//.test(args.media)) throw new Error('media link http/https hona chahiye');
      const status = ['draft', 'review', 'ready', 'posted'].includes(args.status) ? args.status : 'draft';
      const info = db.prepare(
        'INSERT INTO posts (user_id, platform, text, comment, media, date, time, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(USER_ID, str(args.platform, 40), str(args.text, 5000), str(args.comment, 1000),
        str(args.media, 500), str(args.date, 20), str(args.time, 10), status);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(info.lastInsertRowid));
    }
    case 'update_post_status': {
      if (!['draft', 'review', 'ready', 'posted'].includes(args.status)) throw new Error('status sahi nahi hai');
      const info = db.prepare("UPDATE posts SET status = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?")
        .run(str(args.status, 20), Number(args.id), USER_ID);
      if (!info.changes) throw new Error('Post nahi mili');
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(args.id));
    }
    case 'delete_post': {
      const info = db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').run(Number(args.id), USER_ID);
      if (!info.changes) throw new Error('Post nahi mili');
      return { ok: true };
    }
    case 'list_accounts':
      return db.prepare('SELECT * FROM accounts WHERE user_id = ? ORDER BY platform').all(USER_ID);
    case 'list_outreach':
      return args.status
        ? db.prepare('SELECT * FROM outreach WHERE user_id = ? AND status = ? ORDER BY date DESC').all(USER_ID, str(args.status, 20))
        : db.prepare('SELECT * FROM outreach WHERE user_id = ? ORDER BY date DESC').all(USER_ID);
    case 'add_outreach': {
      const info = db.prepare('INSERT INTO outreach (user_id, brand, from_account, date) VALUES (?, ?, ?, ?)')
        .run(USER_ID, str(args.brand, 120), str(args.from_account, 60), str(args.date, 20));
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

function handle(msg) {
  const { id, method, params } = msg;
  const reply = (result) => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  try {
    if (method === 'initialize') {
      return reply({
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'omnisocial', version: '1.0.0' },
      });
    }
    if (method === 'notifications/initialized') return null;
    if (method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: TOOLS });
    if (method === 'tools/call') {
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
    try { msg = JSON.parse(line); } catch { continue; }
    const out = handle(msg);
    if (out) process.stdout.write(JSON.stringify(out) + '\n');
  }
});
