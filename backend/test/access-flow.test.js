'use strict';
/* Accounts, Connect and sign-in: what a person without a server can do, and codes by the server's own mail. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');
const { openDb } = require('../src/db');
const app = fs.readFileSync(path.join(__dirname, '..', '..', 'app.js'), 'utf8');

async function server(options, run) {
  const db = openDb(':memory:');
  const srv = createApp(db, { jwtSecret: 'test-secret', encryptionKey: require('node:crypto').randomBytes(32).toString('hex'), ...options }).listen(0);
  await new Promise((r) => srv.on('listening', r));
  const post = async (p, body) => {
    const r = await fetch(`http://127.0.0.1:${srv.address().port}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json() };
  };
  try { await run(post); } finally { srv.close(); db.close(); }
}
const until = async (ok) => { for (let i = 0; i < 100 && !ok(); i++) await new Promise((r) => setTimeout(r, 20)); };

test('a reset code goes out by the own mail of the server, once, and is never in the answer', async () => {
  const mails = [];
  await server({ mailer: async (m) => { mails.push(m); return { ok: true }; } }, async (post) => {
    await post('/api/auth/register', { email: 'one@test.pk', password: 'password123' });
    const known = await post('/api/auth/forgot-password', { email: 'one@test.pk' });
    const unknown = await post('/api/auth/forgot-password', { email: 'nobody@test.pk' });
    assert.strictEqual(known.status, 200);
    assert.deepStrictEqual(known.json, unknown.json, 'the answer does not tell whether the account exists');
    await until(() => mails.some((m) => /reset your OmniSocial password/.test(m.subject)));
    const resets = mails.filter((m) => /reset your OmniSocial password/.test(m.subject));
    assert.deepStrictEqual(resets.map((m) => m.to), ['one@test.pk']);
    const code = /Your code:\n\n(\S+)\n/.exec(resets[0].text)[1];
    assert.ok(!JSON.stringify(known.json).includes(code));
    assert.strictEqual((await post('/api/auth/reset-password', { token: code, new_password: 'new-password-1' })).status, 200);
    assert.strictEqual((await post('/api/auth/reset-password', { token: code, new_password: 'new-password-2' })).status, 400);
    assert.strictEqual((await post('/api/auth/login', { email: 'one@test.pk', password: 'new-password-1' })).status, 200);
  });
});

test('mail without a sender address counts as not set up', async () => {
  await server({ env: { SMTP_HOST: 'mail.example.test' } }, async (post) => {
    assert.strictEqual((await post('/api/auth/forgot-password', { email: 'one@test.pk' })).status, 503);
  });
});

test('the code holds nobody\'s accounts and one empty build setting for the server address', () => {
  assert.match(app, /const SERVER_URL="";/);
  assert.match(app, /const PLATFORMS=\[\];/);
  assert.doesNotMatch(app.slice(0, app.indexOf('const LIMITS=')), /"(who|handle)": "[^"]+"/);
});
