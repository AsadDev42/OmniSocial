'use strict';
// The same thing is counted the same way on Today, in the side bar, in the bell and in Analytics.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./app-sandbox');
const NOW = Date.parse('2026-06-10T08:00:00Z');
const put = (app, name, value) => app.run(`${name}=${JSON.stringify(value)};`);

test('a platform total is not added to the accounts of that platform', () => {
  const app = loadApp({ now: NOW }), row = { platform: 'Instagram', followers: 1000, reach: 0, engagement: 0, posts_count: 0 };
  put(app, 'stats', [{ ...row, id: 1, account: '', date: '2026-05-01' }, { ...row, id: 2, account: '@me', date: '2026-06-01' }, { ...row, id: 3, platform: 'TikTok', account: '', date: '2026-06-01' }]);
  assert.deepEqual(app.run('latestStats()').map(x => x.id), [2, 3]);
});

test('a follower record needs a platform', async () => {
  const app = loadApp({ now: NOW }); put(app, 'stats', []);
  app.el('a-followers').value = '1200'; app.el('a-platform').value = '';
  await app.run('addStat()');
  assert.equal(app.run('stats.length'), 0);
  assert.ok(app.toasts.includes('Choose a platform'));
});

test('a brand that replied is due in the list, the counter and the bell', () => {
  const app = loadApp({ now: NOW });
  put(app, 'outreach', [{ id: 5, brand: '@cafe', status: 'replied', date: '2026-06-01', statusDate: '2026-06-08', note: '', from: '' }]);
  assert.equal(app.run('dueCount()'), 1);
  assert.deepEqual(app.run('notifItems().needs.filter(n=>n.kind==="followups").map(n=>n.title)'), ['@cafe replied']);
});

test('the bell drops a message that was answered in a newer one, and hidden comments', () => {
  const app = loadApp({ now: NOW }), m = { platform: 'Instagram', sender: 'Sara', kind: 'dm', status: 'read', message: 'Hi', received_at: '2026-06-09' };
  put(app, 'inbox', [{ ...m, id: 1 }, { ...m, id: 2 }, { ...m, id: 3, reply: 'Hello', reply_at: '2026-06-09' }, { ...m, id: 4, status: 'new' }, { ...m, id: 6, kind: 'comment', sender: 'Troll', hidden: true }]);
  assert.deepEqual(app.run('notifItems().alerts.map(n=>n.ref)'), [4], 'only the message after the answer is left');
});

test('the CSV holds only the account on the screen', () => {
  const app = loadApp({ now: NOW }), row = { followers: 10, reach: 0, engagement: 0, posts_count: 0, date: '2026-06-09' };
  put(app, 'stats', [{ ...row, id: 1, platform: 'Instagram', account: '@me' }, { ...row, id: 2, platform: 'TikTok', account: '@me' }]);
  app.run('csvOut="";URL={createObjectURL:b=>b,revokeObjectURL(){}};Blob=class{constructor(p){csvOut=p.join("");}};analyticsPlatform="Instagram|*";analyticsRange=0;');
  app.run('exportAnalyticsCSV()');
  assert.match(app.run('csvOut'), /Instagram/); assert.doesNotMatch(app.run('csvOut'), /TikTok/);
  put(app, 'stats', [{ ...row, id: 1, platform: 'Instagram', account: '@me', date: '2025-01-01' }]);
  app.run('analyticsPlatform="";analyticsRange=30;exportAnalyticsCSV()');
  assert.ok(app.toasts.includes('No records in this period'));
});
