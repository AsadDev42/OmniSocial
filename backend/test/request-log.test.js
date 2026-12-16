const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { requestLogger, logUnexpectedRequest } = require('../src/request-log');

function fixture(method, statusCode) {
  const req = { method };
  // Request content is outside the logger's input contract. There are no
  // real paths, identifiers, credentials, or provider data in this fixture.
  for (const field of ['path', 'url', 'originalUrl', 'params', 'query', 'headers', 'body']) {
    Object.defineProperty(req, field, { get: () => assert.fail('Logger read request ' + field) });
  }
  const res = Object.assign(new EventEmitter(), {
    statusCode,
    sentHeaders: new Map(),
    set(name, value) { this.sentHeaders.set(name, value); },
  });
  return { req, res };
}

function quiet(t, value) {
  const before = process.env.OMNI_QUIET_LOG;
  if (value === undefined) delete process.env.OMNI_QUIET_LOG;
  else process.env.OMNI_QUIET_LOG = value;
  t.after(() => {
    if (before === undefined) delete process.env.OMNI_QUIET_LOG;
    else process.env.OMNI_QUIET_LOG = before;
  });
}

test('access line reads the registered route at finish and keeps request ID, method, status and time', t => {
  quiet(t, undefined);
  const entries = [];
  const send = requestLogger(line => entries.push(line));
  const first = fixture('GET', 200);
  send(first.req, first.res, () => {
    assert.equal(first.res.sentHeaders.get('X-Request-Id'), first.req.id);
    assert.match(first.req.id, /^req-[0-9a-z]+-1$/);
    first.req.route = { path: '/api/library/:id' };
  });
  assert.deepEqual(entries, []);
  first.res.emit('finish');
  assert.equal(entries.length, 1);
  assert.match(entries[0], new RegExp('^\\[api\\] ' + first.req.id + ' GET /api/library/:id 200 \\d+ms$'));
  const health = fixture('HEAD', 204);
  send(health.req, health.res, () => { health.req.route = { path: '/health' }; });
  health.res.emit('finish');
  assert.notEqual(health.req.id, first.req.id);
  assert.match(entries[1], new RegExp('^\\[api\\] ' + health.req.id + ' HEAD /health 204 \\d+ms$'));
});

test('an early response without a registered template uses a fixed route label', t => {
  quiet(t, undefined);
  const lines = [];
  const send = requestLogger(line => lines.push(line));
  for (const registered of [undefined, { path: ['/health', '/ready'] }]) {
    const entry = fixture('OPTIONS', 204);
    send(entry.req, entry.res, () => { entry.req.route = registered; });
    entry.res.emit('finish');
    assert.match(lines.at(-1), / OPTIONS \(no route\) 204 \d+ms$/);
  }
  assert.equal(lines.length, 2);
});

test('quiet access logs still attach a request ID and call the next handler', t => {
  quiet(t, '1');
  const { req, res } = fixture('GET', 200);
  let next = 0;
  requestLogger(() => assert.fail('unexpected access log'))(req, res, () => { next++; });
  req.route = { path: '/health' };
  res.emit('finish');
  assert.equal(res.sentHeaders.get('X-Request-Id'), req.id);
  assert.equal(next, 1);
});

test('unexpected error diagnostics use fixed text and the safe route and request ID', () => {
  const { req } = fixture('GET', 500);
  req.id = 'req-unit-1';
  req.route = { path: '/api/library/:id' };
  const lines = [];
  logUnexpectedRequest(req, line => lines.push(line));
  delete req.route;
  logUnexpectedRequest(req, line => lines.push(line));
  assert.deepEqual(lines, [
    '[api-error] req-unit-1 GET /api/library/:id 500 Unexpected server error',
    '[api-error] req-unit-1 GET (no route) 500 Unexpected server error',
  ]);
});
