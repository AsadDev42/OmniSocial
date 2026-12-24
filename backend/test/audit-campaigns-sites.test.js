'use strict';

/* Ads & Campaigns and Sites & Funnels: one check for every fix of the December audit.
   The files run without a browser. A small line at their end lets a test call what is inside. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, standIn, ROOT } = require('./app-sandbox');

const NOW = Date.parse('2026-12-23T09:00:00Z');
const FILES = { contacts: 'contacts-crm.js', extras: 'ad-extras.js', camp: 'campaigns-ai.js', flow: 'funnel-flow.js', pages: 'page-extras.js', sites: 'sites-funnels.js' };

function start(storage = {}, fetch) {
  const app = loadApp({ storage, now: NOW, fetch }), press = {}, real = app.ctx.document.getElementById, undo = [];
  let mounted = false;
  app.ctx.document.getElementById = (id) => (id === 'sites-mounted' && !mounted ? ((mounted = true), null) : real(id));
  app.el('site-form-review').dataset = {};
  for (const id of ['s-sites', 'site-delete-proj']) app.el(id).addEventListener = (type, fn) => { if (type === 'click') (press[id] ||= []).push(fn); };
  app.ctx.setTimeout = (fn, ms) => { if (!ms) fn(); return 0; };
  app.ctx.__undo = undo;
  vm.runInContext('toast=(m,u)=>{__toast(m);if(u)__undo.push(u)};__asked=[];{const old=askDialog;askDialog=async m=>{__asked.push(m);return old()}}', app.ctx);
  for (const [name, file] of Object.entries(FILES)) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8'), end = text.lastIndexOf('})();');
    vm.runInContext(`${text.slice(0, end)};globalThis.__${name}=code=>eval(code);${text.slice(end)}`, app.ctx, { filename: file });
  }
  const inside = (name) => (code) => {
    const got = app.ctx[`__${name}`](`(()=>{${code}})()`);
    return got && typeof got === 'object' && typeof got.then !== 'function' ? JSON.parse(JSON.stringify(got)) : got;
  };
  return { ...app, press, camp: inside('camp'), sites: inside('sites'), flow: inside('flow'), asked: () => app.run('__asked'), undo: () => undo.pop()() };
}

const PICTURE = 'data:image/png;base64,AAAA';
const campaign = (more) => ({ id: 'c1', name: 'Winter tea', status: 'running', goal: 'leads', platforms: ['meta'], currency: 'USD', budget: 10, budgetType: 'daily', startDate: '2026-12-01', endDate: '',
  approvedAt: '2026-12-01T08:00:00.000Z', launchedAt: '2026-12-01', utmCampaign: 'winter-tea', audience: 'Tea drinkers', ads: [{ id: 'ad-1', name: 'Ad 1', copy: 'Warm up', headline: 'New tea', src: PICTURE }], log: [], ...more });
const person = (id, more) => ({ id, name: id, email: `${id}@example.com`, stage: 'lead', channel: 'Instagram', timeline: [], tags: [], ...more });
const funnel = (more) => ({ id: 'fun1', name: 'Tea box', kind: 'funnel', domain: 'https://tea.example/box', accent: '#6d28d9', look: {}, versions: [], pages: [
  { id: 'p1', title: 'Start', slug: 'start', blocks: [{ id: 'b1', type: 'form', heading: 'Get it', body: '', cta: 'Send', formAction: 'omni' }] },
  { id: 'p2', title: 'Thanks', slug: 'thanks', blocks: [{ id: 'b2', type: 'hero', heading: 'Thank you', body: '' }] }], ...more });
const HOST = { url: 'https://omni.example', slug: 'tea-box', version: 'v1', online: true };
const online = (more) => funnel({ host: HOST, domain: 'https://omni.example/p/tea-box/', ...more });
const openedOn = (app, id = 'fun1') => app.sites(`activeProjId='${id}';activePageId='p1'`);

// The owner's server. down: which part does not answer.
function server(app, { down = '', leads = [] } = {}) {
  const calls = [];
  app.ctx.OmniAppHooks = { getBackend: () => ({ url: HOST.url, token: 't', email: 'owner@example.com' }), beFetch: async (url, options = {}) => {
    const what = options.method || (url.includes('/leads') ? 'LEADS' : 'GET');
    calls.push(what);
    if (what === down) throw new Error('The server did not answer.');
    if (what === 'LEADS') return { leads: leads.filter((x) => x.id > Number(url.split('after=')[1] || 0)), more: false };
    return { site: { slug: 'tea-box', version: 'v1', online: true }, visits: [], leads: [] };
  } };
  return calls;
}
const pressDelete = (app) => app.press['site-delete-proj'][0]({});

/* ---- Sites & Funnels ---- */
test('1: Link in Bio shows only posts that are out, and keeps every block of the owner in its place', () => {
  const posts = [{ id: '1', text: 'Secret price', status: 'draft', date: '2027-01-05', platform: 'Instagram', account: '@tea' }, { id: '2', text: 'Waits for a yes', status: 'review', date: '2026-12-30', platform: 'Instagram' },
    { id: '3', text: 'Already out', status: 'posted', date: '2026-12-01', platform: 'Instagram' }];
  const block = (id, type, body = '') => ({ id, type, heading: id, body });
  const bio = { id: 'site-link-in-bio', name: 'Bio', kind: 'bio', pages: [{ id: 'b', title: 'Bio', slug: 'bio', blocks: [block('first', 'bio-links', 'A | https://a.example'), block('words', 'text'), block('press', 'bio-links', 'B | https://b.example'),
    block('old', 'bio-posts', 'Instagram | 2027-01-05 | Secret price'), block('mail', 'form'), block('order', 'form'), block('end', 'text')] }] };
  const app = start({ 'sm-sites': [bio], 'sm-posts': posts, 'sm-bio': [{ name: 'Shop', url: 'https://shop.example' }] });
  app.sites('generateLinkInBio()');
  const blocks = app.sites('return projects.find(p=>p.kind==="bio").pages[0].blocks');
  assert.deepEqual(blocks.slice(1).map((b) => b.id), ['first', 'words', 'press', 'old', 'mail', 'order', 'end']);
  assert.equal(blocks[0].type, 'bio-profile');
  assert.match(blocks[1].body, /shop\.example/);
  assert.equal(blocks[3].body, 'B | https://b.example');
  assert.match(blocks[4].body, /Already out/);
  assert.doesNotMatch(app.sites('const p=projects.find(p=>p.kind==="bio");return compilePageHtml(p,p.pages[0],true)'), /Secret price|Waits for a yes/);

  const none = start({ 'sm-sites': [bio], 'sm-posts': posts.slice(0, 2) });
  none.sites('generateLinkInBio()');
  assert.doesNotMatch(none.storage.getItem('sm-sites'), /Secret price/, 'an older list with a draft goes away on Update');
});

test('2: a lead of the server carries the tag of its campaign, and not the name of a funnel link', () => {
  const app = start({ 'sm-sites': [funnel()], 'sm-campaigns': [campaign()] });
  const tags = (name) => app.sites(`return leadContact(projects[0],{id:1,page:'p1',at:'2026-12-23T08:00:00Z',source:'meta',campaign:'${name}',fields:[{type:'name',label:'Name',value:'Nora'}]}).tags`);
  assert.deepEqual(tags('winter-tea'), ['website', 'winter-tea']);
  assert.deepEqual(tags('tea-box'), ['website']);
});

test('3: an online project goes offline first, with its leads in Contacts, and is not deleted when that fails', async () => {
  const lead = { id: 7, page: 'p1', at: '2026-12-23T08:00:00Z', source: 'meta', campaign: '', fields: [{ type: 'name', label: 'Name', value: 'Nora' }, { type: 'email', label: 'Email', value: 'nora@example.com' }] };
  const left = (app) => app.sites('return projects.map(p=>p.id)');
  const run = async (options, choice = 'delete') => {
    const app = start({ 'sm-sites': [online()] });
    const calls = options ? server(app, options) : [];
    openedOn(app);
    app.ctx.__sites(`askOnline=async()=>'${choice}'`);
    await pressDelete(app);
    return { app, calls };
  };
  const good = await run({ leads: [lead] });
  assert.deepEqual(left(good.app), []);
  assert.ok(good.calls.indexOf('LEADS') < good.calls.indexOf('DELETE'));
  assert.match(good.app.storage.getItem('sm-contacts'), /nora@example\.com/);
  good.app.undo();
  assert.deepEqual(good.app.sites('return [projects[0].id,projects[0].host||null,projects[0].domain]'), ['fun1', null, ''], 'back, and honest about being offline');

  for (const [down, words] of [['LEADS', /^Not deleted\. .*Contacts/], ['DELETE', /^Not deleted\. The server/]]) {
    const { app, calls } = await run({ down });
    assert.deepEqual(left(app), ['fun1'], down);
    assert.match(app.toasts.at(-1), words);
    if (down === 'LEADS') assert.ok(!calls.includes('DELETE'), 'leads that could not be read stay on the server');
  }
  const out = await run(null);
  assert.deepEqual(left(out.app), ['fun1']);
  assert.match(out.app.toasts.at(-1), /^Not deleted\. Sign in to omni\.example first\./);

  const kept = await run({}, 'archive');
  assert.deepEqual([kept.app.sites('return projects[0].archived'), kept.calls.includes('DELETE')], [true, false]);
  const cancelled = await run({}, '');
  assert.deepEqual([left(cancelled.app), cancelled.calls.includes('DELETE')], [['fun1'], false]);
});

test('3: a project that was online before asks again when its last leads cannot be read', async () => {
  for (const [second, rest] of [[false, ['fun1']], [true, []]]) {
    const app = start({ 'sm-sites': [online({ host: { ...HOST, online: false }, domain: '' })] });
    openedOn(app);
    app.answer(true, second);
    await pressDelete(app);
    assert.deepEqual(app.sites('return projects.map(p=>p.id)'), rest);
    assert.equal(app.asked().length, 2);
  }
});

test('3: the question offers Archive, take offline and Cancel', async () => {
  const app = start({ 'sm-sites': [online()] }), on = {};
  const box = standIn({ addEventListener: (type, fn) => { on[type] = fn; }, close: () => on.close() });
  app.ctx.document.createElement = () => box;
  const press = async (value) => { const got = app.ctx.__sites('askOnline(projects[0])'); on.click({ target: { closest: () => ({ dataset: { gone: value } }) } }); return got; };
  assert.equal(await press('archive'), 'archive');
  assert.deepEqual([...box.innerHTML.matchAll(/data-gone="(\w*)"/g)].map((m) => m[1]), ['', 'delete', 'archive']);
  assert.equal(await press('delete'), 'delete');
  assert.equal(await press(''), '');
});

test('3: reminders go away with the last funnel, but not when the list cannot be read', () => {
  const data = (sites) => ({ 'sm-sites': sites, 'sm-prefs': { funnels: [{ id: 'fun1', on: true, steps: [] }] }, 'sm-wa-tools': { scheduled: [{ id: 'ff_p1_s1', name: 'Nora', msg: 'Hi', at: '2026-12-22T00:00:00Z', funnelId: 'fun1' }, { id: 'own', name: 'Mine' }] } });
  const left = (sites) => { const app = start(data(sites)); app.flow('syncReminders()'); return JSON.parse(app.storage.getItem('sm-wa-tools')).scheduled.map((x) => x.id); };
  assert.deepEqual(left([]), ['own']);
  assert.deepEqual(left('{broken'), ['ff_p1_s1', 'own']);
});

test('4: bringing back a version changes the pages, not the address', () => {
  const old = { id: 'v1', num: 1, at: '2026-12-01', note: '', snapshot: { name: 'Tea box', domain: '', pages: funnel().pages.slice(0, 1) } };
  const app = start({ 'sm-sites': [online({ versions: [old] })] });
  openedOn(app);
  const button = { dataset: { verRestore: 'v1' } };
  for (const fn of app.press['s-sites']) fn({ target: { closest: (s) => (s === '[data-ver-restore]' ? button : null) } });
  assert.deepEqual(app.sites('const p=projects[0];return [p.pages.length,p.domain,onlineState(p)[1]]'), [1, 'https://omni.example/p/tea-box/', 'Online']);
  app.undo();
  assert.deepEqual(app.sites('const p=projects[0];return [p.pages.length,p.domain]'), [2, 'https://omni.example/p/tea-box/']);
});

test('12: a copied step is not on the way of the visitors', () => {
  for (const [id, before] of [['p1', 'Thanks'], ['p2', null]]) {
    const app = start({ 'sm-sites': [funnel()] });
    openedOn(app);
    app.sites(`duplicatePage('${id}')`);
    assert.equal(app.sites(`const p=projects[0];return nextStep(p,p.pages.find(x=>x.id==='${id}'))?.page?.title??null`), before);
    assert.equal(app.sites('return projects[0].pages.length'), 3);
    assert.match(app.toasts.at(-1), /No step leads to it yet/);
  }
});

test('small: only the address of the funnel itself counts as its link', () => {
  const app = start();
  const uses = (text, domain) => app.flow(`return usesLink(${JSON.stringify(text)},{domain:${JSON.stringify(domain)},pages:[{slug:'thanks'}]},{safeUrl:x=>x,slug:x=>x})`);
  const box = 'https://tea.example/box', root = 'https://tea.example/';
  for (const yes of ['See https://tea.example/box', 'https://tea.example/box/?utm_source=x', 'https://TEA.example/Box.', 'tea.example/box/thanks.html', 'https://www.tea.example/box#a', '(https://tea.example/box)']) assert.equal(uses(yes, box), true, yes);
  for (const no of ['https://tea.example/box-2', 'https://tea.example/boxes', 'https://green-tea.example/box', 'https://my.tea.example/box', 'https://tea.example/']) assert.equal(uses(no, box), false, no);
  for (const yes of ['https://tea.example', 'https://tea.example/?a=1', 'Go to tea.example.', 'https://tea.example/thanks.html', 'https://tea.example/index.html']) assert.equal(uses(yes, root), true, yes);
  for (const no of ['https://tea.example/blog', 'https://tea.example.org', 'https://tea.example/thanks-2', 'hello@tea.example']) assert.equal(uses(no, root), false, no);
});

/* ---- Ads & Campaigns ---- */
test('5: a new yes to the budget does not take a running campaign back to approved', async () => {
  for (const [status, after] of [['running', 'running'], ['paused', 'paused'], ['draft', 'approved']]) {
    const app = start({ 'sm-campaigns': [campaign({ status, approvedAt: '' })] });
    app.answer(true);
    await app.camp('return approve("c1")');
    assert.deepEqual(app.camp('const c=get("c1");return [c.status,Boolean(c.approvedAt)]'), [after, true]);
    app.undo();
    assert.deepEqual(app.camp('const c=get("c1");return [c.status,c.approvedAt]'), [status, '']);
  }
});

test('6: a person counts for one campaign, a used tag is refused, and an old tag keeps its people', () => {
  const app = start({ 'sm-campaigns': [campaign(), campaign({ id: 'c2', utmCampaign: 'winter-tea-2' })], 'sm-contacts': [person('nora', { utmCampaign: 'winter-tea' })] });
  const counts = () => app.camp('return all().map(c=>[c.utmCampaign,peopleOf(c).tagged.length])');
  assert.deepEqual(counts(), [['winter-tea', 1], ['winter-tea-2', 0]]);
  app.camp('setTag("c2","Winter tea")');
  assert.deepEqual(counts(), [['winter-tea', 1], ['winter-tea-2', 0]]);
  assert.match(app.toasts.at(-1), /tag of another campaign/);
  app.camp('setTag("c1","cold days")');
  assert.deepEqual(counts(), [['cold-days', 1], ['winter-tea-2', 0]]);
  assert.equal(app.camp('return byTag("winter-tea")'), 'c1');
  assert.equal(app.camp('return holdsRef("Hi (Ref: winter-tea)",get("c1"))'), true);
  assert.equal(app.camp('return freeTag("Winter tea")'), 'winter-tea-3');
  app.undo();
  assert.deepEqual(app.camp('const c=get("c1");return [c.utmCampaign,c.oldTags]'), ['winter-tea', []]);

  const field = { dataset: { campField: 'utmCampaign' }, value: 'winter-tea-2', type: 'text', tagName: 'INPUT', matches: () => false };
  app.ctx.__field = field;
  app.camp('openId="c1";onType({target:__field});flush()');
  assert.equal(app.camp('return get("c1").utmCampaign'), 'winter-tea', 'half a tag is not saved while typing');
  app.camp('onChange({target:__field})');
  assert.equal(field.value, 'winter-tea');
});

test('7: the same day typed twice asks first, and undo brings back what was replaced', async () => {
  const day = (id, spend, more) => ({ id, date: '2026-12-22', adId: 'ad-1', platform: 'meta', spend, leads: 5, ...more });
  const enter = async (log, answer) => {
    const app = start({ 'sm-campaigns': [campaign({ log })] });
    const set = (id, value) => Object.assign(app.el(`log-${id}`), { value, validity: {} });
    for (const k of ['impressions', 'reach', 'clicks', 'leads', 'sales']) set(k, '');
    set('date', '2026-12-22'); set('ad', 'ad-1'); set('platform', 'meta'); set('spend', '80');
    app.answer(answer);
    await app.camp('openId="c1";editLog="";return saveLog()');
    return { app, spends: () => app.camp('return get("c1").log.map(r=>r.spend).sort()') };
  };
  const yes = await enter([day('r1', 50)], true);
  assert.deepEqual(yes.spends(), [80]);
  assert.match(yes.app.asked()[0], /^Replace the numbers of 22 Dec\?/);
  yes.app.undo();
  assert.deepEqual(yes.spends(), [50]);
  assert.deepEqual((await enter([day('r1', 50)], false)).spends(), [50]);
  const other = await enter([day('r1', 50, { platform: 'google' })], false);
  assert.deepEqual([other.spends(), other.app.asked()], [[50, 80], []]);
  const read = await enter([day('r1', 50, { src: 'account' })], false);
  assert.deepEqual([read.spends(), read.app.asked()], [[80], []]);
  read.app.undo();
  assert.deepEqual(read.spends(), [50], 'the numbers read from the account come back too');
});

test('8: another currency clears the amounts, asks when there are results, and can be undone', async () => {
  const look = 'const c=get("c1");return [c.currency,c.budget,c.target,c.saleValue,c.status]';
  const app = start({ 'sm-campaigns': [campaign({ status: 'approved', target: 5, saleValue: 90 })] });
  app.ctx.__field = { dataset: { campField: 'currency' }, value: 'PKR', tagName: 'SELECT', matches: () => false };
  await app.camp('openId="c1";onChange({target:__field})');
  await new Promise(setImmediate);
  assert.deepEqual(app.camp(look), ['PKR', null, null, null, 'draft']);
  assert.deepEqual(app.asked(), []);
  app.undo();
  assert.deepEqual(app.camp(look), ['USD', 10, 5, 90, 'approved'], 'the approval comes back too');

  for (const [answer, want] of [[false, ['USD', 10]], [true, ['PKR', null]]]) {
    const live = start({ 'sm-campaigns': [campaign({ log: [{ id: 'r1', date: '2026-12-22', spend: 50 }] })] });
    live.answer(answer);
    assert.equal(await live.camp('return setCurrency("c1","PKR")'), answer);
    assert.deepEqual(live.camp(look).slice(0, 2), want);
    assert.equal(live.asked().length, 1);
  }
});

test('9: after a raise the app waits before it says raise again', () => {
  const log = Array.from({ length: 13 }, (_, i) => ({ id: `r${i}`, date: `2026-12-${10 + i}`, spend: 10, clicks: 40, leads: 5, impressions: 1000, adId: 'ad-1', platform: 'meta' }));
  const app = start({ 'sm-campaigns': [campaign({ target: 10, log })] });
  const say = () => app.camp('const c=get("c1");return [judge(c).id,c.budget]');
  assert.deepEqual(say(), ['raise', 10]);
  app.camp('raiseBudget("c1")');
  assert.deepEqual(say(), ['keep', 12]);
  app.camp('raiseBudget("c1")');
  assert.deepEqual(say(), ['keep', 12]);
  app.camp('edit("c1",c=>{c.decisions[0].next="2026-12-23"})');
  assert.equal(say()[0], 'raise');
  app.undo();
  assert.deepEqual(say(), ['raise', 10]);
});

test('10: Run again asks for a new end date instead of saying finish at once', () => {
  const app = start({ 'sm-campaigns': [campaign({ status: 'finished', endDate: '2026-12-10', finishedAt: '2026-12-10' }), campaign({ id: 'c2', status: 'paused', endDate: '2026-12-30' })] });
  app.camp('ACTIONS_HERE.resume({dataset:{id:"c1"}})');
  assert.deepEqual(app.camp('const c=get("c1");return [c.status,c.endDate,openId,openView,judge(c).id]'), ['running', '', 'c1', 'budget', 'stale']);
  app.undo();
  assert.deepEqual(app.camp('const c=get("c1");return [c.status,c.endDate,c.finishedAt]'), ['finished', '2026-12-10', '2026-12-10']);
  app.camp('ACTIONS_HERE.resume({dataset:{id:"c2"}})');
  assert.deepEqual(app.camp('const c=get("c2");return [c.status,c.endDate]'), ['running', '2026-12-30']);
});

test('11: a chat ad outside Meta needs a WhatsApp number before it is ready', () => {
  const at = (more) => {
    const app = start({ 'sm-campaigns': [campaign({ status: 'draft', goal: 'messages', chatApp: 'Instagram', ...more })] });
    return app.camp('const c=get("c1"),x=checks(c).find(x=>x.id==="landing");return [x.done,x.focus,/id="cm-phone"/.test(landingHTML(c))]');
  };
  assert.deepEqual(at({ platforms: ['tiktok'] }), [false, 'cm-phone', true]);
  assert.deepEqual(at({ platforms: ['tiktok'], phone: '+92 300 1234567' }), [true, 'cm-chat', true]);
  assert.deepEqual(at({ platforms: ['meta'] }), [true, 'cm-chat', false]);
});

test('small: a copy or a next test has no ad that still has to be added', () => {
  const ads = [{ id: 'ad-1', name: 'Ad 1', copy: 'a', headline: 'b' }, { id: 'ad-2', name: 'Ad 2', copy: 'a', headline: 'b', added: '2026-12-10' }];
  for (const how of ['duplicateCampaign("c1")', 'nextTest("c1","ad")']) {
    const app = start({ 'sm-campaigns': [campaign({ ads, oldTags: ['old-tea'] })] });
    app.camp(how);
    const copy = app.camp('return campaigns.find(c=>c.id!=="c1")');
    assert.deepEqual([copy.ads.length, copy.ads.some((a) => a.added), copy.oldTags], [2, false, []], how);
    assert.equal(app.camp('return get("c1").ads[1].added'), '2026-12-10');
  }
});
