'use strict';

// Putting the server online: who may sign up, what the container sets by itself,
// and how it gives the disk to the plain user before it drops root.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { registrationOpen } = require('../src/registration');
const { fillAddress, dropRoot } = require('../src/start-container');

const ROOT = path.join(__dirname, '..', '..');

test('ALLOW_REGISTRATION=first lets one person in, also when two sign up at once', async () => {
  const before = process.env.ALLOW_REGISTRATION;
  process.env.ALLOW_REGISTRATION = 'first';
  const db = openDb(':memory:');
  const server = createApp(db, { jwtSecret: 'server-online-test-secret-0123456789' }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const join = (email) => fetch(`http://127.0.0.1:${server.address().port}/api/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password-0123' }),
  });
  try {
    const both = await Promise.all([join('one@test.example'), join('two@test.example')]);
    assert.deepEqual(both.map((r) => r.status).sort(), [201, 403]);
    const third = await join('three@test.example');
    assert.equal(third.status, 403);
    assert.equal((await third.json()).code, 'registration_closed');
    assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
    for (const word of ['0', 'false', 'No', 'off']) assert.equal(registrationOpen(db, { ALLOW_REGISTRATION: word }), false);
    for (const word of [undefined, '', '1']) assert.equal(registrationOpen(db, { ALLOW_REGISTRATION: word }), true);
  } finally {
    if (before === undefined) delete process.env.ALLOW_REGISTRATION; else process.env.ALLOW_REGISTRATION = before;
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
});

test('the public address comes from the host, and what the owner set stays', () => {
  const env = { RENDER_EXTERNAL_URL: 'https://demo.onrender.com', OMNI_PUBLIC_ORIGIN: 'https://social.example' };
  assert.equal(fillAddress(env), 'https://demo.onrender.com');
  assert.equal(env.OMNI_PUBLIC_ORIGIN, 'https://social.example');
  assert.equal(env.MEDIA_PUBLIC_BASE_URL, 'https://demo.onrender.com');
  assert.equal(env.OMNI_OAUTH_REDIRECT_BASE, 'https://demo.onrender.com');
  assert.equal(env.CORS_ORIGINS, 'https://demo.onrender.com,https://asaddev42.github.io');
  const railway = { RAILWAY_PUBLIC_DOMAIN: 'demo.up.railway.app' };
  assert.equal(fillAddress(railway), 'https://demo.up.railway.app');
  for (const bad of [{}, { RENDER_EXTERNAL_URL: 'http://plain.example' }, { RENDER_EXTERNAL_URL: 'nonsense' }]) {
    const size = Object.keys(bad).length;
    assert.equal(fillAddress(bad), '');
    assert.equal(Object.keys(bad).length, size);
  }
});

test('root is dropped after the data folder is handed over, never before', () => {
  const steps = [];
  const files = { '/data': ['omnisocial.sqlite'], '/data/media': [] };
  const plain = (p) => p.split(path.sep).join('/');
  const fakeFs = {
    mkdirSync: () => {},
    lstatSync: (p) => ({ uid: 0, gid: 0, isDirectory: () => plain(p) in files }),
    readdirSync: (p) => files[plain(p)],
    lchownSync: (p, uid) => steps.push(`own ${plain(p)} ${uid}`),
  };
  const proc = {
    getuid: () => 0,
    setgroups: () => steps.push('groups'), setgid: () => steps.push('gid'), setuid: () => steps.push('uid'),
  };
  const env = { DATABASE_PATH: '/data/omnisocial.sqlite', MEDIA_STORAGE_DIR: '/data/media' };
  assert.equal(dropRoot(env, proc, fakeFs), true);
  assert.deepEqual(steps, ['own /data 1000', 'own /data/omnisocial.sqlite 1000', 'own /data/media 1000', 'groups', 'gid', 'uid']);
  assert.equal(dropRoot(env, { getuid: () => 1000 }, fakeFs), false);
});

test('the image and the Render file keep the database and the uploads on the disk', () => {
  const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
  const docker = read('Dockerfile');
  assert.match(docker, /DATABASE_PATH=\/data\//);
  assert.match(docker, /MEDIA_STORAGE_DIR=\/data\/media/);
  assert.match(docker, /CMD \["node", "backend\/src\/start-container\.js"\]/);
  assert.doesNotMatch(docker, /^VOLUME/m); // Railway refuses to build with it
  const render = read('render.yaml');
  assert.match(render, /mountPath: \/data\n/);
  assert.match(render, /healthCheckPath: \/health\n/);
  assert.match(render, /key: ALLOW_REGISTRATION\n\s+value: first\n/);
  // Secrets are made by the host, never written here.
  for (const name of ['JWT_SECRET', 'TOKEN_ENCRYPTION_KEY']) assert.match(render, new RegExp(`key: ${name}\\n\\s+generateValue: true`));
});
