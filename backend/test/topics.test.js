'use strict';
/* The rule that fills the times of a topic: topics.js, the part before the page. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const m = { exports: {} };
new Function('module', fs.readFileSync(path.join(__dirname, '../../topics.js'), 'utf8'))(m);
const R = m.exports;

const item = (id, ...texts) => ({ id, texts, files: [], used: 0, turn: 0 });
const IG = { platform: 'Instagram', account: '@one' }, X = { platform: 'X (Twitter)', account: '@one' };
/* 2026-12-21 is a Monday */
const topic = (more = {}) => ({ id: 'tips', name: 'Tips', targets: [IG], slots: { 1: ['09:00'], 4: ['18:00'] }, loop: true, paused: false, done: {}, items: [item('a', 'A1', 'A2'), item('b', 'B1'), item('c', 'C1')], ...more });
const env = (more = {}) => ({ today: '2026-12-21', past: () => false, posts: [], ...more });
const short = (r) => r.add.map((p) => p.date.slice(5) + ' ' + p.time + ' ' + p.text);

test('three posts and two times a week give four posts in 14 days, the fourth is post 1 with text 2', () => {
  const r = R.fill(topic(), env());
  assert.deepEqual(short(r), ['12-21 09:00 A1', '12-24 18:00 B1', '12-28 09:00 C1', '12-31 18:00 A2']);
  assert.deepEqual([r.add[3].topicId, r.add[3].topicSlot, r.add[3].topicItem], ['tips', '2026-12-31 18:00', 'a']);
});
test('the next opening adds only what is new', () => {
  const one = R.fill(topic(), env()), again = R.fill(one.topic, env({ posts: one.add }));
  assert.equal(again.add.length, 0);
  assert.deepEqual(short(R.fill(one.topic, env({ today: '2026-12-22', posts: one.add }))), ['01-04 09:00 B1']);
});
test('a planned post that was deleted does not come back', () => {
  const one = R.fill(topic(), env());
  assert.equal(R.fill(one.topic, env({ posts: one.add.slice(1) })).add.length, 0);
});
test('a paused topic plans nothing', () => assert.equal(R.fill(topic({ paused: true }), env()).add.length, 0));
test('stop at the end uses each post once, and a post added later still goes out', () => {
  const one = R.fill(topic({ loop: false }), env());
  assert.deepEqual(one.add.map((p) => p.text), ['A1', 'B1', 'C1']);
  assert.equal(R.nextUp(one.topic).length, 0);
  one.topic.items.push({ ...item('d', 'D1'), turn: R.newTurn(one.topic) });
  assert.deepEqual(short(R.fill(one.topic, env({ posts: one.add }))), ['12-31 18:00 D1']);
});
test('a new post in a running topic comes once in the round, not several times in a row', () => {
  const t = topic({ items: [{ ...item('a', 'A1'), used: 5, turn: 5 }, { ...item('b', 'B1'), used: 5, turn: 5 }] });
  t.items.push({ ...item('n', 'N1'), turn: R.newTurn(t) });
  assert.deepEqual(R.fill(t, env()).add.map((p) => p.text), ['A1', 'B1', 'N1', 'A1']);
});
test('a time that passed is left out', () => {
  const r = R.fill(topic(), env({ past: (d) => d === '2026-12-21' }));
  assert.equal(r.add[0].date + r.add[0].text, '2026-12-24A1');
});
test('a time taken by another post of the same account stays empty, another account does not matter', () => {
  const at = { platform: 'Instagram', text: 'x', date: '2026-12-21', time: '09:00' };
  const r = R.fill(topic(), env({ posts: [{ ...at, account: 'ONE' }] }));
  assert.equal(r.left.busy, 1); assert.equal(r.add[0].date, '2026-12-24'); assert.equal(r.add[0].text, 'A1');
  assert.equal(R.fill(topic(), env({ posts: [{ ...at, account: '@two' }] })).add.length, 4);
});
test('X does not get the same text again within 30 days, another account of the topic does', () => {
  const r = R.fill(topic({ targets: [IG, X], items: [item('a', 'A1')] }), env());
  assert.equal(r.add.filter((p) => p.platform === 'Instagram').length, 4);
  assert.equal(r.add.filter((p) => p.platform === X.platform).length, 1);
  const only = R.fill(topic({ targets: [X], items: [item('a', 'A1', 'A2')] }), env());
  assert.deepEqual(only.add.map((p) => p.text), ['A1', 'A2']); assert.equal(only.left.repeat, 2);
  const old = { platform: X.platform, account: '@one', text: 'a1 ', date: '2026-11-15', time: '10:00', status: 'posted' };
  assert.equal(R.fill(topic({ targets: [X], items: [item('a', 'A1')] }), env({ posts: [old] })).add.length, 1, 'more than 30 days ago is fine');
  assert.equal(R.fill(topic({ targets: [X], items: [item('a', 'A1')] }), env({ posts: [{ ...old, date: '2026-12-10' }] })).add[0]?.date, undefined);
});
test('a text that is too long is left out only where it is too long', () => {
  const r = R.fill(topic({ targets: [IG, X], items: [item('a', 'x'.repeat(300))] }), env({ limit: (p) => (p === X.platform ? 280 : 2200) }));
  assert.deepEqual([...new Set(r.add.map((p) => p.platform))], ['Instagram']);
});
test('taking planned posts back gives the same plan again, a post that a person changed stays', () => {
  const one = R.fill(topic(), env()), back = R.takeBack(one.topic, one.add, () => false);
  assert.equal(back.out.length, 4);
  assert.deepEqual(back.topic.items, topic().items); assert.deepEqual(back.topic.done, {});
  assert.deepEqual(short(R.fill(back.topic, env())), short(one));
  const some = R.takeBack(one.topic, one.add, (p) => p.text === 'B1');
  assert.equal(some.out.length, 3); assert.equal(some.topic.items[1].used, 1); assert.ok(some.topic.done['2026-12-24 18:00']);
});
test('fill does not change the topic it is given', () => { const t = topic(), was = JSON.stringify(t); R.fill(t, env()); assert.equal(JSON.stringify(t), was); });
