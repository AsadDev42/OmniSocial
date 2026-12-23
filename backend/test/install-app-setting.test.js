'use strict';
// "Install the app" in Settings, Help and version (settings-tabs.js): the button appears only when the browser offers it,
// and every other browser gets the way that works there.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8').replace(/\r\n/g, '\n');
const src = read('settings-tabs.js');
const from = src.indexOf('  /* ---------- install the app ---------- */'), to = src.indexOf('  // A web address is checked and saved', from);
const UA = {
  chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
};

function page({ ua = UA.chrome, touch = 0, mode = '', secure = true, protocol = 'https:', standalone } = {}) {
  assert.ok(from > 0 && to > from);
  const on = {}, make = () => ({ hidden: false, textContent: '', focused: 0, addEventListener(k, f) { this[k] = f; }, focus() { this.focused++; } });
  const el = { '#st-inst-say': make(), '#st-inst': make(), '#st-inst-row': make(), '#st-inst-row [data-go]': make() };
  const paint = new Function('$', 'navigator', 'matchMedia', 'window', 'location', 'addEventListener', `"use strict";${src.slice(from, to)}\nreturn paintInstall;`)(
    q => el[q], { userAgent: ua, maxTouchPoints: touch, standalone }, q => ({ matches: q === `(display-mode:${mode})` }), { isSecureContext: secure }, { protocol }, (k, f) => { on[k] = f; });
  paint();
  return { say: () => el['#st-inst-say'].textContent, button: () => !el['#st-inst'].hidden, backup: () => !el['#st-inst-row [data-go]'].hidden, row: () => !el['#st-inst-row'].hidden, press: () => el['#st-inst'].click(), el,
    offer(outcome = 'dismissed', fails) { const e = { stopped: 0, asked: 0, preventDefault() { this.stopped++; }, async prompt() { this.asked++; if (fails) throw new Error('no'); }, userChoice: Promise.resolve({ outcome }) }; on.beforeinstallprompt(e); return e; },
    done: () => on.appinstalled() };
}

test('the button comes with the offer of the browser and asks once', async () => {
  const p = page();
  assert.equal(p.button(), false); assert.equal(p.row(), false); assert.match(p.say(), /in the menu of Chrome or Edge/);
  const e = p.offer();
  assert.equal(e.stopped, 1); assert.equal(p.button(), true); assert.match(p.say(), /same work as this browser/);
  await p.press();
  assert.equal(e.asked, 1); assert.equal(p.button(), false); assert.match(p.say(), /in the menu of Chrome or Edge/); assert.equal(p.el['#st-inst-say'].focused, 1);
  await p.press(); assert.equal(e.asked, 1, 'an offer that was used is not used again');
  p.offer(); assert.equal(p.button(), true, 'a new offer brings the button back');
});

test('it says installed only after the browser said so', async () => {
  const p = page(); p.offer('accepted'); await p.press();
  assert.doesNotMatch(p.say(), /is installed\./);
  p.done(); assert.match(p.say(), /^OmniSocial is installed\./); assert.equal(p.button(), false);
  const broken = page(); broken.offer('accepted', true); await broken.press(); assert.match(broken.say(), /in the menu of Chrome or Edge/);
});

test('iPhone, iPad and Safari on a Mac get their own steps and the warning about the empty start', () => {
  for (const p of [page({ ua: UA.iphone, touch: 5 }), page({ ua: UA.macSafari, touch: 5 })]) { assert.match(p.say(), /Add to Home Screen\. It starts empty, so save a backup here first/); assert.equal(p.backup(), true); assert.equal(p.button(), false); }
  const mac = page({ ua: UA.macSafari }); assert.match(mac.say(), /Add to Dock\. It starts empty, so save a backup here first/); assert.equal(mac.backup(), true);
  const chrome = page({ ua: UA.macChrome }); assert.match(chrome.say(), /in the menu of Chrome or Edge/); assert.equal(chrome.backup(), false);
});

test('the installed app and an address that cannot be installed say so', () => {
  assert.equal(page({ mode: 'standalone' }).say(), 'You are using the installed app.');
  assert.equal(page({ ua: UA.iphone, touch: 5, standalone: true }).say(), 'You are using the installed app.');
  assert.match(page({ secure: false, protocol: 'http:' }).say(), /https web address/);
  assert.match(page({ protocol: 'file:' }).say(), /https web address/);
});

test('both manifests describe the same app, with the icons a browser asks for', () => {
  const [a, b] = ['manifest.webmanifest', 'manifest-light.webmanifest'].map(f => JSON.parse(read(f)));
  assert.equal(a.id, b.id); assert.equal(a.start_url, b.start_url); assert.equal(a.display, 'standalone');
  for (const m of [a, b]) for (const size of ['192x192', '512x512']) assert.ok(m.icons.some(i => i.sizes === size && fs.existsSync(path.join(__dirname, '../..', i.src))), size);
});
