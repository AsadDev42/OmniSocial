'use strict';
/* Audit of Contacts, WhatsApp and Comments: one check for each repaired fault. The real browser files run in the
   sandbox. Private functions are reached by a line added to a copy in memory. All people are invented. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, ROOT } = require('./app-sandbox');

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const NOW = Date.parse('2026-12-23T09:00:00Z');

function start(storage = {}, { whatsapp = false, comments = false, funnels } = {}) {
  const app = loadApp({ now: NOW, storage: { 'sm-demo-off': '1', ...storage } });
  const on = {};
  app.ctx.Option = class {};
  app.ctx.__on = on;
  app.el('crm-text-pick').value = 't:hello';
  for (const id of ['crm-detail', 'crm-mark-sent', 'side-body']) {
    app.el(id).addEventListener = (type, fn) => { on[id + ':' + type] = fn; };
  }
  const load = (file, extra) => {
    const source = read(file), end = source.lastIndexOf('})();');
    vm.runInContext(source.slice(0, end) + extra + source.slice(end), app.ctx, { filename: file });
  };
  if (funnels) app.ctx.OmniSites = { listProjects: () => funnels.map((f) => ({ ...f })) };
  // The page is built only when it is not there yet.
  app.ctx.document.getElementById = (id) => (id === 'crm-mounted' && !app.built ? null : app.el(id));
  load('contacts-crm.js', `window.__crm = { addPeople, stepsOf, conversationsOf, addStep, change, openMessage,
    form(next) { readContactForm = () => next; }, select(id) { selectedId = id; } };`);
  app.built = true;
  if (whatsapp) load('whatsapp-inbox.js', `window.__wa = { rows: () => rows, isOptedOut, addReceived, savedContact, importChat, editPerson, contactFor,
    init() { localMode = true; rows = loadLocalThreads(); },
    dialog(phone, values) { openDialog = (t, h, o) => { window.__dialog = o; return window.__ui = { q: s => values[s] || (values[s] = { value: "", addEventListener() {}, focus() {} }), fail: m => { throw new Error(m); }, close() {}, dlg: { addEventListener() {} } }; };
      wirePhone = () => ({ box: { focus() {} }, read: () => phone ? readNumber(phone, "92") : { empty: true, text: "" } }); showThread = async () => {}; } };`);
  if (comments) load('comment-dm-inbox.js', 'window.__cm = { build, dmLine, commentHTML };');
  app.run('__undo = []; toast = (m, u) => { __toast(m); if (u) __undo.push(u); };');
  if (whatsapp) app.run('__wa.init()');
  app.on = on;
  return app;
}
const lead = (extra) => ({ name: 'Mira Test', email: 'mira@example.invalid', channel: 'Website / Funnel', source: 'Shop A › Form', tags: ['website'], stage: 'lead', ...extra });
const crmRows = (app, pick) => app.run(`OmniContacts.load().map(${pick})`);
const FUNNELS = [{ id: 'fa', name: 'Shop A', kind: 'funnel' }, { id: 'fb', name: 'Shop B', kind: 'funnel' }];
const BRAND = [{ id: 5, brand: '@invented.brand', platform: 'Instagram', status: 'sent', date: '2026-12-01', statusDate: '2026-12-01' }];

test('1: the picker keeps the tag, links Outreach, and its Undo takes all of it back', () => {
  const app = start({ 'sm-outreach': BRAND });
  app.run('OmniContacts.load(); __crm.addPeople([{ name: "@invented.brand", handle: "@invented.brand", channel: "Instagram", outreachId: 5 }], "expo")');
  assert.ok(crmRows(app, 'c => c.tags')[0].includes('expo'));
  assert.equal(app.run('outreach[0].contact_id === OmniContacts.load()[0].id'), true);
  assert.match(app.toasts.at(-1), /1 person added to Contacts/);
  app.run('__undo.pop()()');
  assert.equal(app.run('OmniContacts.load().length'), 0);
  assert.equal(app.run('outreach[0].contact_id === undefined'), true);
});

test('1: an ad form still gets counts and an Undo from the public function', () => {
  const app = start();
  const out = app.run('__out = OmniContacts.addPeople([{ name: "Mira Test", email: "mira@example.invalid", channel: "Instagram" }]); __out');
  assert.deepEqual([out.added, out.merged, out.capped], [1, 0, 0]);
  assert.equal(app.run('__out.undo()'), true);
  assert.equal(app.run('OmniContacts.load().length'), 0);
});

const CHAT = (extra) => ({ id: 'local-1', displayName: 'Zed Test', phone: '+92 300 0000001', messages: [], unreadCount: 0, ...extra });
const said = (who, body, at) => ({ who, body, at: new Date(at) });
function importInto(app, messages) {
  app.ctx.__messages = messages;
  app.run('__wa.dialog("+92 300 0000001", { "#wa-im-me": { value: "Me", addEventListener() {} } }); __wa.importChat(__messages.map(m => ({ ...m, at: new Date(m.at) })), "WhatsApp Chat with Zed Test.txt"); __dialog.onSubmit()');
}

test('2: STOP in an imported chat stops the person, a later START does not, and the same file never stops them twice', () => {
  const stop = [said('Zed Test', 'hi', '2026-12-20T05:00:00Z'), said('Me', 'our offer', '2026-12-21T05:00:00Z'), said('Zed Test', 'STOP', '2026-12-22T05:00:00Z')];
  let app = start({ 'sm-wa-local-threads': [] }, { whatsapp: true });
  importInto(app, stop);
  assert.deepEqual(app.run('__wa.rows().map(r => [r.optedOut, r.optedOutAt])'), [[true, '2026-12-22T05:00:00.000Z']]);
  assert.match(app.toasts.at(-1), /They asked you to stop/);
  app.run('__wa.rows()[0].optedOut = false');
  importInto(app, stop);
  assert.equal(app.run('__wa.isOptedOut(__wa.rows()[0])'), false);

  app = start({ 'sm-wa-local-threads': [] }, { whatsapp: true });
  importInto(app, [...stop, said('Zed Test', 'START', '2026-12-22T08:00:00Z')]);
  assert.equal(app.run('__wa.isOptedOut(__wa.rows()[0])'), false);
});

test('2: an imported STOP also stops the known contact and ends the yes to broadcasts', () => {
  const app = start({ 'sm-wa-local-threads': [CHAT()], 'sm-contacts': [{ id: 'c1', name: 'Zed Test', phone: '+92 300 0000001', channel: 'WhatsApp Business', stage: 'qualified', waConsent: { at: '2026-12-01T00:00:00Z', how: 'form' } }] }, { whatsapp: true });
  importInto(app, [said('Me', 'our offer', '2026-12-21T05:00:00Z'), said('Zed Test', 'STOP', '2026-12-22T05:00:00Z')]);
  assert.deepEqual(crmRows(app, 'c => [c.stage, c.optedOut, c.waConsent || null]'), [['opted_out', true, null]]);
});

test('3a: allowing a person in Contacts opens the WhatsApp chat too, and Undo stops both again', () => {
  const app = start({ 'sm-wa-local-threads': [CHAT()] }, { whatsapp: true });
  app.run('__wa.contactFor(__wa.rows()[0]); __wa.addReceived(__wa.rows()[0], "STOP")');
  const both = () => app.run('[__wa.isOptedOut(__wa.rows()[0]), JSON.parse(localStorage.getItem("sm-wa-local-threads"))[0].optedOut, OmniContacts.load()[0].optedOut]');
  assert.deepEqual(both(), [true, true, true]);
  app.run('OmniContacts.moveStage(OmniContacts.load()[0].id, "lead")');
  assert.deepEqual(both(), [false, false, false]);
  app.run('__undo.pop()()');
  assert.deepEqual(both(), [true, true, true]);
});

test('3b: the lead rule leaves out a chat that asked to stop and says so', () => {
  const source = read('walkthrough-2026-12-21.js');
  const code = /const matches=rule=>\{[\s\S]*?\n {2}\};/.exec(source)[0];
  const matches = vm.runInNewContext(`(({ threads, crm, person }) => { ${code} return matches; })`)({
    threads: () => [{ name: 'Zed', optedOut: true, inbound: ['price please'] }, { name: 'Mira', optedOut: false, inbound: ['Price?'] }],
    crm: () => ({ createFinder: () => () => null }), person: (t) => t,
  });
  const m = matches({ keyword: 'price' });
  assert.deepEqual([m.all.length, m.fresh.map((t) => t.name).join(), m.stopped], [2, 'Mira', 1]);
  assert.match(source, /asked you to stop/);
});

test('4: opted out people of a file, a list and an ad form are stopped in Outreach, and Undo removes only that', () => {
  const ways = [
    'OmniContacts.importCsvText("Name,Handle,Channel,Stage\\nBrand,@invented.brand,Instagram,Opted out\\n")',
    '__crm.addPeople([{ name: "Brand", handle: "@invented.brand", channel: "Instagram", optedOut: true }])',
    '__undo.push(OmniContacts.addPeople([{ name: "Brand", handle: "@invented.brand", channel: "Instagram", optedOut: true }]).undo)',
  ];
  for (const way of ways) {
    const app = start({ 'sm-outreach': BRAND, 'sm-outreach-opt-outs': [{ brand: '@other.brand', date: '2026-12-01' }] });
    app.run('OmniContacts.load()');
    app.run('void (' + way + ')');
    assert.equal(app.run('outStopped("@invented.brand")'), true, way);
    app.run('__undo.pop()()');
    assert.deepEqual(app.run('[outStopped("@invented.brand"), outStopped("@other.brand"), OmniContacts.load().length]'), [false, true, 0], way);
  }
});

test('4: Undo keeps a stop that was there before the import', () => {
  const app = start({ 'sm-outreach': BRAND, 'sm-outreach-opt-outs': [{ brand: '@invented.brand', date: '2026-12-01' }] });
  app.run('OmniContacts.load(); OmniContacts.importCsvText("Name,Handle,Channel,Stage\\nBrand,@invented.brand,Instagram,Opted out\\n"); __undo.pop()()');
  assert.equal(app.run('outStopped("@invented.brand")'), true);
});

test('5: messages stay with a contact after its name is changed, and Undo forgets the old name', () => {
  const app = start({ 'sm-inbox': [{ id: 1, kind: 'dm', platform: 'Instagram', sender: 'mira.t', message: 'hi', received_at: '2026-12-22', status: 'new' }] });
  app.run('openInboxContact(1)');
  app.run(`(() => { const c = OmniContacts.load()[0]; __crm.select(c.id); __crm.form({ ...JSON.parse(JSON.stringify(c)), name: "Mira Test", custom: {} });
    __on["crm-detail:submit"]({ preventDefault() {}, target: { id: "crm-edit-form" } }); })()`);
  assert.deepEqual(crmRows(app, 'c => c.name'), ['Mira Test']);
  assert.equal(app.run('!!inboxContact(inbox[0]) && __crm.conversationsOf(OmniContacts.load()[0]).length'), 1);
  app.run('openInboxContact(1)');
  assert.equal(app.run('OmniContacts.load().length'), 1);
  app.run('__undo.pop()()');
  assert.deepEqual(crmRows(app, 'c => [c.name, c.aliases || null]'), [['mira.t', null]]);
});

test('5: a number added to a chat goes to its contact, but never one that another contact has', () => {
  const add = (contacts) => {
    const app = start({ 'sm-wa-local-threads': [CHAT({ phone: undefined, contactId: 'c1' })], 'sm-contacts': [{ id: 'c1', name: 'Zed Test', channel: 'WhatsApp Business', stage: 'lead' }, ...contacts] }, { whatsapp: true });
    app.run('__wa.dialog("+92 300 0000001", { "#wa-new-name": { value: "Zed Test", focus() {} } }); void __wa.editPerson(__wa.rows()[0]); __dialog.onSubmit()');
    assert.equal(app.run('__wa.savedContact(__wa.rows()[0]).id'), 'c1');
    return app.run('OmniContacts.load().find(c => c.id === "c1").phone').replace(/\D/g, '');
  };
  assert.equal(add([]), '923000000001');
  assert.equal(add([{ id: 'c2', name: 'Other Test', phone: '+92 300 0000001', channel: 'WhatsApp Business', stage: 'lead' }]), '');
});

test('6: the second step shows its day', () => {
  const app = start();
  app.run('OmniContacts.saveManualSource({ name: "Mira Test", handle: "@mira.t", channel: "Instagram" }); __crm.change(OmniContacts.load()[0].id, x => { __crm.addStep(x, "Call", "2026-12-28"); __crm.addStep(x, "Send price", "2026-12-30"); })');
  assert.deepEqual(app.run('__crm.stepsOf(OmniContacts.load()[0]).map(s => [s.text, s.day])'), [['Call', '2026-12-28'], ['Send price', '2026-12-30']]);
});

test('7: a comment of someone who asked to stop never waits for a DM and its menu offers none', () => {
  const post = { id: 9, platform: 'Instagram', account: '@studio.test', text: 'Write GUIDE', status: 'posted', date: '2026-12-22', time: '10:00', dm: { on: true, match: 'word', words: ['guide'], message: 'Here it is' } };
  const comment = (id, sender) => ({ id, kind: 'comment', platform: 'Instagram', sender, message: 'guide', post: 'Write GUIDE', post_id: 9, received_at: '2026-12-22', status: 'new' });
  const app = start({ 'sm-posts': [post], 'sm-inbox': [comment(1, '@zed.t'), comment(2, '@mira.t')], 'sm-contacts': [{ id: 'c1', name: 'Zed Test', handle: '@zed.t', channel: 'Instagram', stage: 'opted_out', optedOut: true }] }, { comments: true });
  assert.deepEqual(app.run('(() => { const b = __cm.build(), p = b.posts[0]; return [b.byRow.get(1).state, b.byRow.get(2).state, b.waiting, p.asked, p.waiting, p.done + p.waiting + p.late + p.aside]; })()'), ['stopped', 'waiting', 1, 2, 1, 2]);
  const html = (id) => app.run(`(() => { const b = __cm.build(), x = inbox.find(y => y.id === ${id}); return __cm.commentHTML(x, b, {}) + __cm.dmLine(x, b.byRow.get(${id}), b); })()`);
  assert.match(html(1), /Asked you not to write/);
  assert.doesNotMatch(html(1), /data-cm="dm(-open|-copy|-sent)?"/);
  assert.match(html(2), /data-cm="dm-open"/);
  assert.match(html(2), /data-cm="dm-copy"/);
});

const DM = { id: 1, kind: 'dm', platform: 'Instagram', sender: '@mira.t', message: 'How much?', received_at: '2026-12-22', status: 'new', draft: 'half an answer' };
const MIRA = { id: 'c1', name: 'Mira Test', handle: '@mira.t', phone: '+92 300 0000002', channel: 'Instagram', stage: 'lead' };

test('8: a DM marked as sent in Contacts answers the message, once in the history, and Undo opens it again', async () => {
  const app = start({ 'sm-inbox': [DM], 'sm-contacts': [MIRA] });
  app.run('closeSidePanel = async () => {}; OmniContacts.load(); __crm.openMessage("c1", "dm")');
  app.el('crm-text').value = 'It is 20.';
  const before = app.run('inbox');
  await app.on['crm-mark-sent:click']();
  assert.deepEqual(app.run('store.get("sm-inbox").map(x => [x.status, x.reply])'), [['replied', 'It is 20.']]);
  assert.equal(app.run('JSON.stringify(OmniContacts.load()[0].timeline).includes("It is 20.")'), false);
  app.run('__undo.pop()()');
  assert.deepEqual(app.run('store.get("sm-inbox")'), before);
  assert.equal(before[0].draft, 'half an answer');
});

test('8: without a waiting message the DM is kept in the history as before', async () => {
  const app = start({ 'sm-contacts': [MIRA] });
  app.run('closeSidePanel = async () => {}; OmniContacts.load(); __crm.openMessage("c1", "dm")');
  app.el('crm-text').value = 'Hello Mira';
  await app.on['crm-mark-sent:click']();
  assert.match(crmRows(app, 'c => c.timeline[0].text')[0], /Hello Mira/);
});

test('11: the message panel offers the saved replies of the way that is chosen', () => {
  const app = start({ 'sm-contacts': [MIRA], 'sm-saved-replies': [{ id: 'r1', title: 'Only in DMs', body: 'Dm words', in: ['dm'] }, { id: 'r2', title: 'Only in comments', body: 'x', in: ['comment'] }],
    'sm-wa-saved-replies': [{ id: 'r3', title: 'Only in WhatsApp', body: 'Wa words' }] });
  app.storage.setItem('sm-saved-replies', JSON.stringify([...app.run('store.get("sm-saved-replies")'), { id: 'r3', wa: true, in: [] }]));
  app.run('OmniContacts.load(); __crm.openMessage("c1", "dm")');
  const titles = () => [...app.el('crm-text-pick').innerHTML.matchAll(/Only in \w+/g)].map((m) => m[0]);
  assert.deepEqual(titles(), ['Only in DMs']);
  app.on['side-body:click']({ target: { closest: () => ({ dataset: { crmBy: 'whatsapp' } }) } });
  assert.deepEqual(titles(), ['Only in WhatsApp']);
});

test('12: with only WhatsApp chats the empty page does not offer a button that would bring in nobody', () => {
  const app = start({ 'sm-wa-local-threads': [CHAT()] }, { whatsapp: true });
  app.run('OmniContacts.render()');
  assert.match(app.el('crm-list').innerHTML, /No contacts yet/);
  assert.doesNotMatch(app.el('crm-list').innerHTML, /crm-empty-sync/);
  const other = start({ 'sm-inbox': [DM] });
  other.run('OmniContacts.render()');
  assert.match(other.el('crm-list').innerHTML, /crm-empty-sync/);
});

test('funnels: a person who sends the form of a second funnel counts in both, with both campaigns', () => {
  const app = start({}, { funnels: FUNNELS });
  app.ctx.__leads = [lead({ funnelId: 'fa', funnelName: 'Shop A', utmCampaign: 'spring' }), lead({ funnelId: 'fb', funnelName: 'Shop B', utmCampaign: 'summer', source: 'Shop B › Form' })];
  app.run('__leads.forEach(l => OmniContacts.upsert(l, { dedupeTimeline: true })); __leads.forEach(l => OmniContacts.upsert(l, { dedupeTimeline: true }))');
  assert.deepEqual(crmRows(app, 'c => [c.funnelId, c.funnelName, c.funnelIds, c.utmCampaign]'), [['fa', 'Shop A', ['fb'], 'spring']]);
  assert.deepEqual(crmRows(app, 'c => c.tags')[0], ['website', 'spring', 'summer']);
  assert.deepEqual(app.run('["fa", "fb", "fc"].map(id => OmniContacts.funnelContacts({ id, name: "" }).length)'), [1, 1, 0]);
  app.run('OmniContacts.renameFunnel({ id: "fb", name: "Shop B2" }, "Shop B")');
  assert.deepEqual(crmRows(app, 'c => [c.funnelId, c.funnelName]'), [['fa', 'Shop A']]);
});

test('funnels: both stay through a merge and its Undo, and through a CSV file', () => {
  const app = start({ 'sm-contacts': [{ id: 'c1', name: 'Mira Test', email: 'mira@example.invalid', channel: 'Instagram', stage: 'lead', funnelId: 'fa', funnelName: 'Shop A' },
    { id: 'c2', name: 'Mira T', handle: '@mira.t', channel: 'Instagram', stage: 'lead', funnelId: 'fb', funnelName: 'Shop B' }] }, { funnels: FUNNELS });
  const seen = () => app.run('["fa", "fb"].map(id => OmniContacts.funnelContacts({ id, name: "" }).map(c => c.id))');
  app.run('OmniContacts.load(); __merged = OmniContacts.mergeContacts("c1", "c2"); 0');
  assert.deepEqual(seen(), [['c1'], ['c1']]);
  app.ctx.__csv = app.run('OmniContacts.exportCsv()');
  assert.match(app.ctx.__csv, /Shop A \| Shop B/);
  app.run('__merged.undo()');
  assert.deepEqual(seen(), [['c1'], ['c2']]);
  app.run('localStorage.setItem("sm-contacts", "[]"); OmniContacts.load(); OmniContacts.importCsvText(__csv)');
  assert.deepEqual(crmRows(app, 'c => [c.funnelId, c.funnelName, c.funnelIds]'), [['fa', 'Shop A', ['fb']]]);
});

test('funnels: someone of a deleted funnel can be added to another one, and Undo puts the old one back', () => {
  const old = { id: 'c1', name: 'Mira Test', email: 'mira@example.invalid', channel: 'Website / Funnel', stage: 'lead', funnelId: 'gone', funnelName: 'Old shop' };
  const app = start({ 'sm-contacts': [old, { ...old, id: 'c2', name: 'Zed Test', email: 'zed@example.invalid', funnelId: 'fa', funnelName: 'Shop A' }] }, { funnels: FUNNELS });
  assert.deepEqual(app.run('OmniContacts.load().map(c => OmniContacts.hasFunnel(c))'), [false, true]);
  const r = app.run('__r = OmniContacts.addToFunnel([{ name: "Mira Test", email: "mira@example.invalid" }, { name: "Zed Test", email: "zed@example.invalid" }], { id: "fb", name: "Shop B" }); __r');
  assert.deepEqual([r.ok, r.linked, r.skipped], [true, 1, 1]);
  assert.deepEqual(crmRows(app, 'c => [c.funnelId, c.funnelName]'), [['fb', 'Shop B'], ['fa', 'Shop A']]);
  app.run('__r.undo()');
  assert.deepEqual(crmRows(app, 'c => c.funnelId'), ['gone', 'fa']);
});
