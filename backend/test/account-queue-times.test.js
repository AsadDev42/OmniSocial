'use strict';
/* Queue times of a single account, in the real app.js. No request leaves this machine. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');

const NOW = Date.parse('2026-12-23T06:00:00Z'); // a Wednesday
const own = { 'Instagram|studio': { times: ['07:15', '21:45'], byDay: false } };
const open = (accounts, more = {}) => loadApp({ now: NOW, storage: { 'sm-tz': 'UTC', 'sm-queue-slots': ['09:00', '13:00'], 'sm-prefs': { queue: { accounts, ...more } }, 'sm-posts': [] } });
const post = (fields) => ({ id: 1, order: 1, platform: 'Instagram', account: '@studio', text: 'News', date: '', time: '', status: 'draft', timezone: 'UTC', post_type: 'post', variants: {}, history: [], recycle: 0, ...fields });

test('an account with its own times uses them, every other account keeps the general ones', () => {
  const a = open(own);
  assert.deepEqual(a.call('slotsFor', '2026-12-24', { platform: 'Instagram', account: '@Studio' }), ['07:15', '21:45'], 'the @ and capitals do not matter');
  assert.deepEqual(a.call('slotsFor', '2026-12-24', { platform: 'Facebook', account: '@studio' }), ['09:00', '13:00'], 'the same name on another platform is another account');
  assert.deepEqual(a.call('slotsFor', '2026-12-24', { platform: 'Instagram', account: '@other' }), ['09:00', '13:00']);
  assert.deepEqual(a.call('slotsFor', '2026-12-24'), ['09:00', '13:00']);
});

test('own times can differ by weekday, and an empty day stays empty for that account only', () => {
  const a = open({ 'Instagram|studio': { times: ['10:00'], byDay: true, days: { 4: ['18:00', '06:00'], 5: [] } } });
  const at = (day) => a.call('slotsFor', day, { platform: 'Instagram', account: '@studio' });
  assert.deepEqual(at('2026-12-24'), ['06:00', '18:00'], 'Thursday');
  assert.deepEqual(at('2026-12-25'), [], 'Friday');
  assert.deepEqual(a.call('slotsFor', '2026-12-25', { platform: 'X', account: '@studio' }), ['09:00', '13:00']);
});

test('own times win over general weekday times', () => {
  const a = open(own, { byDay: true, days: { 4: ['23:00'] } });
  assert.deepEqual(a.call('slotsFor', '2026-12-24', { platform: 'Instagram', account: '@studio' }), ['07:15', '21:45']);
  assert.deepEqual(a.call('slotsFor', '2026-12-24', { platform: 'Instagram', account: '@other' }), ['23:00']);
});

test('the next free time of a post follows its account', () => {
  const a = open(own);
  assert.deepEqual(a.call('nextQueueSlot', post({})), { date: '2026-12-23', time: '07:15' });
  assert.deepEqual(a.call('nextQueueSlot', post({ account: '@other' })), { date: '2026-12-23', time: '09:00' });
});

test('damaged saved times fall back to the general ones', () => {
  for (const bad of [{ 'Instagram|studio': 'x' }, { 'Instagram|studio': ['09:30'] }, { 'Instagram|studio': {} }, 'nothing', null]) {
    assert.deepEqual(open(bad).call('slotsFor', '2026-12-24', { platform: 'Instagram', account: '@studio' }), ['09:00', '13:00'], JSON.stringify(bad));
  }
});

test('own times follow an account to its new name and come back with Undo', () => {
  const a = open(own, { byDay: false });
  a.run('var back=renameAccountUses("Instagram","@studio","@studio.new")');
  const keys = () => Object.keys(JSON.parse(a.storage.getItem('sm-prefs')).queue.accounts);
  assert.deepEqual(keys(), ['Instagram|studio.new']);
  a.run('back()');
  assert.deepEqual(keys(), ['Instagram|studio']);
});

test('a backup file keeps the own times', () => {
  const a = open(own);
  const kept = a.call('validateBackupPreferences', { 'sm-prefs': { queue: { accounts: { 'Instagram|studio': { times: ['07:15'], byDay: true, days: { 4: ['18:00'] } } } } } });
  assert.match(JSON.stringify(kept), /"Instagram\|studio":\{"times":\["07:15"\],"byDay":true,"days":\{"4":\["18:00"\]\}\}/);
});

test('a new workspace made from another one takes the general times, not those of a single account', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'workspaces.js'), 'utf8');
  const line = src.match(/if \(keep\.queue\) \{[^\n]*?keep\.queue = general; \}/);
  assert.ok(line, 'the copy leaves the accounts out');
  const keep = { queue: { byDay: true, days: { 1: ['08:20'] }, accounts: own } };
  new Function('keep', 'obj', line[0])(keep, (v) => v || {});
  assert.deepEqual(keep.queue, { byDay: true, days: { 1: ['08:20'] } });
  assert.ok(src.indexOf('["queue", "inbox"') < src.indexOf(line[0]) && src.indexOf(line[0]) < src.indexOf('out["sm-prefs"] = JSON.stringify(keep)'), 'after the copy and before it is saved');
});

test('every place that picks a time for a post passes the post on', () => {
  const root = path.join(__dirname, '..', '..');
  const calls = ['app.js', 'assistant-answers.js'].flatMap((f) => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/(?<!function )slotsFor\(((?:[^()]|\([^()]*(?:\([^()]*\))?[^()]*\))*)\)/g)].map((m) => f + ': ' + m[1]));
  assert.ok(calls.length >= 6, 'found the calls');
  const alone = calls.filter((c) => !/,\s*(p|main|mainTarget\(\))$/.test(c));
  assert.deepEqual(alone, ['app.js: ds'], 'only the general time list of a calendar day is for no account');
});
