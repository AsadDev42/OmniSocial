// Funnel pages on this server: publish a project, serve it to visitors and receive its forms.
// Pages can hold the owner's own code, so every page runs in a sandbox without this server's origin.
const { randomBytes, randomUUID, createHash } = require('node:crypto');
const express = require('express');

const MAX_SITES = 20, MAX_FILES = 90, MAX_FILE = 8 * 1048576, MAX_TOTAL = 10 * 1048576;
const MAX_FORMS = 60, MAX_FIELDS = 12, LEADS_A_DAY = 2000, SOURCES_A_DAY = 50, KEEP_DAYS = 30;
const TYPES = { html: 'text/html; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  pdf: 'application/pdf', zip: 'application/zip', epub: 'application/epub+zip', csv: 'text/csv; charset=utf-8', txt: 'text/plain; charset=utf-8', mp3: 'audio/mpeg',
  doc: 'application/msword', xls: 'application/vnd.ms-excel', ppt: 'application/vnd.ms-powerpoint',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const FILE = /^(?:(?:images|files)\/)?[a-z0-9][a-z0-9-]{0,80}\.([a-z0-9]{2,5})$/;
const FIELDS = new Set(['name', 'email', 'phone', 'contact', 'message', 'text', 'choice', 'date', 'number', 'consent']);
const PAGE_CSP = 'sandbox allow-forms allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads; '
  + "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' https: data:; media-src 'self' https:; font-src 'self' data:; "
  + "connect-src 'self' https:; "
  + "form-action 'self' https:; base-uri 'none'";
const ROBOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|telegram|curl|wget|python|monitor|lighthouse/i;

const isId = value => typeof value === 'string' && ID.test(value);
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Control characters never reach a contact. Line breaks stay in long answers.
const plain = (value, max, long) => {
  const text = typeof value === 'string' ? value : '';
  return (long ? text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '') : text.replace(/[\u0000-\u001f\u007f\s]+/g, ' ')).trim().slice(0, max);
};
const httpUrl = value => {
  try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : '';
  } catch { return ''; }
};
const today = () => new Date().toISOString().slice(0, 10);

// A quiz has 2 to 5 results, each shown from a number of points.
const isPoint = n => Number.isSafeInteger(n) && n >= 0 && n <= 1200;
function readQuiz(raw) {
  if (!Array.isArray(raw)) return null;
  const list = raw.slice(0, 5).filter(r => r && isPoint(r.from) && plain(r.title, 120)).map(r => ({ title: plain(r.title, 120), text: plain(r.text, 1000, true), from: r.from }));
  return list.length > 1 ? list.sort((a, b) => a.from - b.from) : null;
}

function readForms(raw, paths) {
  if (!Array.isArray(raw) || raw.length > MAX_FORMS) return null;
  const seen = new Set(), forms = [];
  for (const f of raw) {
    if (!f || !isId(f.id) || seen.has(f.id) || !Array.isArray(f.fields) || !f.fields.length || f.fields.length > MAX_FIELDS) return null;
    seen.add(f.id);
    const names = new Set(), fields = [];
    for (const x of f.fields) {
      if (!x || !FIELDS.has(x.type) || typeof x.name !== 'string' || !/^[a-z][a-z0-9_]{0,59}$/.test(x.name) || names.has(x.name)) return null;
      names.add(x.name);
      const field = { name: x.name, type: x.type, label: plain(x.label, 300) || x.name, required: x.required === true };
      if (x.type === 'choice') {
        if (!Array.isArray(x.options) || !x.options.length || x.options.length > 20) return null;
        field.options = x.options.map(o => plain(o, 200)).filter(Boolean);
        if (Array.isArray(x.points) && x.points.length === field.options.length && x.points.every(isPoint)) field.points = x.points;
      }
      fields.push(field);
    }
    const next = typeof f.next === 'string' ? f.next : '', quiz = readQuiz(f.quiz);
    forms.push({ id: f.id, page: isId(f.page) ? f.page : '', title: plain(f.title, 160), fields,
      done: plain(f.done, 300), next: paths.has(next) ? next : httpUrl(next), ...(quiz ? { quiz } : {}) });
  }
  return forms;
}

function readFiles(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_FILES) return 'Send between 1 and ' + MAX_FILES + ' files.';
  const files = [], seen = new Set();
  let total = 0;
  for (const f of raw) {
    const ext = typeof f?.path === 'string' && (FILE.exec(f.path) || [])[1], variant = f?.variant === 'B' ? 'B' : 'A';
    if (!ext || !Object.hasOwn(TYPES, ext) || typeof f.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(f.data)) return 'A file has a name or a type this server does not take.';
    if (variant === 'B' && ext !== 'html') return 'Only a page can have a second version.';
    if (seen.has(variant + f.path)) return 'Two files have the same name.';
    seen.add(variant + f.path);
    const body = Buffer.from(f.data, 'base64');
    total += body.length;
    if (body.length > MAX_FILE || total > MAX_TOTAL) return 'The pages and pictures can be ' + MAX_TOTAL / 1048576 + ' MB together. Use smaller files, or link to large ones.';
    files.push({ path: f.path, variant, type: ext, page: isId(f.page) ? f.page : '', body });
  }
  return files.some(f => f.path === 'index.html' && f.variant === 'A') ? files : 'The first page is missing.';
}

module.exports = function installFunnelPages(app, db, auth, rateLimit) {
  const mine = db.prepare('SELECT * FROM funnel_sites WHERE user_id=? AND project_id=?');
  const bySlug = db.prepare('SELECT * FROM funnel_sites WHERE slug=?');
  const view = row => row && { slug: row.slug, path: '/p/' + row.slug + '/', version: row.version, online: row.online === 1, updated_at: row.updated_at };
  const conflict = res => res.status(409).json({ error: 'This page was changed from another browser. Load it again before you publish.' });
  const project = (req, res) => {
    if (isId(req.params.project)) return true;
    res.status(400).json({ error: 'The project ID is not valid.' });
    return false;
  };

  // Results of the last 30 days, with the address needed for the next update.
  app.get('/api/funnel-sites/:project', auth, (req, res) => {
    if (!project(req, res)) return;
    const row = mine.get(req.userId, req.params.project);
    if (!row) return res.json({ ok: true, site: null });
    const since = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
    res.json({ ok: true, site: view(row), since,
      visits: db.prepare('SELECT page, variant, source, SUM(n) n FROM funnel_visits WHERE site_id=? AND day>=? GROUP BY page, variant, source').all(row.id, since),
      leads: db.prepare('SELECT page, variant, source, COUNT(*) n FROM funnel_leads WHERE site_id=? AND created_at>=? GROUP BY page, variant, source').all(row.id, since) });
  });

  app.put('/api/funnel-sites/:project', auth, (req, res) => {
    if (!project(req, res)) return;
    const { name, version, online, forms: rawForms, files: rawFiles } = req.body;
    const title = plain(name, 160);
    if (!title || typeof online !== 'boolean') return res.status(400).json({ error: 'Send a name, the forms and whether the page is online.' });
    const files = rawFiles === undefined ? null : readFiles(rawFiles);
    if (typeof files === 'string') return res.status(400).json({ error: files });
    const old = mine.get(req.userId, req.params.project);
    if ((old?.version ?? null) !== (version ?? null)) return conflict(res);
    const paths = new Set(files ? files.filter(f => f.type === 'html').map(f => f.path) : old ? db.prepare("SELECT path FROM funnel_files WHERE site_id=? AND type='html'").all(old.id).map(f => f.path) : []);
    if (online && !paths.size) return res.status(400).json({ error: 'Send the pages before you put them online.' });
    const forms = readForms(rawForms, paths);
    if (!forms) return res.status(400).json({ error: 'A form has a field this server does not know.' });
    if (!old && db.prepare('SELECT COUNT(*) c FROM funnel_sites WHERE user_id=?').get(req.userId).c >= MAX_SITES)
      return res.status(400).json({ error: `This server keeps ${MAX_SITES} projects for you. Take one offline and remove it first.` });
    const next = randomUUID(), at = new Date().toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      // Another server on the same database can save between the check above and this point.
      if ((mine.get(req.userId, req.params.project)?.version ?? null) !== (version ?? null)) { db.exec('ROLLBACK'); return conflict(res); }
      if (old) db.prepare('UPDATE funnel_sites SET name=?,version=?,online=?,forms=?,updated_at=? WHERE id=?').run(title, next, online ? 1 : 0, JSON.stringify(forms), at, old.id);
      else {
        const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'page';
        db.prepare('INSERT INTO funnel_sites (user_id,project_id,name,slug,version,online,forms,updated_at) VALUES (?,?,?,?,?,?,?,?)')
          .run(req.userId, req.params.project, title, base + '-' + randomBytes(4).toString('hex'), next, online ? 1 : 0, JSON.stringify(forms), at);
      }
      const row = mine.get(req.userId, req.params.project);
      if (files) {
        db.prepare('DELETE FROM funnel_files WHERE site_id=?').run(row.id);
        const put = db.prepare('INSERT INTO funnel_files (site_id,path,variant,type,page,body) VALUES (?,?,?,?,?,?)');
        files.forEach(f => put.run(row.id, f.path, f.variant, f.type, f.page, f.body));
      }
      db.exec('COMMIT');
      res.json({ ok: true, site: view(row) });
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch { /* already closed */ }
      throw e;
    }
  });

  app.delete('/api/funnel-sites/:project', auth, (req, res) => {
    if (!project(req, res)) return;
    const row = mine.get(req.userId, req.params.project);
    if (row && row.version !== req.body?.version) return conflict(res);
    if (row && !Number(db.prepare('DELETE FROM funnel_sites WHERE id=? AND version=?').run(row.id, row.version).changes)) return conflict(res);
    res.json({ ok: true, site: null });
  });

  // Entries after the last one the app has. Asking for newer ones confirms the older ones arrived, so those are cleared after a month.
  app.get('/api/funnel-sites/:project/leads', auth, (req, res) => {
    if (!project(req, res)) return;
    const after = Number(req.query.after || 0);
    if (!Number.isSafeInteger(after) || after < 0) return res.status(400).json({ error: 'The position is not valid.' });
    const row = mine.get(req.userId, req.params.project);
    if (!row) return res.json({ ok: true, leads: [], more: false });
    db.prepare('DELETE FROM funnel_leads WHERE site_id=? AND id<=? AND created_at<?').run(row.id, after, new Date(Date.now() - KEEP_DAYS * 864e5).toISOString());
    const rows = db.prepare('SELECT * FROM funnel_leads WHERE site_id=? AND id>? ORDER BY id LIMIT 101').all(row.id, after);
    res.json({ ok: true, more: rows.length > 100, leads: rows.slice(0, 100).map(x => ({ id: x.id, page: x.page, form: x.form, fields: JSON.parse(x.fields),
      source: x.source, medium: x.medium, campaign: x.campaign, variant: x.variant, at: x.created_at })) });
  });

  /* ---- What visitors reach ---- */
  // People are counted once a day per page. The mark lives in memory only, so no address or device is stored.
  const salt = randomBytes(16);
  let seen = new Set(), seenDay = today();
  const markOf = req => createHash('sha256').update(salt).update(String(req.ip)).update(String(req.headers['user-agent'] || '')).digest('hex').slice(0, 20);
  const freshDay = () => { const day = today(); if (day !== seenDay || seen.size > 100000) { seen = new Set(); seenDay = day; } return day; };
  function countVisit(site, page, variant, req) {
    if (req.method !== 'GET' || 'preview' in req.query || ROBOTS.test(req.headers['user-agent'] || 'bot') || /prefetch|preview/i.test(String(req.headers['sec-purpose'] || req.headers.purpose || ''))) return;
    const day = freshDay(), mark = site.id + ':' + page + ':' + markOf(req);
    if (seen.has(mark)) return;
    seen.add(mark);
    let source = sourceOf(req.query.utm_source);
    const known = db.prepare('SELECT DISTINCT source FROM funnel_visits WHERE site_id=? AND day=?').all(site.id, day).map(x => x.source);
    if (known.length >= SOURCES_A_DAY && !known.includes(source)) source = 'other';
    db.prepare('INSERT INTO funnel_visits (site_id,page,variant,day,source,n) VALUES (?,?,?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1').run(site.id, page, variant, day, source);
  }
  const sourceOf = value => plain(value, 60).toLowerCase().replace(/[^a-z0-9._ -]+/g, '');

  const openHeaders = res => {
    ['X-Frame-Options', 'Cross-Origin-Opener-Policy'].forEach(name => res.removeHeader(name));
    res.set({ 'Content-Security-Policy': PAGE_CSP, 'Cross-Origin-Resource-Policy': 'cross-origin', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  };
  const words = (res, status, title, text, link = '') => {
    openHeaders(res);
    res.status(status).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escape(title)}</title><style>body{font:1.05rem/1.6 system-ui,sans-serif;max-width:30rem;margin:18vh auto;padding:0 1.25rem;color:#1c1c1f;background:#fff}@media(prefers-color-scheme:dark){body{color:#eee;background:#161618}a{color:#c4b5fd}}</style><main><h1 dir="auto">${escape(title)}</h1><p dir="auto">${escape(text)}</p>${link}</main></html>`);
  };

  app.get('/p/:slug', (req, res, next) => {
    if (req.path.endsWith('/')) return next();
    const at = req.originalUrl.indexOf('?');
    res.redirect(301, '/p/' + encodeURIComponent(req.params.slug) + '/' + (at < 0 ? '' : req.originalUrl.slice(at)));
  });
  app.get(['/p/:slug/', '/p/:slug/:folder(images|files)/:file', '/p/:slug/:file'], rateLimit('funnel-page', 900, 60000), (req, res) => {
    const site = bySlug.get(req.params.slug);
    if (!site || !site.online) return words(res, 404, 'This page is not online', 'Check the address, or ask the person who sent it to you.');
    const path = (req.params.folder ? req.params.folder + '/' : '') + (req.params.file || 'index.html');
    const rows = FILE.test(path) ? db.prepare('SELECT * FROM funnel_files WHERE site_id=? AND path=? ORDER BY variant').all(site.id, path) : [];
    if (!rows.length) return words(res, 404, 'This page does not exist', 'Go back to the first page.', '<p><a href="./">First page</a></p>');
    // Two versions are shared out half and half. The same device keeps the same one while the server runs.
    const asked = { a: 'A', b: 'B' }[String(req.query.version || '').toLowerCase()];
    const file = rows.length < 2 ? rows[0] : rows.find(x => x.variant === (asked || (parseInt(markOf(req).slice(0, 8), 16) % 2 ? 'B' : 'A')));
    openHeaders(res);
    res.type(TYPES[file.type]);
    if (file.type === 'html') {
      countVisit(site, file.page || path, file.variant, req);
      return res.send(Buffer.from(file.body));
    }
    res.set('Cache-Control', 'public, max-age=300');
    if (req.params.folder === 'files') res.attachment(req.params.file).type(TYPES[file.type]);
    res.send(Buffer.from(file.body));
  });

  // A page here has no storage of its own, so this remembers for the day that someone saw its popup or closed its bar.
  app.all('/p/:slug/seen/:what', rateLimit('funnel-seen', 120, 60000), (req, res) => {
    if (!['GET', 'POST'].includes(req.method)) return res.status(405).end();
    res.set({ 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    const site = bySlug.get(req.params.slug), page = /^(?:popup|bar)-([A-Za-z0-9_-]{1,64})$/.exec(req.params.what)?.[1];
    if (!site?.online || !page || !db.prepare('SELECT 1 FROM funnel_files WHERE site_id=? AND page=? LIMIT 1').get(site.id, page)) return res.status(404).json({ error: 'There is nothing to remember here.' });
    freshDay();
    const mark = site.id + ':' + req.params.what + ':' + markOf(req), had = seen.has(mark);
    if (req.method === 'POST') seen.add(mark);
    res.json({ seen: had || req.method === 'POST' });
  });

  // Forms work for pages on this server and on any other host.
  app.post('/p/:slug/form/:form', rateLimit('funnel-form', 30, 10 * 60000), express.urlencoded({ extended: false, limit: '40kb', parameterLimit: 60 }), (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    const asJson = /application\/json/.test(req.headers.accept || '');
    const site = bySlug.get(req.params.slug), form = site && JSON.parse(site.forms).find(f => f.id === req.params.form);
    const bad = (status, text) => asJson ? res.status(status).json({ error: text }) : words(res, status, 'That did not send', text + ' Go back and try again.');
    if (!form) return bad(404, 'This form is no longer open.');
    let result = null;
    const done = () => {
      if (asJson) return res.json({ ok: true });
      if (result) {
        const next = !form.next || !/^https?:/.test(form.next) && !site.online ? '' : /^https?:/.test(form.next) ? form.next : '../' + form.next;
        return words(res, 200, result.title, result.text, next ? `<p><a href="${escape(next)}">Continue</a></p>` : '');
      }
      if (form.next && !/^https?:/.test(form.next) && !site.online) form.next = '';
      return form.next ? res.redirect(303, /^https?:/.test(form.next) ? form.next : '../' + form.next) : words(res, 200, 'Thank you', form.done || 'We have your details and will reply soon.');
    };
    const body = req.body || {};
    // A box people never see. Robots get the same answer, but nothing is kept.
    if (body._gotcha) return done();
    const fields = [];
    for (const f of form.fields) {
      const value = plain(body[f.name], f.type === 'message' ? 2000 : 300, f.type === 'message');
      const wrong = f.type === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) : f.type === 'phone' ? value.replace(/\D/g, '').length < 7
        : f.type === 'choice' ? !f.options.includes(value) : f.type === 'number' ? !Number.isFinite(Number(value)) : f.type === 'date' ? !/^\d{4}-\d\d-\d\d$/.test(value) : false;
      if (value ? wrong : f.required) return bad(400, `Check “${f.label}”.`);
      if (value) fields.push({ name: f.name, type: f.type, label: f.label, value });
    }
    if (!fields.some(f => f.type !== 'consent')) return bad(400, 'The form is empty.');
    if (form.quiz) {
      const points = form.fields.reduce((n, f) => n + (f.points?.[f.options.indexOf(String(body[f.name] ?? '').trim())] || 0), 0);
      result = form.quiz.filter(r => r.from <= points).pop() || form.quiz[0];
      fields.push({ name: 'quiz_result', type: 'result', label: `Quiz result (${points} point${points === 1 ? '' : 's'})`, value: result.title });
    }
    const saved = JSON.stringify(fields), now = Date.now();
    const twin = db.prepare('SELECT 1 FROM funnel_leads WHERE site_id=? AND form=? AND fields=? AND created_at>?').get(site.id, form.id, saved, new Date(now - 10 * 60000).toISOString());
    if (twin) return done();
    if (db.prepare('SELECT COUNT(*) c FROM funnel_leads WHERE site_id=? AND created_at>=?').get(site.id, today()).c >= LEADS_A_DAY) return bad(429, 'This form is very busy today.');
    db.prepare('INSERT INTO funnel_leads (site_id,page,form,fields,source,medium,campaign,variant,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(site.id, form.page, form.id, saved, sourceOf(body.utm_source), plain(body.utm_medium, 60), plain(body.utm_campaign, 120), body.variant === 'B' ? 'B' : 'A', new Date(now).toISOString());
    done();
  });
};
