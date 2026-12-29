'use strict';
// Settings: a short menu that still reaches every page. Today: a few rows of each list, only the steps that are left.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, ROOT } = require('./app-sandbox');

const settings = fs.readFileSync(path.join(ROOT, 'settings-tabs.js'), 'utf8');
const brand = i => ({ id: i, brand: 'Brand ' + i, handle: '@b' + i, status: 'todo', date: '2026-01-01', note: '' });
const steps = html => [...html.matchAll(/<div class="step"><b>([^<]*)/g)].map(m => m[1]);

test('every page that shares a menu line is a real Settings page, and is on one line only', () => {
  const at = settings.indexOf('const PAIRS = '), end = settings.indexOf('];', at);
  const pairs = new Function('return ' + settings.slice(at + 'const PAIRS = '.length, end + 1))();
  const ids = pairs.flatMap(p => p.slice(1));
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(settings, new RegExp(`id: "${id}"`), id);
  for (const p of pairs) assert.ok(p.length >= 3, p[0]);
});

test('Today shows three brands and leads to the rest', () => {
  const app = loadApp();
  app.run(`posts=[];outreach=${JSON.stringify([1, 2, 3, 4, 5].map(brand))}`);
  app.call('renderDash');
  const shown = app.el('dash-outreach').innerHTML + app.el('dash-due').innerHTML;
  assert.equal(new Set(shown.match(/Brand \d/g)).size, 3);
  const all = [app.el('dash-outreach-all'), app.el('dash-due-all')].find(b => !b.hidden);
  assert.equal(all.textContent, 'See all 5');
  assert.equal(all.dataset.args, '["outreach"]');
});

test('Today has no "See all" when everything is on the page', () => {
  const app = loadApp();
  app.run(`posts=[];outreach=${JSON.stringify([1, 2, 3].map(brand))}`);
  app.call('renderDash');
  assert.equal(app.el('dash-outreach-all').hidden, true);
  assert.equal(app.el('dash-due-all').hidden, true);
});

test('only the steps that are left are listed', () => {
  const app = loadApp();
  app.run('posts=[]');
  app.call('renderOnboard');
  assert.deepEqual(steps(app.el('onboard').innerHTML), ['Add an account', 'Write your first post', 'Give it a date']);
  app.run("posts=[{id:1,status:'draft',platform:'TikTok',caption:'a',date:''}]");
  app.call('renderOnboard');
  assert.deepEqual(steps(app.el('onboard').innerHTML), ['Add an account', 'Give it a date']);
  assert.match(app.el('onboard').innerHTML, /Two steps left/);
});
