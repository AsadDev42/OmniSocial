'use strict';

// v109: funnel data flow, WhatsApp hub, separate Messages and Comments, honest controls, phone layout.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const app = read('app.js');
const html = read('index.html');
const hub = read('walkthrough-2026-12-21.js');
const hubCss = read('walkthrough-2026-12-21.css');
const flowCss = read('funnel-flow.css');

// Runs the real Contacts module on a page with no DOM: only its data functions matter here.
function contactsPage(seed = {}) {
  const data = new Map(Object.entries(seed).map(([k, v]) => [k, JSON.stringify(v)]));
  const localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
    key: (i) => [...data.keys()][i] ?? null,
    get length() { return data.size; },
  };
  const noop = () => {};
  const document = {
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener: noop, dispatchEvent: noop, createElement: () => ({ style: {}, dataset: {}, append: noop, setAttribute: noop }),
    body: { append: noop }, documentElement: { dataset: {} }, readyState: 'complete',
  };
  const window = { addEventListener: noop, dispatchEvent: noop };
  window.OmniSites = { listProjects: () => [{ id: 'f1', name: 'Lead magnet', kind: 'funnel' }] };
  const context = { window, document, localStorage, console, setTimeout, clearTimeout, URL, Blob, Event, CustomEvent: Event, crypto: globalThis.crypto, toast: noop, resolvePlatform: (s) => String(s || '') };
  vm.runInNewContext(read('contacts-crm.js'), context, { filename: 'contacts-crm.js' });
  return { crm: window.OmniContacts, saved: () => JSON.parse(data.get('sm-contacts') || '[]') };
}

describe('v109 funnel data flow', () => {
  const funnel = { id: 'f1', name: 'Lead magnet' };

  it('adds picked people once, links an existing person, and can undo', () => {
    const { crm, saved } = contactsPage();
    crm.upsert({ name: 'Amina', phone: '+92 300 1234567', channel: 'WhatsApp Business', source: 'WhatsApp Inbox' });
    const people = [
      { name: 'Amina', phone: '923001234567', channel: 'WhatsApp Business', source: 'WhatsApp Inbox' },
      { name: '@brightcafe', handle: '@brightcafe', channel: 'Instagram', source: 'Comments' },
    ];
    const first = crm.addToFunnel(people, funnel);
    assert.equal(first.ok, true);
    assert.deepEqual([first.added, first.linked, first.skipped], [1, 1, 0]);
    assert.equal(saved().length, 2, 'the same phone number does not create a second person');
    assert.ok(saved().every((c) => c.funnelId === 'f1'));

    assert.equal(crm.addToFunnel(people, funnel).ok, false, 'a second run adds nobody');
    assert.equal(saved().length, 2);

    assert.equal(first.undo(), true);
    assert.equal(saved().length, 1);
    assert.ok(!saved()[0].funnelId);
  });

  it('never pulls an opted-out person into a funnel', () => {
    const { crm } = contactsPage({ 'sm-contacts': [{ id: 'c1', name: 'Sara', email: 'sara@example.com', channel: 'Instagram', stage: 'opted_out', optedOut: true }] });
    const result = crm.addToFunnel([{ name: 'Sara', email: 'sara@example.com', channel: 'Instagram' }], funnel);
    assert.equal(result.ok, false);
    assert.equal(result.skipped, 1);
  });

  it('keeps people attached when the funnel is renamed', () => {
    const { crm, saved } = contactsPage();
    crm.addToFunnel([{ name: 'Bilal', email: 'bilal@example.com', channel: 'Instagram' }], funnel);
    assert.equal(crm.renameFunnel({ id: 'f1', name: 'Checklist' }, 'Lead magnet'), 1);
    assert.equal(saved()[0].funnelName, 'Checklist');
  });

  it('imports form leads into the matching funnel with their source', () => {
    const { crm, saved } = contactsPage();
    const result = crm.importCsvText('name,email,utm_source,funnel\nHina,hina@example.com,bio-link,Lead magnet\n');
    assert.equal(result.ok, true);
    assert.equal(saved()[0].funnelId, 'f1');
    assert.equal(saved()[0].utmSource, 'bio-link');
  });

  it('ships the funnel map everywhere the app shell is listed', () => {
    for (const file of ['funnel-flow.js', 'funnel-flow.css']) {
      assert.ok(html.includes(file), `${file} in index.html`);
      assert.ok(read('sw.js').includes(file), `${file} in the offline shell`);
      assert.ok(read('update-check.js').includes(file), `${file} in the update list`);
    }
  });
});

describe('v109 navigation and connections', () => {
  it('keeps Messages and Comments as separate sidebar and More items with their own counts', () => {
    assert.match(html, /id="nav-inbox"|data-s="inbox"/);
    assert.match(html, /<button type="button" data-s="comments" title="Comments">/);
    assert.match(app, /MORE_SECTIONS=\[\["inbox","Messages"\],\["comments","Comments"\],\["whatsapp","WhatsApp"\]/);
    assert.match(app, /MORE_COUNT_IDS=\{inbox:"nav-inbox-count",comments:"nav-comments-count",whatsapp:"nav-whatsapp"/);
  });

  it('never presents demo accounts as connected', () => {
    assert.match(app, /The Demo label is only an example\. This account is not connected\./);
    assert.match(app, /demo:\["hollow","Demo"\]/);
    assert.match(app, /st==="demo"\?"Not connected"/, 'the row says it next to the label');
    assert.match(app, /marked:\["","Marked as used"\]/, 'the user\'s own mark is not called a connection');
    assert.match(app, /accIsDemo/);
  });

  it('lets the bell be filtered by kind and lists WhatsApp and expiring connections', () => {
    const fn = app.slice(app.indexOf('function notifItems(){'), app.indexOf('return {needs:needs.filter(on)'));
    for (const kind of ['tokens', 'followups', 'posts', 'messages', 'comments']) assert.ok(fn.includes(`"${kind}"`), kind);
    assert.match(fn, /OmniWhatsAppInbox/);
  });
});

describe('v109 honest settings and brands', () => {
  it('has no built-in brands, personal defaults, browser prompts or pretend switches', () => {
    const extras = hub.slice(hub.indexOf('const BRANDS_KEY'), hub.indexOf('/* AI chat history'));
    assert.ok(extras.length > 1000);
    assert.doesNotMatch(extras, /The Neon Company|everything stays separate|\bprompt\(|wt-set-mcp|wt-set-ai/);
    assert.match(extras, /sm-account-/, 'using a brand changes the account Compose opens with');
  });

  it('backs up and clears every new data key', () => {
    const extra = app.slice(app.indexOf('const BACKUP_EXTRA_KEYS='), app.indexOf('const BACKUP_STORAGE_KEYS='));
    for (const key of ['sm-wa-tools', 'sm-wa-local-rule-drafts', 'sm-brands', 'sm-prefs']) assert.ok(extra.includes(`"${key}"`), key);
    assert.equal(app.split('/^(sm|wt)-/.test(k)').length - 1, 2, 'both clear actions also remove the v108 key names');
  });
});

describe('v109 layout', () => {
  it('keeps the desktop sidebar in view while the page scrolls', () => {
    assert.match(hubCss, /^aside\{position:sticky;/m);
    assert.doesNotMatch(hubCss, /^aside\{position:relative/m);
  });

  it('keeps toasts, the queue filter and the status dropdown usable on a phone', () => {
    assert.match(flowCss, /body #toast,body #toast\.show\{transform:none\}/);
    assert.match(flowCss, /qfilter-open/);
    const toolbar = html.slice(html.indexOf('id="q-toolbar"'), html.indexOf('id="q-chips"'));
    assert.match(toolbar, /qfilter-btn/);
    const select = hubCss.slice(hubCss.indexOf('.inbox-list-toolbar select{\n'));
    assert.doesNotMatch(select.slice(0, select.indexOf('}')), /background:/, 'the shorthand would erase the arrow');
  });
});

describe('v109 signed-in sessions', () => {
  const start = app.indexOf('let authEpoch=0;');
  const source = app.slice(start, app.indexOf('\n}\n', app.indexOf('async function beFetch(path,opts){')) + 3);

  function session(answer) {
    const box = {
      backend: { url: 'https://api.example.com', email: 'qa@example.com', token: 'one' },
      connections: [], myRole: '', workspaceId: 7, teamMembers: [], workspaces: [], auditLog: [],
      localStorage: { getItem: () => null, setItem() {} }, window: {}, setSync() {}, beSave() {}, beStatus() {},
      renderConnect() {}, renderTeam() {}, renderComposerWorkspace() {}, localDataTotal: () => 0,
      AbortController, setTimeout, clearTimeout, URL, console,
      fetch: async () => { const a = answer(box) || {}; return { ok: a.status < 400, status: a.status, json: async () => a.body }; },
    };
    vm.runInNewContext(`${source}\nthis.call=beFetch;this.epoch=()=>authEpoch;`, box);
    return box;
  }

  it('drops an answer that belongs to the previous account', async () => {
    const s = session((box) => { box.backend.token = 'two'; return { status: 200, body: { secret: 1 } }; });
    await assert.rejects(s.call('/api/posts'), /session changed/);
    assert.equal(s.backend.token, 'two', 'the new account stays signed in');
  });

  it('signs out once on 401 and tells the modules why', async () => {
    const s = session(() => ({ status: 401, body: {} }));
    await assert.rejects(s.call('/api/posts'), (e) => e.status === 401);
    assert.equal(s.backend.token, '');
    assert.equal(s.workspaceId, null);
    assert.equal(s.epoch(), 1);
  });

  it('passes the status and code on, in English', async () => {
    const s = session(() => ({ status: 503, body: { error: 'Workspace nahi mila', code: 'whatsapp_unavailable' } }));
    await assert.rejects(s.call('/api/x'), (e) => e.status === 503 && e.code === 'whatsapp_unavailable' && e.message === 'Workspace not found.');
  });

  it('defines every shared function the connected inbox modules call', () => {
    for (const name of ['personalSyncScope', 'manualInboxBlock', 'localOwnerScope', 'localizeServerError']) {
      assert.match(app, new RegExp(`function ${name}\\(`), name);
    }
    assert.match(app, /const postActionBusy=new Set\(\);/);
  });
});
