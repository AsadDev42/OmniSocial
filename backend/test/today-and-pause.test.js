'use strict';
/* Today answers as rows, pause from the account menu, first team name. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, standIn } = require('./app-sandbox');

test('an account that posts by itself can be paused and resumed', async () => {
  const app = loadApp({ storage: { 'sm-posts': [] } });
  app.run('backend.token="x";myRole="owner";connections=[{id:5,workspace_id:1,status:"connected",platform:"Instagram",handle:"@studio",publishing_queue:{paused:false,revision:0},auto_publish:{can_publish:true}}];connLoad="ok";0');
  app.run('var menus=[];kebabMenu=(l,items)=>{menus.push(items);return"";};renderAccounts();0');
  const words = () => app.run('menus.flat().map(x=>x[0]+">"+x[1])');
  assert.ok(words().includes('Pause posting>pauseAccount'));
  app.run('connections[0].publishing_queue.paused=true;menus=[];renderAccounts();0');
  assert.ok(words().includes('Resume posting>pauseAccount'));
  app.run('myRole="editor";menus=[];renderAccounts();0');
  assert.ok(!words().some((w) => w.includes('pauseAccount')), 'only owners and admins');
  assert.equal(app.run('typeof ACTIONS.pauseAccount'), 'function');
});

test('the answer on Today lists its posts as buttons that open them', () => {
  const app = loadApp({ storage: { 'sm-posts': [] } }), made = [], opened = [];
  app.ctx.document.createElement = () => { const b = standIn({ addEventListener: (t, fn) => { b.press = fn; } }); made.push(b); return b; };
  app.ctx.OmniAnswers = { answer: () => ({ text: 'For today: 1 late post.', rows: [{ t: 'Instagram: News', go: { to: 'post', id: 7 } }] }), open: (go) => opened.push(go.id), plain: () => 'plain' };
  app.call('askAI', 'What is due today?');
  assert.equal(app.el('ai-answer').textContent, 'For today: 1 late post.');
  assert.deepEqual(made.map((b) => b.textContent), ['Instagram: News']);
  made[0].press();
  assert.deepEqual(opened, [7]);
});
