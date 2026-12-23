'use strict';
// Followers on Today: one list, biggest account first, with the change since the record before.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./app-sandbox');

function draw(stats) {
  const app = loadApp();
  app.run(`stats=${JSON.stringify(stats)}`);
  const el = app.el('dash-chart');
  app.call('renderChart', 'dash-chart');
  return el.innerHTML;
}
const names = html => [...html.matchAll(/class="fl-who"><b>([^<]*)/g)].map(m => m[1]);
const row = (platform, account, followers, date) => ({ platform, account, followers, date });

test('accounts stand in order of size, with total and change', () => {
  const html = draw([row('TikTok', '@small', 10, '2026-12-01'), row('TikTok', '@small', 7, '2026-12-08'), row('Instagram', '@big', 1000, '2026-12-01'), row('Instagram', '@big', 1200, '2026-12-08')]);
  assert.deepEqual(names(html), ['@big', '@small']);
  assert.match(html, /<b>1,207<\/b><span>followers on 2 accounts/);
  assert.match(html, /fl-diff is-up">\+197</);
  assert.match(html, /fl-diff is-down">−3</);
});

test('one record is no growth, and nothing is claimed about it', () => {
  const html = draw([row('YouTube', '', 5, '2026-12-01')]);
  assert.match(html, /followers on 1 account</);
  assert.match(html, /First record/);
  assert.doesNotMatch(html, /since the last record/);
  assert.deepEqual(names(html), ['YouTube']);
});

test('more than eight accounts lead to Analytics, and a name is never read as HTML', () => {
  const html = draw(Array.from({ length: 10 }, (_, i) => row('Instagram', '@a' + i + (i === 9 ? '<img>' : ''), i + 1, '2026-12-01')));
  assert.equal(names(html).length, 8);
  assert.match(html, /See all 10 in Analytics/);
  assert.doesNotMatch(html, /<img>/);
});

test('no records show the way to add numbers', () => assert.match(draw([]), /No follower records yet/));
