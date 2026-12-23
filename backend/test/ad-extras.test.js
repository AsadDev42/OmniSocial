'use strict';

/* Ads: customer lists, leads from a form, own templates, a post as an ad, and what a new workspace copies.
   The buttons are checked in the browser. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp } = require('./app-sandbox');

const ROOT = path.join(__dirname, '..', '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const NOW = Date.parse('2026-12-23T09:00:00Z');
const YES = { at: '2026-12-01T10:00:00.000Z', how: 'form' };

function start(storage = {}) {
  const app = loadApp({ storage, now: NOW });
  for (const file of ['contacts-crm.js', 'ad-extras.js']) vm.runInContext(read(file), app.ctx, { filename: file });
  return { ...app, value: (code) => JSON.parse(app.run(`JSON.stringify(${code}) ?? "null"`)) };
}
const person = (id, more) => ({ id, name: id, stage: 'lead', phone: '', email: `${id}@example.com`, channel: 'Instagram', tags: [], ...more });

test('the new files are listed everywhere the app needs them', () => {
  const page = read('index.html');
  for (const file of ['ad-extras.js', 'ad-extras.css']) {
    assert.ok(page.includes(`"${file}?v=`), file);
    assert.ok(read('sw.js').includes(`"./${file}"`), file);
    assert.ok(read('update-check.js').includes(`"${file}"`), file);
  }
  assert.ok(Buffer.byteLength(page) < 70000);
  assert.ok(page.indexOf('ad-extras.js') < page.indexOf('campaigns-ai.js'));
  assert.doesNotMatch(read('ad-extras.js'), /\sstyle="|\son(click|change|input)=|\beval\(|new Function/);
});

test('nobody is in a customer list without a yes to ads, and an opt-out always wins', () => {
  const app = start();
  app.ctx.people = [person('ok', { adsConsent: YES }), person('none'), person('wa', { waConsent: YES }), person('back', { adsConsent: { at: YES.at, no: true } }),
    person('out', { adsConsent: YES, optedOut: true }), person('stage', { adsConsent: YES, stage: 'opted_out' }), person('empty', { adsConsent: YES, email: '' })];
  const got = app.value('OmniAdExtras.customerList({}, people)');
  assert.deepEqual(got.in.map((x) => x.email), ['ok@example.com']);
  assert.deepEqual([got.noYes, got.stopped, got.noWay], [3, 2, 1]);
  for (const p of ['meta', 'google', 'tiktok', 'linkedin']) assert.equal(app.run(`OmniAdExtras.listFile("${p}", {}, people)`).trim().split('\r\n').length, 2, p);
  assert.equal(app.run('OmniAdExtras.readable({}, people)').trim().split('\r\n').length, 2);
});

test('stage and tag choose who is in, and one person is there once', () => {
  const app = start();
  app.ctx.people = [person('a', { adsConsent: YES, stage: 'customer', tags: ['VIP'] }), person('b', { adsConsent: YES, tags: ['vip'] }), person('c', { adsConsent: YES, stage: 'customer' }), person('A', { adsConsent: YES, email: 'A@example.com', tags: ['vip'] })];
  const who = (f) => app.value(`OmniAdExtras.customerList(${JSON.stringify(f)}, people).in.map(x => x.email)`);
  assert.deepEqual(who({ tag: 'vip' }), ['a@example.com', 'b@example.com']);
  assert.deepEqual(who({ stage: 'customer' }), ['a@example.com', 'c@example.com']);
});

test('phone numbers stay whole and get their country code', () => {
  const app = start(), full = (n, code = '') => app.run(`OmniAdExtras.fullNumber(${JSON.stringify(n)}, ${JSON.stringify(code)})`);
  assert.equal(full('+92 300 1234567'), '923001234567');
  assert.equal(full('0092 300 1234567'), '923001234567');
  assert.equal(full('0300 1234567'), '', 'nobody knows the country');
  assert.equal(full('0300-1234567', '+92'), '923001234567');
  assert.equal(full('923001234567', '92'), '923001234567');
  assert.equal(full('3001234567', '92'), '923001234567');
  assert.equal(full('123'), '');
  app.ctx.people = [person('Sara Khan', { email: '', phone: '+92 300 1234567', adsConsent: YES })];
  assert.equal(app.run('OmniAdExtras.listFile("google", {}, people)'), 'Email,Phone\r\n,+923001234567\r\n');
  // A spreadsheet turns 923001234567 into 9.23E+11, and a leading + into a formula. With spaces it is text.
  assert.equal(app.run('OmniAdExtras.listFile("meta", {}, people)'), 'email,phone,fn,ln\r\n,92 300 1234567,Sara,Khan\r\n');
  assert.match(app.run('OmniAdExtras.readable({}, people)'), /Sara Khan,,92 300 1234567,2026-12-01,on a form/);
});

test('a name can never become a formula in a spreadsheet', () => {
  const app = start();
  app.ctx.people = [person('x', { name: '=HYPERLINK("http://bad") =1+cmd', adsConsent: YES }), person('y', { name: 'Khan, Ali', adsConsent: YES })];
  const file = app.run('OmniAdExtras.listFile("meta", {}, people)');
  assert.doesNotMatch(file, /(^|,|")[=+@-]/m);
  assert.match(file, /,Khan,Ali\r/);
});

const META = ['id\tcreated_time\tad_name\tcampaign_id\tcampaign_name\tform_name\tis_organic\tplatform\twhen_is_your_wedding?\tfull_name\temail\tphone_number\tlead_status',
  'l:111\t2026-12-20T10:15:00+05:00\tAd 1\tc:9\tWedding offer\tForm\tfalse\tig\tnext_march\tSara Khan\tsara@example.com\tp:+923001234567\tcreated',
  'l:112\t2026-12-21T10:15:00+05:00\tAd 1\tc:9\tWedding offer\tForm\tfalse\tfb\tnext_june\tAli Raza\tali@example.com\tp:+923007654321\tcreated',
  'l:113\t2026-12-21T10:15:00+05:00\tAd 1\tc:9\tWedding offer\tForm\tfalse\tfb\t<test lead: dummy data>\t<test lead: dummy data for full_name>\ttest@fb.com\tp:<test lead>\tcreated'].join('\n');
const CAMP = '{ name: "Wedding offer", utmCampaign: "wedding-offer", platforms: ["meta"] }';

test('leads of a Meta form come into Contacts, and a second import makes no doubles', () => {
  const app = start({ 'sm-contacts': [person('old', { name: 'Ali', email: 'ali@example.com', stage: 'opted_out', optedOut: true, utmCampaign: 'spring' })] });
  app.ctx.text = META;
  const bring = (o = '{}') => app.value(`OmniContacts.addPeople(OmniAdExtras.leadPeople(OmniAdExtras.readLeads(text), ${CAMP}, ${o}))`);
  const one = bring();
  assert.deepEqual([one.added, one.merged], [1, 1]);
  let list = app.value('OmniContacts.load()');
  const sara = list.find((x) => x.email === 'sara@example.com'), ali = list.find((x) => x.id === 'old');
  assert.deepEqual([sara.name, sara.phone, sara.utmCampaign, sara.stage, sara.channel], ['Sara Khan', '+923001234567', 'wedding-offer', 'lead', 'Instagram']);
  assert.match(sara.timeline[0].text, /when is your wedding: next march/);
  assert.equal(sara.timeline[0].at, '2026-12-20T05:15:00.000Z');
  assert.equal(sara.adsConsent, undefined, 'a lead is not a yes to ads');
  assert.ok(ali.optedOut && ali.tags.includes('wedding-offer') && ali.utmCampaign === 'spring');
  const two = bring('{ agree: true }');
  assert.deepEqual([two.added, two.merged], [0, 2]);
  list = app.value('OmniContacts.load()');
  assert.equal(list.length, 2);
  assert.equal(list.find((x) => x.email === 'sara@example.com').timeline.length, 1);
  assert.equal(list.find((x) => x.email === 'sara@example.com').adsConsent.how, 'form');
  assert.equal(list.find((x) => x.id === 'old').adsConsent, undefined);
});

test('a TikTok file works too, and a file without people is refused with words', () => {
  const app = start();
  app.ctx.text = 'Lead ID,Created time,Campaign name,Ad name,Name,Phone number,Email\n7,2026-12-20 10:00:00,Reels,Ad 1,Omar,+971501234567,omar@example.com\n';
  const [p] = app.value('OmniAdExtras.leadPeople(OmniAdExtras.readLeads(text), { name: "Reels", utmCampaign: "reels", platforms: ["tiktok"] })');
  assert.deepEqual([p.name, p.phone, p.email, p.channel, p.utmSource], ['Omar', '+971501234567', 'omar@example.com', 'TikTok', 'tiktok']);
  app.ctx.text = 'Campaign name,Amount spent\nReels,20\n';
  assert.match(app.run('try { OmniAdExtras.readLeads(text); "" } catch (e) { e.message }'), /no name, email or phone/);
});

test('the yes is kept with its day, a no wins when two contacts become one', () => {
  const app = start({ 'sm-contacts': [person('a', { adsConsent: YES }), person('b', { adsConsent: { at: YES.at, no: true } }), person('c'), person('d', { stage: 'opted_out', optedOut: true })] });
  app.run('OmniContacts.setAdsConsent([["c", true], ["d", true]], "paper")');
  const by = (id) => app.value('OmniContacts.load()').find((x) => x.id === id);
  assert.equal(by('c').adsConsent.how, 'paper'); assert.equal(by('c').adsConsent.at.slice(0, 10), '2026-12-23');
  assert.equal(by('d').adsConsent, undefined);
  app.run('OmniContacts.mergeContacts("a", "b")');
  assert.equal(by('a').adsConsent.no, true);
});

test('the form says what is missing before it can be used', () => {
  const app = start(), open = (form, platforms = ['meta']) => app.value(`OmniAdExtras.formOpen({ goal: "leads", platforms: ${JSON.stringify(platforms)}, leadForm: ${JSON.stringify({ on: true, ...form })} })`);
  assert.match(open({}).todo, /privacy page/);
  assert.match(open({ ask: ['name'], privacy: 'https://example.com/p' }).todo, /phone number or an email/);
  assert.match(open({ privacy: 'http://example.com/p' }).todo, /privacy page/);
  assert.equal(open({ privacy: 'https://example.com/p' }), null);
  assert.match(open({ privacy: 'https://example.com/p' }, ['meta', 'google']).todo, /Google cannot use this form/);
});

test('a posted post becomes a draft ad, and only a Facebook address gives the number Meta needs', () => {
  const app = start(), id = (u) => app.run(`OmniAdExtras.storyId(${JSON.stringify(u)})`);
  assert.equal(id('https://www.facebook.com/123456789/posts/987654321'), '123456789_987654321');
  assert.equal(id('https://www.facebook.com/permalink.php?story_fbid=987654321&id=123456789'), '123456789_987654321');
  assert.equal(id('https://www.facebook.com/mypage/posts/987654321'), '');
  assert.equal(id('https://www.instagram.com/p/ABC123/'), '');
  assert.equal(id('https://facebook.com.evil.example/123456789/posts/987654321'), '');
  const c = app.value('OmniAdExtras.postCampaign({ id: 4, platform: "Instagram", text: "New reel. https://example.com/offer #reel", status: "posted", live_url: "https://www.instagram.com/p/ABC123/" })');
  assert.deepEqual([c.goal, c.platforms, c.destinationUrl, c.ads[0].postUrl, c.ads[0].postUse], ['traffic', ['meta'], 'https://example.com/offer', 'https://www.instagram.com/p/ABC123/', true]);
  assert.equal(app.value('OmniAdExtras.postCampaign({ id: 5, platform: "X", text: "Hi", live_url: "" })').ads[0].postUse, false);
});

const FULL = { id: 'c1', name: 'Offer', status: 'running', goal: 'leads', platforms: ['meta'], currency: 'PKR', budget: 500, target: 5, saleValue: 9, startDate: '2026-12-01', endDate: '2026-12-09', approvedAt: 'x', log: [{ id: 'l' }], spend: 4, accounts: { meta: '7' }, made: { meta: {} }, links: { meta: 'x' },
  funnelId: 's1', phone: '+92300', flowId: 'f', audience: 'Couples', leadForm: { on: true, privacy: 'https://client.example/p' }, audiences: [{ kind: 'list', days: 30, size: 40, at: 'x', filter: { tag: 'client' } }], ads: [{ id: 'ad-1', name: 'Ad 1', copy: 'Hello', src: '', postUrl: 'https://x.example', postUse: true }] };

test('a template has no dates, money, results or account, and a new workspace gets nothing of the client', () => {
  const app = start(), t = app.value(`OmniAdExtras.templateOf(${JSON.stringify(FULL)})`);
  for (const k of ['id', 'status', 'budget', 'target', 'saleValue', 'startDate', 'endDate', 'approvedAt', 'log', 'spend', 'accounts', 'made', 'links']) assert.ok(!(k in t), k);
  assert.deepEqual([t.audience, t.ads[0].copy, t.ads[0].postUrl, t.audiences[0].size], ['Couples', 'Hello', undefined, undefined]);
  const copy = (sites) => app.value(`OmniAdExtras.templatesForCopy([{ id: "t", name: "Offer", at: "x", campaign: ${JSON.stringify(t)} }], ${sites})`)[0].campaign;
  assert.ok(!('phone' in copy(true)) && !('flowId' in copy(true)) && !('funnelId' in copy(false)));
  assert.deepEqual([copy(true).funnelId, copy(true).leadForm.privacy, copy(true).audiences[0].filter.tag], ['s1', '', '']);
});

test('copied sites are offline and empty, copied plans are off, starts carry no link', () => {
  const app = start();
  app.ctx.sites = [{ id: 's1', name: 'Site', domain: 'https://client.example', publish: { id: 1 }, versions: [{}], pages: [{ id: 'p', leads: 9, blocks: [{ id: 'b', type: 'form', formAction: 'https://client.example/f', tested: { to: 'x' } }], ab: { leads: { A: 3, B: 4 }, variantB: [{ id: 'v', formAction: 'https://client.example/f' }] } }] }, { id: 's2', archived: true, pages: [] }];
  const sites = app.value('OmniAdExtras.sitesForCopy(sites)');
  assert.equal(sites.length, 1);
  assert.doesNotMatch(JSON.stringify(sites), /client\.example|tested|publish/);
  assert.deepEqual([sites[0].pages[0].leads, sites[0].pages[0].ab.leads], [0, { A: 0, B: 0 }]);
  const plans = app.value('OmniAdExtras.plansForCopy([{ id: "s1", on: true, since: 5, steps: [{ id: "a", text: "Hi" }], visits: { x: 3 }, post: 8 }, { id: "gone", steps: [] }], OmniAdExtras.sitesForCopy(sites))');
  assert.deepEqual(plans, [{ id: 's1', on: false, since: 0, steps: [{ id: 'a', text: 'Hi' }], visits: {}, visitsAt: 0, post: null }]);
  const starts = app.value('OmniAdExtras.startsForCopy([], [{ dm: { words: "GUIDE", message: "Here: https://client.example/g" } }, { dm: { words: "guide", message: "Again" } }, { dm: { match: "any", words: "", message: "x" } }])');
  assert.deepEqual(starts, [{ label: 'GUIDE', words: 'GUIDE', message: 'Here:' }]);
});

test('templates are in the backup, in the records of other devices and in the privacy list', () => {
  const app = start();
  assert.ok(app.value('BACKUP_STORAGE_KEYS').includes('sm-ad-templates'));
  assert.match(read('sync-records.js'), /kind: "ad-template", key: "sm-ad-templates"/);
  assert.match(read('backend/src/sync-records.js'), /'ad-template': TEAM/);
  assert.ok(read('settings-tabs.js').includes('"sm-ad-templates"'));
});
