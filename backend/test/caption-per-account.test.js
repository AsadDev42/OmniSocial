'use strict';
// Several accounts are chosen: each one can have a text of its own, also when they are on the same platform.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./app-sandbox');

const A = { platform: 'Instagram', account: '@brand' }, B = { platform: 'Instagram', account: '@shop' }, C = { platform: 'Instagram', account: '@films' };
const LI = { platform: 'LinkedIn Profile', account: '@me' }, LP = { platform: 'LinkedIn Page', account: '@company' };
function composer(text = 'For all') {
  const app = loadApp();
  for (const [id, value] of Object.entries({ 'p-text': text, 'p-platform': A.platform, 'p-account': A.account, 'p-status': 'draft', 'p-date': '', 'p-time': '', 'p-tz': 'Asia/Karachi', 'p-recycle': '0', 'p-recycle-until': '',
    'p-workspace': '', 'p-media': '', 'p-comment': '', 'p-variant-x': '', 'p-variant-li': '', 'p-type': 'post' })) app.el(id).value = value;
  for (const id of ['p-text', 'cx-own-text']) app.el(id).closest = () => null;
  app.run('posts=[];renderAccountSelect=a=>{if(a)document.getElementById("p-account").value=a;};');
  return app;
}
const texts = app => app.run('pickedAccounts().map(t=>[t.account,composerText(t)])').map(x => [...x]);
const saved = app => app.run('posts').map(p => [p.account, app.call('effectiveVariant', p)]);

test('three accounts of one platform are saved with three texts', async () => {
  const app = composer();
  app.call('toggleAccount', B); app.call('toggleAccount', C);
  app.call('setOwnFor', A, 'For the brand'); app.call('setOwnFor', C, 'For the films');
  assert.deepEqual(texts(app), [['@brand', 'For the brand'], ['@shop', 'For all'], ['@films', 'For the films']]);
  await app.run('addPost()');
  assert.deepEqual(saved(app), [['@brand', 'For the brand'], ['@shop', 'For all'], ['@films', 'For the films']]);
});

test('a text stays with its account when the first account is unticked and ticked again', () => {
  const app = composer();
  app.call('toggleAccount', B);
  app.call('setOwnFor', A, 'For the brand');
  app.call('toggleAccount', A);
  assert.deepEqual(texts(app), [['@shop', 'For all']], 'the next account does not take over the text');
  app.call('toggleAccount', A);
  assert.deepEqual(texts(app), [['@shop', 'For all'], ['@brand', 'For the brand']]);
});

test('LinkedIn profile and page can have different texts', async () => {
  const app = composer();
  app.call('toggleAccount', LI); app.call('toggleAccount', LP);
  app.call('setOwnFor', LI, 'As a person');
  assert.deepEqual(texts(app).slice(1), [['@me', 'As a person'], ['@company', 'For all']]);
  await app.run('addPost()');
  assert.deepEqual(saved(app), [['@brand', 'For all'], ['@me', 'As a person'], ['@company', 'For all']]);
});

test('a draft brings back every text, and an older draft keeps one text per platform', () => {
  const app = composer();
  app.call('toggleAccount', B); app.call('setOwnFor', B, 'For the shop');
  const draft = JSON.parse(JSON.stringify(app.run('collectComposerDraft()')));
  const next = composer(''); next.call('applyComposerDraft', draft);
  assert.deepEqual(texts(next), [['@brand', 'For all'], ['@shop', 'For the shop']]);
  const old = { ...draft, own: { Instagram: 'Platform text' } }; delete old.texts;
  const third = composer(''); third.call('applyComposerDraft', old);
  assert.deepEqual(texts(third), [['@brand', 'Platform text'], ['@shop', 'Platform text']]);
});

test('the text for all may stay empty when every account has its own', async () => {
  const app = composer('');
  app.call('toggleAccount', B); app.call('setOwnFor', B, 'For the shop');
  await app.run('addPost()');
  assert.equal(app.run('posts.length'), 0);
  assert.match(app.el('p-error').textContent, /No text yet for @brand on Instagram/);
  app.call('setOwnFor', A, 'For the brand');
  await app.run('addPost()');
  assert.deepEqual(saved(app), [['@brand', 'For the brand'], ['@shop', 'For the shop']]);
});

test('the length is checked for each account', async () => {
  const app = composer();
  app.call('toggleAccount', B); app.call('setOwnFor', B, 'x'.repeat(2300));
  app.el('p-status').value = 'ready'; app.el('p-date').value = '2099-01-01';
  await app.run('addPost()');
  assert.equal(app.run('posts.length'), 0);
  assert.match(app.el('p-error').textContent, /@shop on Instagram \(100 over\)/);
});
