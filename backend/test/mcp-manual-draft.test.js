const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { createInterface } = require('node:readline');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('MCP discovers how to save and review a draft and REST reads the same local record', { timeout: 20000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'omni-mcp-manual-'));
  const file = join(dir, 'manual.sqlite');
  const db = openDb(file);
  let outboundCalls = 0;
  // The app factory alone does not start the scheduler or a provider.
  const server = createApp(db, {
    jwtSecret: randomBytes(32).toString('hex'),
    registrationOpen: true,
    schedulerMode: 'off',
    authWebhookUrl: 'disabled-for-local-test',
    fetchImpl: async () => { outboundCalls++; throw new Error('No outbound requests in this test'); },
  }).listen(0, '127.0.0.1');
  let child;
  let exited;
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const response = await fetch(base + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'local-manual-qa@example.test',
        password: randomBytes(24).toString('hex'),
        name: 'Disposable QA owner',
      }),
    });
    assert.equal(response.status, 201);
    const session = await response.json();
    assert.equal(session.email_service_configured, false);

    child = spawn(process.execPath, [join(__dirname, '../mcp-server.js')], {
      env: { PATH: process.env.PATH, DATABASE_PATH: file, OMNI_USER_ID: String(session.user.id),
        OMNI_CREATE_USER: '0', OMNI_QUIET_LOG: '1' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    child.stderr.resume();
    exited = once(child, 'close');
    const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
    let nextId = 0;
    const send = (message) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
    const request = async (method, params) => {
      const id = ++nextId;
      send({ id, method, params });
      const line = await lines.next();
      assert.equal(line.done, false);
      const frame = JSON.parse(line.value);
      assert.equal(frame.jsonrpc, '2.0');
      assert.equal(frame.id, id);
      assert.equal(frame.error, undefined);
      return frame.result;
    };
    const call = async (name, args = {}) => {
      const result = await request('tools/call', { name, arguments: args });
      assert.equal(result.isError, undefined, result.content?.[0]?.text);
      assert.equal(result.content[0].type, 'text');
      return JSON.parse(result.content[0].text);
    };

    const init = await request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'OmniSocial local draft QA', version: '1.0.0' },
    });
    assert.equal(init.protocolVersion, '2025-06-18');
    assert.deepEqual(init.capabilities.tools, {});
    send({ method: 'notifications/initialized' });
    const { tools } = await request('tools/list');
    const tool = (name) => tools.find((item) => item.name === name);
    const list = tool('list_posts'), create = tool('create_post'), update = tool('update_post_status');
    assert.equal(list.annotations.readOnlyHint, true);
    assert.equal(create.annotations.readOnlyHint, false);
    assert.equal(update.annotations.readOnlyHint, false);
    assert.match(list.description, /preview/i);
    assert.match(create.description, /Personal/i);
    assert.match(create.description, /draft/i);
    for (const item of [create, update]) {
      const { description } = item.inputSchema.properties.status;
      assert.match(description, /internal marker/i);
      assert.match(description, /scheduler/i);
      assert.match(description, /does not send/i);
      assert.match(item.description, /confirm/i);
    }

    assert.deepEqual(await call('list_posts', { status: 'draft' }), []);
    // Approved synthetic local task: write one draft, never Ready or Posted.
    const args = {
      platform: 'Instagram',
      account: '@ordinary_fixture',
      text: 'A café owner’s campaign idea.\nSecond line.',
      comment: 'First comment: ' + Array.from({ length: 30 }, (_, i) => '#StudioWorkInProgress' + i).join(' '),
      timezone: 'Europe/London',
    };
    const draft = await call('create_post', args);
    assert.equal(draft.status, 'draft');
    assert.equal(draft.workspace_id, null);
    for (const [key, value] of Object.entries(args)) if (key !== 'comment') assert.equal(draft[key], value, key);
    assert.equal(draft.comment, args.comment.slice(0, 500));
    assert.equal(draft.comment_length, args.comment.length);
    const listDrafts = await call('list_posts', { status: 'draft' });
    assert.deepEqual(listDrafts.map(({ id }) => id), [draft.id]);
    assert.equal(listDrafts[0].comment, draft.comment);

    // This changes only the saved status; it does not invite or notify a reviewer.
    const row = await call('update_post_status', { id: draft.id, status: 'review' });
    assert.equal(row.id, draft.id);
    assert.equal(row.status, 'review');
    assert.equal(row.approved_by, null);
    const rest = await fetch(base + '/api/posts', { headers: { authorization: 'Bearer ' + session.token } });
    assert.equal(rest.status, 200);
    const { posts } = await rest.json();
    assert.equal(posts.length, 1);
    for (const key of [...Object.keys(args), 'id', 'workspace_id', 'status', 'approved_by']) {
      assert.equal(posts[0][key], key === 'comment' ? args.comment : row[key], key);
    }
    assert.deepEqual(await call('publish_queue'), []);
    assert.equal(outboundCalls, 0);
    child.stdin.end();
    const [code] = await exited;
    assert.equal(code, 0);
  } finally {
    if (child && child.exitCode === null) {
      child.kill();
      await exited;
    }
    server.close();
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
