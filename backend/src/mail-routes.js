'use strict';

// Settings > Notifications > By e-mail, and the pages behind the links in a mail (confirm, stop, start again).
// The pages work without a login: the long key in the address belongs to one person in one workspace.

const express = require('express');
const M = require('./mail-notices');
const { runImmediate } = require('./sqlite-transactions');
const { audit } = require('./connect-team');
const { isValidTimeZone, normalizeTimeZone } = require('./scheduler');
const { COLORS, escapeHtml, plain, webUrl, colorOf, wordsOn } = require('./mail-layout');

const KEY = /^[a-f0-9]{48}$/;
const only = (body, names) => body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).every((k) => names.includes(k));
const whole = (v, from, to) => Number.isInteger(v) && v >= from && v <= to;

module.exports = function installMail(app, db, { requireAuth, resolveWorkspaceFor, rateLimit, env, mailer, now, origins = [] }) {
  M.ensureTables(db);
  const ctx = () => M.context(env(), { mailer, now });
  const fail = (res, status, error, code) => res.status(status).json({ error, ...(code ? { code } : {}) });
  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  // Leads and numbers of an account are the owner's own, so an admin of the team cannot have them sent somewhere.
  const mine = (req, res) => {
    const found = resolveWorkspaceFor(req, res, 'owner');
    if (!found) return null;
    if (found.ws.owner_id !== req.userId) { fail(res, 403, 'Only the owner of this workspace can change its e-mails.'); return null; }
    return found.ws;
  };
  const byUser = (name, max) => rateLimit(name, max, 60000, (req) => String(req.userId));

  function view(ws, userId) {
    const c = ctx(), set = M.settingsOf(db, ws), people = M.peopleOf(db, ws, c.now()), me = people.find((p) => p.user_id === userId);
    return {
      ok: true, account: M.account(env(), c.given), workspace: { id: ws.id, name: ws.name }, me: me ? { id: me.id, email: me.email } : null,
      kinds: Object.fromEntries(M.KINDS.map((k) => [k, Boolean(set.kinds[k])])), lead_mode: set.lead_mode, time_zone: set.zoned ? set.time_zone : '',
      report: { ...set.report, on: Boolean(set.report_next_at), next_at: set.report_next_at, last: set.report_last },
      people: people.filter((p) => !p.removed).map((p) => ({
        id: p.id, email: p.email, name: p.name, role: p.role, me: p.user_id === userId, notices: Boolean(p.notices), reports: Boolean(p.reports), stopped: p.stopped,
        state: M.stops(p, 'all') ? 'stopped' : !p.confirmed ? (p.asked_at ? 'asked' : 'new') : p.refused >= 3 ? 'refused' : 'ok', asked_at: p.asked_at,
      })),
      recent: db.prepare(`SELECT kind, email, state, error, COALESCE(done_at, created_at) at FROM mail_outbox WHERE workspace_id = ? ORDER BY id DESC LIMIT 6`).all(ws.id),
    };
  }

  app.get('/api/mail/settings', requireAuth, byUser('mail-read', 120), (req, res) => { const ws = mine(req, res); if (ws) res.json(view(ws, req.userId)); });

  app.put('/api/mail/settings', requireAuth, byUser('mail-save', 60), (req, res) => {
    const b = req.body;
    if (!only(b, ['workspace_id', 'kinds', 'lead_mode', 'report', 'brand', 'color', 'app_url', 'time_zone'])) return fail(res, 400, 'Unknown field.');
    const ws = mine(req, res);
    if (!ws) return undefined;
    const c = ctx(), nowMs = c.now(), set = M.settingsOf(db, ws), patch = {}, usable = M.account(env(), c.given);
    const r = { ...set.report };
    if (b.kinds !== undefined) {
      if (!only(b.kinds, M.KINDS) || Object.values(b.kinds).some((v) => typeof v !== 'boolean')) return fail(res, 400, 'Choose on or off for each kind of mail.');
      if (!usable.ready && Object.values(b.kinds).includes(true)) return fail(res, 409, 'Your server has no mail account yet.', 'no_account');
      const kinds = { ...set.kinds };
      // The time it was switched on is kept, so older leads and posts are not mailed.
      for (const [k, on] of Object.entries(b.kinds)) { if (!on) delete kinds[k]; else if (!kinds[k]) kinds[k] = M.iso(nowMs); }
      patch.kinds = kinds;
    }
    if (b.lead_mode !== undefined) { if (!['each', 'hour'].includes(b.lead_mode)) return fail(res, 400, 'Choose one mail per lead or one per hour.'); patch.lead_mode = b.lead_mode; }
    if (b.brand !== undefined) { if (typeof b.brand !== 'string') return fail(res, 400, 'The name must be text.'); patch.brand = plain(b.brand, 60); }
    if (b.color !== undefined) { if (!Object.hasOwn(COLORS, b.color)) return fail(res, 400, 'Unknown colour.'); patch.color = b.color; }
    if (b.app_url !== undefined) {
      // Only an address this server already trusts can stand behind the button of a mail.
      const url = webUrl(b.app_url), at = url && new URL(url);
      patch.app_url = at && [...origins, c.origin].includes(at.origin) ? at.origin + at.pathname : '';
    }
    if (b.time_zone !== undefined) { if (!isValidTimeZone(b.time_zone)) return fail(res, 400, 'Choose a time zone from the list.'); patch.time_zone = normalizeTimeZone(b.time_zone); }
    if (b.report !== undefined) {
      const x = b.report;
      if (!only(x, ['on', 'cadence', 'weekday', 'monthday', 'time'])
        || (x.on !== undefined && typeof x.on !== 'boolean') || (x.cadence !== undefined && !['weekly', 'monthly'].includes(x.cadence))
        || (x.weekday !== undefined && !whole(x.weekday, 1, 7)) || (x.monthday !== undefined && !whole(x.monthday, 1, 28))
        || (x.time !== undefined && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.time))) return fail(res, 400, 'Choose a day and a time for the report.');
      if (x.on && !usable.ready) return fail(res, 409, 'Your server has no mail account yet.', 'no_account');
      Object.assign(r, x); patch.report = r;
    }
    // Only a changed plan gets a new date. A report that is due this minute is not pushed away by another setting.
    if (JSON.stringify(r) !== JSON.stringify(set.report) || (patch.time_zone && patch.time_zone !== set.time_zone)) patch.report_next_at = r.on ? M.nextReportAt(r, patch.time_zone || set.time_zone, nowMs) : null;
    if (Object.keys(patch).length) runImmediate(db, 'mail_save', () => { M.saveSettings(db, ws, patch, nowMs); if (patch.kinds || patch.report) audit(db, ws.id, req.userId, 'mail.settings', 'E-mails of the server'); });
    return res.json(view(ws, req.userId));
  });

  /* ---------- one mail now, with an honest answer ---------- */
  async function sendOne(ws, person, kind, mail) {
    const c = ctx(), id = M.enqueue(db, ws, person, kind, `${kind}:${person.id}:${M.token()}`, M.frame(c, ws, M.settingsOf(db, ws), person, 'all', mail), c.now());
    const [out] = await M.deliver(db, c, { ids: [id] });
    return { state: out ? out.state : 'failed', error: (out && out.error) || '' };
  }
  /** A mail with a link to press. Counted per address and per person, and the count outlives a deleted workspace. */
  async function ask(ws, person, userId) {
    const c = ctx(), nowMs = c.now(), day = M.iso(nowMs - M.DAY), hash = M.sha(person.email), key = M.token();
    const busy = runImmediate(db, 'mail_ask', () => {
      const count = (where, v) => db.prepare(`SELECT COUNT(*) n FROM mail_asks WHERE ${where} = ? AND at > ?`).get(v, day).n;
      if (count('email_hash', hash) >= M.LIMITS.asksAddress) return 'This address was asked three times today. Try again tomorrow.';
      if (count('user_id', userId) >= M.LIMITS.asksUser) return 'You asked many addresses today. Try again tomorrow.';
      db.prepare('INSERT INTO mail_asks (email_hash, user_id, at) VALUES (?, ?, ?)').run(hash, userId, M.iso(nowMs));
      db.prepare('UPDATE mail_people SET confirm_hash = ?, confirm_until = ? WHERE id = ?').run(M.sha(key), M.iso(nowMs + 7 * M.DAY), person.id);
      return '';
    });
    if (busy) return { state: 'limit', error: busy };
    // A name can be anything the owner typed, so to somebody who has not agreed yet it never carries a web address.
    const name = M.settingsOf(db, ws).brand, brand = /[./:@]/.test(name) ? 'An OmniSocial workspace' : plain(name, 40), client = person.role === 'client';
    const out = await sendOne(ws, person, 'confirm', {
      brand, subject: client ? `${brand} wants to send you its report` : 'Confirm your address for OmniSocial', title: client ? 'Do you want this report?' : 'Confirm your address',
      line: client ? `${brand} wants to send its social media report to this address, once a week or once a month.` : 'OmniSocial can write to this address after you confirm it.',
      parts: [{ kind: 'text', text: 'Nothing is sent until you confirm. The link works for 7 days.' }], button: { text: 'Confirm this address', url: `${c.origin}/mail/confirm/${key}` },
      why: 'You did not ask for this? Then do nothing, or use the link below.', stopText: 'Never write to this address again',
    });
    if (out.state === 'sent') db.prepare('UPDATE mail_people SET asked_at = ? WHERE id = ?').run(M.iso(nowMs), person.id);
    return out;
  }
  const ready = (res) => { if (M.account(env(), ctx().given).ready) return true; fail(res, 409, 'Your server has no mail account yet.', 'no_account'); return false; };
  const answer = (res, ws, userId, out, extra = {}) => (out.state === 'limit' ? fail(res, 429, out.error) : res.json({ ...view(ws, userId), result: { ...out, ...extra } }));

  app.post('/api/mail/test', requireAuth, byUser('mail-test', 5), wrap(async (req, res) => {
    const ws = mine(req, res);
    if (!ws || !ready(res)) return undefined;
    const c = ctx(), me = M.peopleOf(db, ws, c.now()).find((p) => p.user_id === req.userId);
    if (!me) return fail(res, 409, 'Your sign-in address cannot get e-mails.');
    if (M.stops(me, 'all')) return fail(res, 409, 'You stopped these e-mails. Start them again first.', 'stopped');
    if (!me.confirmed) return answer(res, ws, req.userId, await ask(ws, me, req.userId), { email: me.email, confirm: true });
    if (db.prepare("SELECT COUNT(*) n FROM mail_outbox WHERE person_id = ? AND kind = 'test' AND created_at > ?").get(me.id, M.iso(c.now() - M.HOUR)).n >= M.LIMITS.tests) return fail(res, 429, 'Five tests an hour are enough. Try again later.');
    const out = await sendOne(ws, me, 'test', { subject: 'Test from OmniSocial', title: 'Your e-mails work', line: `This is how a mail for “${plain(M.settingsOf(db, ws).brand, 60)}” looks.`,
      parts: [{ kind: 'text', text: 'New leads, posts that need you and your report come to this address when you switch them on in Settings.' }], button: { text: 'Open the settings', at: '#settings/notifications' }, why: 'You pressed “Send a test” in OmniSocial.' });
    return answer(res, ws, req.userId, out, { email: me.email });
  }));

  app.post('/api/mail/people', requireAuth, byUser('mail-people', 20), wrap(async (req, res) => {
    if (!only(req.body, ['workspace_id', 'email'])) return fail(res, 400, 'Unknown field.');
    const ws = mine(req, res);
    if (!ws || !ready(res)) return undefined;
    const email = M.cleanEmail(req.body.email), nowMs = ctx().now(), people = M.peopleOf(db, ws, nowMs);
    if (!email) return fail(res, 400, 'That e-mail address does not look right.');
    const known = people.find((p) => p.email === email);
    if (known && known.role !== 'client') return fail(res, 409, 'This address is in your team already. Switch the report on in the list.');
    if (known && M.stops(known, 'all')) return fail(res, 409, 'This person stopped your e-mails. Only they can start them again, with the link in an older mail.');
    if (known && !known.removed) return fail(res, 409, 'This address is in the list already.');
    if (people.filter((p) => p.role === 'client' && !p.removed).length >= M.LIMITS.clients) return fail(res, 409, `The list is full (${M.LIMITS.clients} addresses).`);
    if (known) db.prepare('UPDATE mail_people SET removed = 0, reports = 1, refused = 0, confirmed_at = NULL, asked_at = NULL WHERE id = ?').run(known.id);
    else db.prepare('INSERT INTO mail_people (workspace_id, email, reports, stop_key, created_at) VALUES (?, ?, 1, ?, ?)').run(ws.id, email, M.token(), M.iso(nowMs));
    audit(db, ws.id, req.userId, 'mail.address.added', email);
    return answer(res, ws, req.userId, await ask(ws, M.peopleOf(db, ws, nowMs).find((p) => p.email === email), req.userId), { email, confirm: true });
  }));
  const person = (req, res, ws) => {
    const p = /^[1-9]\d{0,14}$/.test(req.params.id) && M.peopleOf(db, ws, ctx().now()).find((x) => x.id === Number(req.params.id) && !x.removed);
    if (!p) fail(res, 404, 'This address is not in the list.');
    return p;
  };
  app.post('/api/mail/people/:id/ask', requireAuth, byUser('mail-people', 20), wrap(async (req, res) => {
    const ws = mine(req, res), p = ws && ready(res) && person(req, res, ws);
    if (!p) return undefined;
    if (M.stops(p, 'all')) return fail(res, 409, 'This person stopped your e-mails. Only they can start them again, with the link in an older mail.');
    if (p.confirmed) return fail(res, 409, 'This address is confirmed already.');
    return answer(res, ws, req.userId, await ask(ws, p, req.userId), { email: p.email, confirm: true });
  }));
  app.put('/api/mail/people/:id', requireAuth, byUser('mail-people-set', 60), (req, res) => {
    const b = req.body;
    if (!only(b, ['workspace_id', 'notices', 'reports']) || [b.notices, b.reports].some((v) => v !== undefined && typeof v !== 'boolean')) return fail(res, 400, 'Choose on or off.');
    const ws = mine(req, res), p = ws && person(req, res, ws);
    if (!p) return undefined;
    if (b.notices && p.role === 'client') return fail(res, 400, 'Clients only get the report.');
    db.prepare('UPDATE mail_people SET notices = ?, reports = ? WHERE id = ?').run(Number(b.notices ?? Boolean(p.notices)), Number(b.reports ?? Boolean(p.reports)), p.id);
    return res.json(view(ws, req.userId));
  });
  app.delete('/api/mail/people/:id', requireAuth, byUser('mail-people-set', 60), (req, res) => {
    const ws = mine(req, res), p = ws && person(req, res, ws);
    if (!p) return undefined;
    if (p.role !== 'client') return fail(res, 400, 'Switch this person off in the list, or remove them from the team.');
    // The row stays, so an address that said "never again" is not asked a second time.
    db.prepare('UPDATE mail_people SET removed = 1, reports = 0, confirm_hash = NULL WHERE id = ?').run(p.id);
    audit(db, ws.id, req.userId, 'mail.address.removed', p.email);
    return res.json(view(ws, req.userId));
  });
  app.post('/api/mail/start', requireAuth, byUser('mail-people-set', 60), (req, res) => {
    const ws = mine(req, res);
    if (!ws) return undefined;
    db.prepare("UPDATE mail_people SET stopped = '[]', refused = 0 WHERE workspace_id = ? AND user_id = ?").run(ws.id, req.userId);
    return res.json(view(ws, req.userId));
  });

  app.get('/api/mail/report/preview', requireAuth, byUser('mail-read', 120), (req, res) => {
    const ws = mine(req, res);
    if (!ws) return undefined;
    const cadence = req.query.cadence === 'monthly' ? 'monthly' : 'weekly', set = M.settingsOf(db, ws);
    if (req.query.time_zone && isValidTimeZone(req.query.time_zone)) set.time_zone = normalizeTimeZone(req.query.time_zone);
    if (typeof req.query.brand === 'string' && req.query.brand) set.brand = plain(req.query.brand, 60);
    const { subject, title, line, parts, foot, empty } = M.reportMail(db, ws, set, cadence, new Date(ctx().now()));
    return res.json({ ok: true, subject, title, line, parts, foot, empty });
  });
  app.post('/api/mail/report/send', requireAuth, byUser('mail-send', 5), wrap(async (req, res) => {
    const ws = mine(req, res);
    if (!ws || !ready(res)) return undefined;
    const c = ctx(), nowMs = c.now();
    const made = runImmediate(db, 'mail_send_now', () => {
      if (db.prepare("SELECT COUNT(DISTINCT substr(dedupe, 1, instr(dedupe, ':p') - 1)) n FROM mail_outbox WHERE workspace_id = ? AND dedupe LIKE 'now:%' AND created_at > ?").get(ws.id, M.iso(nowMs - M.HOUR)).n >= M.LIMITS.sendNow) return null;
      return M.queueReport(db, c, ws, M.settingsOf(db, ws), `now:${M.token()}`, nowMs);
    });
    if (!made) return fail(res, 429, 'The report was sent three times in the last hour. Try again later.');
    if (made.reason === 'nobody') return fail(res, 409, 'No confirmed address gets the report yet.', 'nobody');
    if (made.reason === 'empty') return fail(res, 409, 'There is nothing to report yet. Mark a post as Posted or log numbers first.', 'empty');
    await M.deliver(db, c, { ids: made.ids });
    const results = db.prepare(`SELECT email, state, error FROM mail_outbox WHERE id IN (${made.ids.map(() => '?').join(',')}) ORDER BY id`).all(...made.ids);
    return res.json({ ...view(ws, req.userId), results });
  }));

  /* ---------- pages behind the links ---------- */
  const open = rateLimit('mail-page', 60, 60000), form = express.urlencoded({ extended: false, limit: '2kb', parameterLimit: 5 });
  function page(res, status, title, text, buttons = [], color = 'violet') {
    const bg = colorOf(color);
    res.set({ 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'", 'X-Robots-Tag': 'noindex, nofollow' });
    res.status(status).type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${escapeHtml(title)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f4f5;color:#18181b;font:16px/24px system-ui,sans-serif}main{box-sizing:border-box;width:min(100% - 32px,440px);padding:32px 24px;border-radius:14px;background:#fff;overflow-wrap:anywhere}
h1{margin:0 0 8px;font-size:22px;line-height:30px;font-weight:600}p{margin:0 0 20px;color:#52525b}form{margin:12px 0 0}button{box-sizing:border-box;width:100%;min-height:44px;padding:10px 16px;border:1px solid #a1a1aa;border-radius:10px;background:transparent;color:inherit;font:600 15px/22px system-ui,sans-serif;cursor:pointer}
button.main{border-color:${bg};background:${bg};color:${wordsOn(bg)}}button:focus-visible{outline:3px solid #7c3aed;outline-offset:2px}@media (prefers-color-scheme:dark){body{background:#111113;color:#f4f4f5}main{background:#1c1c1f}p{color:#b4b4bd}button:focus-visible{outline-color:#c4b5fd}}</style></head>
<body><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p>${buttons.map(([action, words], i) => `<form method="post" action="${escapeHtml(action)}"><button${i ? '' : ' class="main"'}>${escapeHtml(words)}</button></form>`).join('')}</main></body></html>`);
  }
  const gone = (res) => page(res, 404, 'This link does not work any more', 'It is too old, or the address was taken off the list.');
  const holder = (sql, value) => {
    const row = db.prepare(`SELECT * FROM mail_people WHERE ${sql} = ?`).get(value), ws = row && db.prepare('SELECT * FROM workspaces WHERE id = ?').get(row.workspace_id);
    return ws ? { row, ws, set: M.settingsOf(db, ws), stopped: JSON.parse(row.stopped) } : null;
  };
  const byConfirm = (req) => {
    const found = KEY.test(req.params.key) && holder('confirm_hash', M.sha(req.params.key));
    return found && !found.row.removed && (found.row.confirmed_at || found.row.confirm_until > M.iso(ctx().now())) ? found : null;
  };
  // A program that opens links to check them only sees the question. Pressing the button is what counts.
  app.get('/mail/confirm/:key', open, (req, res) => {
    const f = byConfirm(req);
    if (!f) return gone(res);
    if (f.stopped.includes('all')) return page(res, 200, 'You stopped these e-mails', 'Start them again if you want them back.', [[`/mail/start/${f.row.stop_key}/all`, 'Start again']], f.set.color);
    if (f.row.confirmed_at) return page(res, 200, 'This address is confirmed', 'You can close this page.', [], f.set.color);
    return page(res, 200, 'Confirm this address?', f.row.user_id ? 'OmniSocial then writes to you about the things you switched on.' : `“${plain(f.set.brand, 60)}” then sends you its social media report. You can stop it with one press in every mail.`, [[`/mail/confirm/${req.params.key}`, 'Confirm']], f.set.color);
  });
  app.post('/mail/confirm/:key', open, form, (req, res) => {
    const f = byConfirm(req);
    if (!f || f.stopped.includes('all')) return gone(res);
    db.prepare('UPDATE mail_people SET confirmed_at = COALESCE(confirmed_at, ?) WHERE id = ?').run(M.iso(ctx().now()), f.row.id);
    return page(res, 200, 'Thank you, it is confirmed', 'You can close this page.', [], f.set.color);
  });
  const byStop = (req) => (KEY.test(req.params.key) && Object.hasOwn(M.STOP_NAMES, req.params.kind) ? holder('stop_key', req.params.key) : null);
  const change = (f, kinds) => db.prepare('UPDATE mail_people SET stopped = ? WHERE id = ?').run(JSON.stringify(kinds), f.row.id);
  app.get('/mail/stop/:key/:kind', open, (req, res) => {
    const f = byStop(req), kind = req.params.kind;
    if (!f) return gone(res);
    const at = `/mail/stop/${f.row.stop_key}/`, brand = plain(f.set.brand, 60);
    return page(res, 200, 'Stop these e-mails?', kind === 'all' ? `OmniSocial then never writes to this address again for “${brand}”.` : `You get e-mails about ${M.STOP_NAMES[kind]} from “${brand}”.`,
      kind === 'all' ? [[`${at}all`, 'Stop all e-mails']] : [[at + kind, kind === 'report' ? 'Stop the report' : `Stop mails about ${M.STOP_NAMES[kind]}`], [`${at}all`, 'Stop all e-mails']], f.set.color);
  });
  app.post('/mail/stop/:key/:kind', open, form, (req, res) => {
    const f = byStop(req);
    if (!f) return gone(res);
    change(f, [...new Set([...f.stopped, req.params.kind])]);
    return page(res, 200, 'Stopped', `This address gets no more e-mails${req.params.kind === 'all' ? '' : ` about ${M.STOP_NAMES[req.params.kind]}`} from “${plain(f.set.brand, 60)}”.`, [[`/mail/start/${f.row.stop_key}/${req.params.kind}`, 'Start again']], 'slate');
  });
  app.post('/mail/start/:key/:kind', open, form, (req, res) => {
    const f = byStop(req);
    if (!f) return gone(res);
    change(f, req.params.kind === 'all' ? [] : f.stopped.filter((k) => k !== req.params.kind && k !== 'all'));
    return page(res, 200, 'You get these e-mails again', 'You can close this page.', [], f.set.color);
  });
};
