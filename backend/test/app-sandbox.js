'use strict';

/* Runs the real app.js without a browser, so a test can call its functions and check what they do.
   Every element is a stand-in that accepts any call and remembers what was set on it.
   Use it for data rules (imports, dates, limits, messages). Layout and clicks belong to the Playwright scripts. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');

function standIn(preset = {}) {
  const own = { ...preset };
  const proxy = new Proxy(function () {}, {
    apply: () => proxy,
    construct: () => proxy,
    get(_t, key) {
      if (Object.hasOwn(own, key)) return own[key];
      if (key === Symbol.toPrimitive || key === 'toString') return () => '';
      if (key === Symbol.iterator) return function* () {};
      if (key === 'then') return undefined;
      if (key === 'length') return 0;
      if (['value', 'textContent', 'innerHTML', 'className', 'id'].includes(key)) return '';
      if (['hidden', 'open', 'checked', 'disabled'].includes(key)) return false;
      if (key === 'contains' || key === 'matches') return () => false;
      if (key === 'map' || key === 'filter') return () => [];
      if (key === 'forEach') return () => {};
      return proxy;
    },
    set(_t, key, value) { own[key] = value; return true; },
    has: () => true,
    deleteProperty: () => true,
  });
  return proxy;
}

function memoryStorage(start = {}) {
  const map = new Map(Object.entries(start).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  return {
    getItem: (k) => (map.has(String(k)) ? map.get(String(k)) : null),
    setItem: (k, v) => void map.set(String(k), String(v)),
    removeItem: (k) => void map.delete(String(k)),
    key: (i) => [...map.keys()][i] ?? null,
    clear: () => map.clear(),
    get length() { return map.size; },
  };
}

/* options: storage = saved data before the start, search = the address query, now = a fixed time,
   fetch = replacement for the network (offline without it). */
function loadApp({ storage = {}, search = '', now, fetch } = {}) {
  const elements = new Map();
  const el = (id) => {
    if (!elements.has(id)) elements.set(id, standIn({ id }));
    return elements.get(id);
  };
  const document = standIn({ getElementById: el, createElement: () => standIn(), createTextNode: () => standIn() });
  const Quiet = class { observe() {} disconnect() {} unobserve() {} postMessage() {} addEventListener() {} close() {} };
  const media = () => ({ matches: false, addEventListener() {}, addListener() {} });
  const FixedDate = now === undefined ? Date : class extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  };
  const listeners = [];
  const ctx = {
    console, document, Date: FixedDate, Intl, URL, URLSearchParams, TextDecoder, TextEncoder, Blob, AbortController,
    Event, CustomEvent, structuredClone, atob, btoa, performance, queueMicrotask, crypto: globalThis.crypto,
    localStorage: memoryStorage(storage), sessionStorage: memoryStorage(),
    navigator: { userAgent: 'test', language: 'en', onLine: true, clipboard: { writeText: async () => {} } },
    location: { href: `http://localhost/index.html${search}`, search, hash: '', origin: 'http://localhost', pathname: '/index.html', protocol: 'http:', hostname: 'localhost', reload() {}, replace() {} },
    history: { state: null, replaceState() {}, pushState() {} },
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    matchMedia: media, getComputedStyle: () => standIn(), scrollTo() {}, innerWidth: 1440, innerHeight: 900,
    addEventListener: (type, fn) => void listeners.push([type, fn]), removeEventListener() {}, dispatchEvent: () => true,
    fetch: fetch || (async () => { throw new Error('offline'); }),
    MutationObserver: Quiet, ResizeObserver: Quiet, IntersectionObserver: Quiet, BroadcastChannel: Quiet,
    FileReader: class {}, Image: class {}, HTMLElement: class {}, Element: class {}, Node: class {},
    CSSStyleSheet: class { replaceSync() {} }, CSS: { escape: String, supports: () => false },
  };
  ctx.window = ctx.self = ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of ['post-parts.js', 'app.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  const toasts = [];
  ctx.__toast = (message) => void toasts.push(String(message));
  const answers = [];
  ctx.__answer = () => (answers.length ? answers.shift() : null);
  vm.runInContext('toast=(m)=>__toast(m);askDialog=async()=>__answer();', ctx);
  /* Values come back as plain copies: objects made inside the sandbox fail deepStrictEqual otherwise. */
  const run = (code) => {
    const value = vm.runInContext(code, ctx);
    return value && typeof value === 'object' && typeof value.then !== 'function' ? JSON.parse(JSON.stringify(value)) : value;
  };
  const call = (name, ...args) => run(`${name}(...${JSON.stringify(args)})`);
  /* What the person answers in the next questions of the app, in order. Without an answer it is Cancel. */
  const answer = (...list) => void answers.splice(0, answers.length, ...list);
  /* An event on the window, such as the "storage" event that another tab causes. */
  const fire = (type, event = {}) => listeners.filter(([t]) => t === type).forEach(([, fn]) => fn({ type, ...event }));
  return { ctx, el, run, call, toasts, answer, fire, storage: ctx.localStorage };
}

module.exports = { loadApp, standIn, ROOT };
