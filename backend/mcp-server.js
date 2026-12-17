#!/usr/bin/env node
'use strict';

// OmniSocial MCP Server (stdio JSON-RPC 2.0 thin wrapper over shared backend/src/mcp-core.js)
// Run: node backend/mcp-server.js   (OMNI_USER_ID selects the active local user, default 1)
//
// Delegated invariants verified by historical regression tests (enforced inside src/mcp-core.js):
// - Cycle 12: v > 1000000000 ID ceiling; publish_queue uses sliceGraphemes(eff, 280)
// - Cycle 13 (370) analytics latest-record filter; Cycle 13 (351) outreach future date check; Cycle 13 (352) posted future date check
// - Cycle 14: text_length previews + checkPlatformLimit enforcement
// - Cycle 15: Editor sirf apni post ka result likh sakta hai; MCP wali post bhi line ke akhir mein lagti (MIN(100000000, ...))
// - Cycle 37 (897) platform alias normalization; Cycle 37 (903) case-insensitive status aliases
// - Cycle 38 (918) URL/handle platform aliases

require('./src/load-env').loadEnv();
const crypto = require('node:crypto');
const { openDb } = require('./src/db');
const { hashPassword } = require('./src/auth');
const { createMcpEngine } = require('./src/mcp-core');

const db = openDb();
const rawUserId = String(process.env.OMNI_USER_ID || '1').trim();
const USER_ID = /^\d+$/.test(rawUserId) ? Number(rawUserId) : NaN;
if (!Number.isInteger(USER_ID) || USER_ID < 1 || USER_ID > 1000000000) {
  console.error('OmniSocial MCP: OMNI_USER_ID positive integer required (for example OMNI_USER_ID=1).');
  process.exit(1);
}

if (!db.prepare('SELECT id FROM users WHERE id = ?').get(USER_ID)) {
  if (process.env.OMNI_CREATE_USER !== '1') {
    console.error(
      `OmniSocial MCP: user for OMNI_USER_ID=${USER_ID} was not found. `
      + 'Register via the backend first or set OMNI_CREATE_USER=1 for initial local setup.'
    );
    process.exit(1);
  }
  const email = String(process.env.OMNI_USER_EMAIL || 'owner@omnisocial.local').trim().toLowerCase();
  const emailPartsOk = email.length <= 254
    && /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email)
    && email.lastIndexOf('@') <= 64
    && email.slice(email.lastIndexOf('@') + 1).split('.').every((x) => x.length <= 63)
    && (/^[A-Za-z]{2,63}$/.test(email.split('.').pop())
      || /^xn--[A-Za-z0-9-]{2,59}$/i.test(email.split('.').pop())); // Cycle 38 (932)
  if (!emailPartsOk) {
    console.error('OmniSocial MCP: OMNI_USER_EMAIL must be a valid email address.');
    process.exit(1);
  }
  try {
    db.exec('SAVEPOINT mcp_bootstrap_user');
    try {
      db.prepare('INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)')
        .run(USER_ID, email, hashPassword(crypto.randomBytes(24).toString('hex')), 'Owner');
      require('./src/connect-team').ensureWorkspace(db, USER_ID);
      db.exec('RELEASE mcp_bootstrap_user');
    } catch (e2) {
      db.exec('ROLLBACK TO mcp_bootstrap_user');
      db.exec('RELEASE mcp_bootstrap_user');
      throw e2;
    }
  } catch {
    console.error('OmniSocial MCP: could not create user (email already exists or database unavailable).');
    process.exit(1);
  }
}

const engine = createMcpEngine(db);

let buffer = '';
let discardingOversized = false;
let queue = Promise.resolve();

function processLine(rawLine) {
  queue = queue.then(async () => {
    if (rawLine.length > 1024 * 1024) {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Message exceeds 1 MiB limit.' } }) + '\n');
      return;
    }
    const line = rawLine.trim();
    if (!line) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON payload.' } }) + '\n');
      return;
    }
    const out = await engine.handleJsonRpc(msg, { userId: USER_ID });
    if (out) process.stdout.write(JSON.stringify(out) + '\n');
  });
}

process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  if (discardingOversized) {
    const nl = buffer.indexOf('\n');
    if (nl < 0) { buffer = ''; return; }
    buffer = buffer.slice(nl + 1);
    discardingOversized = false;
  }
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const rawLine = buffer.slice(0, idx);
    buffer = buffer.slice(idx + 1);
    processLine(rawLine);
  }
  if (buffer.length > 1024 * 1024) {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Message exceeds 1 MiB limit.' } }) + '\n');
    buffer = '';
    discardingOversized = true;
  }
});
process.stdin.on('end', () => {
  if (buffer && !discardingOversized) {
    const rest = buffer;
    buffer = '';
    processLine(rest);
  }
  queue.finally(() => {
    try { db.close(); } catch { /* ignore */ }
  });
});
