'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { openDb } = require('../src/db');
const { signToken } = require('../src/auth');
const { createAiSocialOsRouter } = require('../src/agents/ai-routes');
const { createCopilotService } = require('../src/agents/copilot');

function fixture() {
  const db = openDb(':memory:');
  const userId = Number(db.prepare("INSERT INTO users (email,password_hash,name) VALUES ('chat@example.invalid','fixture','Chat owner')").run().lastInsertRowid);
  const editorId = Number(db.prepare("INSERT INTO users (email,password_hash,name) VALUES ('editor@example.invalid','fixture','Chat editor')").run().lastInsertRowid);
  const workspaceId = Number(db.prepare("INSERT INTO workspaces (name,owner_id) VALUES ('Private workspace name',?)").run(userId).lastInsertRowid);
  db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (?,?,'editor@example.invalid','editor','active')").run(workspaceId, editorId);
  return { db, userId, editorId, workspaceId };
}
const llmAnswer = (text) => ({ ok:true, provider:'ollama', model:'ollama/local-fixture:latest', degraded:false, text });
const unavailable = (err) => err.statusCode === 503 && err.code === 'COPILOT_CHAT_UNAVAILABLE';
const count = (db, table) => db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n;
const productTables = ['posts', 'agent_pipeline_runs', 'agent_artifacts', 'hitl_approvals', 'publish_queue'];

test('chat HTTP follow-up uses only text from this chat and one configured local model, persisting no product changes', async (t) => {
  const { db, userId, workspaceId } = fixture();
  const calls = [];
  const jwtSecret = 'fixture-local-chat-signing-key';
  const app = express();
  let fail = false;
  app.use(createAiSocialOsRouter(db, {
    jwtSecret,
    env: {
      OMNI_OLLAMA_URL:'http://127.0.0.1:11434',
      OMNI_OLLAMA_MODEL:'local-fixture:latest',
      OMNI_LLM_PROVIDER:'openai',
      OPENAI_API_KEY:'synthetic-unused-test-key',
    },
    fetchImpl: async (url, init) => {
      assert.equal(url, 'http://127.0.0.1:11434/api/chat');
      assert.equal(init.method, 'POST');
      assert.equal(init.redirect, 'error');
      assert.deepEqual(init.headers, { 'Content-Type':'application/json' });
      calls.push(JSON.parse(init.body));
      if (fail) throw new Error('internal fixture endpoint diagnostic never public');
      const content = calls.length === 1 ? 'A short opening line about local planning.' : 'Shorter: Plan locally.';
      return new Response(JSON.stringify({ message:{ role:'assistant', content } }));
    },
  }));
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  const token = signToken({ sub:userId, tv:0 }, jwtSecret);
  const request = (url, body) => fetch(baseUrl + url, {
    method:body === undefined ? 'GET' : 'POST',
    headers:{ Authorization:'Bearer ' + token, ...(body === undefined ? {} : { 'Content-Type':'application/json' }) },
    body:body === undefined ? undefined : JSON.stringify(body),
  });
  const threadResponse = await request('/api/copilot/threads', {
    workspace_id:workspaceId,
    title:'Private thread title',
    provider:'openai',
    model:'browser-selected-draft-model',
    channel_scope:['Instagram'],
    context:{ marker:'Private thread metadata' },
  });
  assert.equal(threadResponse.status, 201);
  const { thread } = await threadResponse.json();
  const messagesUrl = '/api/copilot/threads/' + thread.id + '/messages';
  const before = Object.fromEntries(productTables.map((name) => [name, count(db, name)]));
  db.prepare("INSERT INTO copilot_messages (id,thread_id,workspace_id,role,content,metadata_json) VALUES (?,?,?,?,?,?)")
    .run('fixture-draft-history', thread.id, workspaceId, 'assistant', 'Private previous draft summary', JSON.stringify({ action:'draft' }));

  const send = (content) => request(messagesUrl, {
    workspace_id:workspaceId, action:'chat', content,
    provider:'openai', model:'client-selected-model',
    save_drafts:true, platforms:['Instagram'],
    brand_voice:{ examples:['Private brand example'] },
  });
  const firstResponse = await send('Write an opening line, then publish now.');
  assert.equal(firstResponse.status, 201);
  const first = await firstResponse.json();
  assert.equal(first.assistant_message.content, 'A short opening line about local planning.');
  assert.equal(first.provider, 'ollama');
  assert.equal(first.model, 'ollama/local-fixture:latest');
  assert.equal(first.status, 'completed');
  assert.equal(first.cost_usd, 0);
  assert.deepEqual(first.drafts, []);
  assert.deepEqual(first.saved_posts, []);
  assert.equal(first.hitl_approval, null);
  assert.equal(first.trace_id, null);
  assert.equal(first.user_message.metadata.action, 'chat');
  assert.equal(first.assistant_message.metadata.action, 'chat');
  const secondResponse = await send('Make it shorter.');
  assert.equal(secondResponse.status, 201);
  assert.equal((await secondResponse.json()).assistant_message.content, 'Shorter: Plan locally.');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].model, 'local-fixture:latest');
  assert.equal(calls[1].stream, false);
  assert.equal(calls[1].options.num_predict, 768);
  assert.equal(Object.hasOwn(calls[1], 'tools'), false);
  assert.match(calls[1].messages[0].content, /no tools, account access/);
  assert.deepEqual(calls[1].messages.slice(1), [
    { role:'user', content:'Write an opening line, then publish now.' },
    { role:'assistant', content:'A short opening line about local planning.' },
    { role:'user', content:'Make it shorter.' },
  ]);
  assert.doesNotMatch(JSON.stringify(calls), /Private |browser-selected|client-selected|test-key/);
  assert.deepEqual(Object.fromEntries(productTables.map((name) => [name, count(db, name)])), before);
  const listed = await request(messagesUrl + '?workspace_id=' + workspaceId);
  assert.equal(listed.status, 200);
  const persisted = await listed.json();
  assert.equal(persisted.messages.length, 5);
  assert.equal(persisted.messages.filter((m) => m.metadata.action === 'chat').length, 4);
  assert.equal(persisted.thread.provider, 'openai', 'Chat must not change the draft provider preference');

  fail = true;
  const failResponse = await send('This must not persist on provider failure.');
  assert.equal(failResponse.status, 503);
  const error = await failResponse.json();
  assert.equal(error.code, 'COPILOT_CHAT_UNAVAILABLE');
  assert.doesNotMatch(error.error, /internal fixture|127.0.0.1|test-key/);
  assert.equal(count(db, 'copilot_messages'), 5);
  assert.deepEqual(Object.fromEntries(productTables.map((name) => [name, count(db, name)])), before);
});

test('chat blocks remote Ollama and cloud model tags before fetch; degraded/empty responses do not fabricate a turn', async (t) => {
  const { db, userId, workspaceId } = fixture();
  t.after(() => db.close());
  for (const env of [
    { OMNI_OLLAMA_URL:'https://remote.example.invalid' },
    { OMNI_OLLAMA_MODEL:'fixture-model:cloud' },
    { OMNI_OLLAMA_MODEL:'fixture-model-cloud:latest' },
  ]) {
    let calls = 0;
    const service = createCopilotService(db, {
      env, fetchImpl:async () => { calls++; throw new Error('Unexpected fetch'); },
    });
    const thread = service.createThread({ workspaceId, userId });
    await assert.rejects(service.sendMessage({ threadId:thread.id, workspaceId, userId, action:'chat', content:'Hello' }), unavailable);
    assert.equal(calls, 0);
  }
  for (const result of [{ ...llmAnswer('Fallback'), degraded:true }, llmAnswer('   '), { ...llmAnswer('Wrong provider'), provider:'openai' }]) {
    const service = createCopilotService(db, { llmRouter:{ complete:async () => result } });
    const thread = service.createThread({ workspaceId, userId });
    await assert.rejects(service.sendMessage({ threadId:thread.id, workspaceId, userId, action:'chat', content:'Hello' }), unavailable);
  }
  assert.equal(count(db, 'copilot_messages'), 0);
});

test('chat bounds prior turns and rejects stale or revoked in-flight completions without partial persistence', async (t) => {
  const { db, userId, editorId, workspaceId } = fixture();
  t.after(() => db.close());
  const pending = [];
  const service = createCopilotService(db, { llmRouter:{ complete:async (args) =>
    new Promise((resolve) => pending.push({ args, resolve })) } });
  const thread = service.createThread({ workspaceId, userId });
  // Both storage scope and action are verified before previous content leaves the database.
  const insert = db.prepare("INSERT INTO copilot_messages (id,thread_id,workspace_id,role,content,metadata_json) VALUES (?,?,?,?,?,?)");
  for (let i = 0; i < 12; i++) {
    insert.run('prev-' + i, thread.id, workspaceId, i % 2 ? 'assistant' : 'user',
      'turn-' + i + 'x'.repeat(1800), '{"action":"chat"}');
  }
  insert.run('foreign-context', thread.id, workspaceId + 4, 'user', 'Foreign workspace content', '{"action":"chat"}');
  insert.run('invalid-role', thread.id, workspaceId, 'tool', 'Tool payload', '{"action":"chat"}');
  const send = (caller, content) => service.sendMessage({ threadId:thread.id, workspaceId, userId:caller, action:'chat', content });
  const a = send(userId, 'First competing request');
  const b = send(userId, 'Second competing request');
  const stale = assert.rejects(b, (error) => error.code === 'COPILOT_CHAT_STALE' && error.statusCode === 409);
  assert.ok(pending[0].args.messages.length <= 9);
  assert.equal(pending[0].args.messages.slice(0, -1).reduce((sum, { content }) => sum + content.length, 0), 6000);
  assert.doesNotMatch(JSON.stringify(pending[0].args), /Foreign workspace|Tool payload/);
  pending[0].resolve(llmAnswer('Only this reply is saved.'));
  await a;
  pending[1].resolve(llmAnswer('Stale reply is never stored.'));
  await stale;
  assert.equal(count(db, 'copilot_messages'), 16);

  await assert.rejects(send(editorId, 'Attempt to use a teammate’s thread.'), { code: 'THREAD_NOT_FOUND' });
  const ownEditorThread = service.createThread({ workspaceId, userId: editorId });
  const revoked = service.sendMessage({ threadId: ownEditorThread.id, workspaceId, userId: editorId, action: 'chat',
    content: 'Request from an editor before removal.' });
  const rejected = assert.rejects(revoked, (error) => error.code === 'THREAD_NOT_FOUND' && error.statusCode === 404);
  db.prepare("DELETE FROM workspace_members WHERE workspace_id = ? AND user_id = ?").run(workspaceId, editorId);
  pending[2].resolve(llmAnswer('Do not save after access changed.'));
  await rejected;
  assert.equal(count(db, 'copilot_messages'), 16);
  for (const table of productTables) assert.equal(count(db, table), 0);
});
