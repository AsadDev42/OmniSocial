'use strict';

/* Settings that must have an effect: the workspace and brand colour, the platform logos, the profile rows. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp } = require('./app-sandbox');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* The colour part of workspaces.js, with a small page and storage around it. */
function colours({ color = 'violet', theme = 'light', brand, accent } = {}) {
  const src = read('workspaces.js');
  const from = src.indexOf('const HUES');
  const to = src.indexOf('let cur = MAIN, view');
  assert.ok(from > 0 && to > from, 'the colour part is in workspaces.js');
  const vars = new Map(), marks = new Set();
  const root = {
    dataset: { theme },
    style: { setProperty: (k, v) => vars.set(k, v), removeProperty: (k) => vars.delete(k) },
    toggleAttribute: (k, on) => (on ? marks.add(k) : marks.delete(k)),
  };
  const data = { 'sm-brand': brand && JSON.stringify({ colors: [brand] }), 'sm-prefs': JSON.stringify({ accent }) };
  const item = { id: 'main', color };
  const box = vm.createContext({
    document: { documentElement: root }, cur: 'main', active: () => item, L: {},
    keyOf: (_id, k) => k, rget: (_s, k) => data[k] ?? null, json: (v, d) => { try { return JSON.parse(v) ?? d; } catch { return d; } },
  });
  vm.runInContext(src.slice(from, to) + '\nthis.api = { palette, paintColor, HUES };', box);
  return { ...box.api, vars, marks, root, item };
}
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('text stays readable on every workspace colour and on extreme brand colours', () => {
  const { palette, HUES } = colours();
  const all = [...Object.values(HUES), '#f2b134', '#ffffff', '#000000', '#00ff88', '#ffff00'];
  assert.ok(all.length >= 15);
  for (const base of all) for (const theme of ['light', 'dark']) {
    const p = palette(base, theme), say = base + ' ' + theme;
    assert.ok(contrast(p['--button-primary-bg'], '#ffffff') >= 4.5, say + ' button');
    assert.ok(contrast(p['--button-primary-bg-hover'], '#ffffff') >= 4.5, say + ' button hover');
    assert.ok(contrast(p['--color-accent'], theme === 'dark' ? '#1b1b1f' : '#ffffff') >= 4.5, say + ' link');
    assert.ok(contrast(p['--color-text'], p['--color-bg']) >= 7, say + ' text');
    assert.ok(contrast(p['--bu-violet-tx'], p['--bu-violet-bg']) >= 4.5, say + ' chip');
  }
});

test('violet changes nothing, another colour is set at once, and going back removes all of it', () => {
  const x = colours();
  x.paintColor();
  assert.equal(x.vars.size, 0);
  x.item.color = 'teal'; x.paintColor();
  assert.equal(x.vars.get('--button-primary-bg'), '#0f766e');
  assert.ok(x.vars.has('--ac-900') && x.marks.has('data-own-color'));
  const light = x.vars.get('--color-accent');
  x.root.dataset.theme = 'dark'; x.paintColor();
  assert.notEqual(x.vars.get('--color-accent'), light);
  x.item.color = 'violet'; x.paintColor();
  assert.equal(x.vars.size, 0);
  assert.equal(x.marks.size, 0);
});

test('the brand colour is used only when it is chosen, and only when it is a real colour', () => {
  const on = colours({ color: 'teal', brand: '#1d4ed8', accent: 'brand' }); on.paintColor();
  assert.equal(on.vars.get('--button-primary-bg'), '#1d4ed8');
  assert.ok(on.marks.has('data-brand-color'));
  for (const set of [{ brand: '#1d4ed8', accent: 'off' }, { brand: 'red;}', accent: 'brand' }, { accent: 'brand' }]) {
    const off = colours({ color: 'teal', ...set }); off.paintColor();
    assert.equal(off.vars.get('--button-primary-bg'), '#0f766e');
  }
});

test('the side bar, page and buttons read the colour, with the old violet as the default', () => {
  assert.match(read('sidebar.css'), /--rail:var\(--ac-900,#3b1478\)/);
  assert.match(read('app.css'), /body\{background:var\(--ac-page,#f4f1fb\)\}/);
  assert.match(read('premium.css'), /var\(--ac-/);
});

test('every platform logo is the original one, the same as on the website', () => {
  const app = read('app.js'), sheet = read('website/platform-icons.svg');
  const icons = vm.runInNewContext(app.slice(app.indexOf('const PLAT_ICONS={'), app.indexOf('const platIconKey=')) + '\nPLAT_ICONS');
  const names = Object.keys(icons);
  assert.ok(names.length >= 17);
  for (const name of names) assert.ok(sheet.includes(icons[name]), name + ' is the original');
  assert.match(icons.Threads, /M18\.263 11\.097c-\.03-3\.486/);
});

test('settings pages drawn by later scripts come back after a reload, and the profile has its rows', () => {
  const src = read('settings-tabs.js');
  assert.match(src, /addEventListener\("DOMContentLoaded", \(\) => \{ if \(active\(\)\) \{ paint\(current\); part\(current\); \} \}\)/);
  for (const id of ['st-my-tz', 'st-mail', 'st-mail-check', 'st-ws-color-back']) assert.ok(src.includes(`id="${id}"`), id);
  assert.match(src, /data-act="changePassword"/);
});

test('the default account from Settings, Posting is the one a new post starts with', () => {
  const app = loadApp();
  app.run(`PLATFORMS.length=0;PLATFORMS.push({name:"Instagram — A",user:"@asad"},{name:"Instagram — B",user:"@shop"});`);
  assert.equal(app.run('usualAccount("Instagram")'), '@asad');
  app.run('setAppPrefs({post:{accounts:{Instagram:"@shop"}}})');
  assert.equal(app.run('usualAccount("Instagram")'), '@shop');
  app.run('setAppPrefs({post:{accounts:{Instagram:"@gone"}}})');
  assert.equal(app.run('usualAccount("Instagram")'), '@asad', 'an account that is gone is not used');
});
