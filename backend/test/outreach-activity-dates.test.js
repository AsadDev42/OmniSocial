const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { karachiNowString } = require('../src/scheduler');

const today = () => karachiNowString().slice(0, 10);

async function loggedInOutreach(t) {
  const db = openDb(':memory:');
  let externalRequests = 0;
  const server = createApp(db, {
    jwtSecret: 'fixture-only-outreach-dates',
    authWebhookUrl: 'off',
    fetchImpl: () => { externalRequests += 1; throw new Error('No external calls permitted in this test'); },
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
    assert.equal(externalRequests, 0);
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const credentials = { email: 'outreach-dates@example.invalid', password: 'fixture-only-passphrase' };
  let token;
  const call = async (method, path, body, headers = {}) => {
    const response = await fetch(base + path, { method, headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, json: await response.json() };
  };
  const success = async (expected, ...args) => {
    const result = await call(...args);
    assert.equal(result.status, expected, JSON.stringify(result.json));
    return result.json;
  };
  const auth = await success(201, 'POST', '/api/auth/register', { ...credentials, name: 'QA Outreach' });
  assert.equal(auth.email_service_configured, false);
  token = auth.token;
  const payload = {
    brand: '@CopperHabits', from_account: '@fixture_workshop', date: '2025-02-02',
    note: 'Keep this note exactly.\n Second line.',
  };
  const first = await success(201, 'POST', '/api/outreach', payload, { 'Idempotency-Key': 'record-first-message' });
  return { call, success, first, payload, path: '/api/outreach/' + first.id,
    signInAgain: async () => {
      token = (await success(200, 'POST', '/api/auth/login', credentials)).token;
    },
  };
}

test('a sent-date-only correction updates its mirrors after create and exact retry', async t => {
  const { first, payload, path, success, signInAgain } = await loggedInOutreach(t);
  const retried = await success(200, 'POST', '/api/outreach', payload, { 'Idempotency-Key': 'record-first-message' });
  assert.deepEqual(retried, first);
  const updated = await success(200, 'PUT', path, { date: '2025-02-03' });
  assert.equal(updated.id, first.id);
  assert.equal(updated.status, 'sent');
  assert.equal(updated.date, '2025-02-03');
  assert.equal(updated.status_date, updated.date);
  assert.deepEqual(JSON.parse(updated.status_dates), { sent: updated.date });
  assert.equal(updated.note, payload.note);
  assert.equal(updated.from_account, payload.from_account);
  await signInAgain();
  const list = await success(200, 'GET', '/api/outreach?status=sent');
  assert.equal(list.scope, 'personal');
  assert.equal(list.total, 1);
  assert.deepEqual(list.outreach, [updated]);
});

test('status-only follow-up gets the actual recorded date and its event can be corrected independently', async t => {
  const { first, path, success, signInAgain } = await loggedInOutreach(t);
  const before = today();
  const followed = await success(200, 'PUT', path, { status: 'followup' });
  assert.ok([before, today()].includes(followed.status_date), followed.status_date);
  assert.deepEqual(JSON.parse(followed.status_dates), { sent: first.date, followup: followed.status_date });
  const corrected = await success(200, 'PUT', path, { status_date: '2025-02-09' });
  assert.equal(corrected.date, first.date);
  assert.deepEqual(JSON.parse(corrected.status_dates), { sent: first.date, followup: '2025-02-09' });
  const sentCorrection = await success(200, 'PUT', path, { date: '2025-02-03' });
  assert.equal(sentCorrection.status_date, '2025-02-09');
  assert.deepEqual(JSON.parse(sentCorrection.status_dates), { sent: '2025-02-03', followup: '2025-02-09' });
  const second = await success(200, 'PUT', path, { status: 'followup2', status_date: '2025-02-13' });
  assert.equal(second.status_date, '2025-02-13');
  const back = await success(200, 'PUT', path, { status: 'followup' });
  assert.equal(back.status_date, '2025-02-09');
  await signInAgain();
  const snapshot = await success(200, 'GET', '/api/sync');
  assert.deepEqual(snapshot.outreach, [{ ...back, status_dates: {
    sent: '2025-02-03', followup: '2025-02-09', followup2: '2025-02-13',
  } }]);
});

test('the saved active date can be corrected in a single field without rewriting the first event', async t => {
  const { first, path, success } = await loggedInOutreach(t);
  await success(200, 'PUT', path, { status: 'followup', status_date: '2025-02-06' });
  const fixed = await success(200, 'PUT', path, { status_date: '2025-02-07' });
  assert.equal(fixed.date, first.date);
  assert.equal(fixed.status_date, '2025-02-07');
  assert.deepEqual(JSON.parse(fixed.status_dates), { sent: first.date, followup: fixed.status_date });
});

test('explicit conflicts, out-of-order or future corrections change neither data nor sync version', async t => {
  const { first, path, call, success } = await loggedInOutreach(t);
  await success(200, 'PUT', path, { status: 'followup', status_date: '2025-02-06' });
  const before = await success(200, 'GET', '/api/sync');
  for (const body of [
    { date: '2025-02-04', status_dates: { sent: '2025-02-05' } },
    { status_date: '2025-02-07', status_dates: { sent: first.date, followup: '2025-02-08' } },
    { date: '2025-02-08' },
    { status_date: '2025-02-01' },
    { status_date: '2090-12-30' },
  ]) {
    const result = await call('PUT', path, body);
    assert.equal(result.status, 400, JSON.stringify(result.json));
  }
  assert.deepEqual(await success(200, 'GET', '/api/sync'), before);
});

test('normalizing dates never reopens a do-not-contact record or modifies its history', async t => {
  const { first, path, success } = await loggedInOutreach(t);
  await success(200, 'POST', '/api/outreach/opt-outs', { brand: first.brand, blocked: true });
  const before = await success(200, 'GET', '/api/outreach?status=closed');
  assert.equal(before.total, 1);
  await success(409, 'PUT', path, { status: 'followup' });
  assert.deepEqual(await success(200, 'GET', '/api/outreach?status=closed'), before);
});
