'use strict';

// The server writes e-mails: new leads, posts that need a hand, logins that end, posts that wait for approval,
// answers on review links, and a weekly or monthly report.
//
// Who can get a mail: the owner, active team members and client addresses. Each address must have said yes once:
// a sign-in address the server has checked, or a press on "Confirm" in a mail. Clients only get the report.
//
// No mail twice: things that happened become rows in mail_events (one per thing), and one transaction turns them into
// rows in mail_outbox. A row is claimed before it is sent. If the server stops in the middle of sending, that mail is
// marked "unknown" and is not sent again.

const crypto = require('node:crypto');
const { createMailer, companyFrom } = require('./mailer');
const { runImmediate } = require('./sqlite-transactions');
const { layout, plain, webUrl } = require('./mail-layout');
const { buildReport, isHome } = require('./mail-report');
const { queueDetailInEnglish, needsDeliveryVerification, localWallToUtcDate, zonedToday, addDaysToIsoDate, normalizeTimeZone, effectiveText } = require('./scheduler');
const { parseExpiry } = require('./connect-team');

const MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const LIMITS = Object.freeze({
  leadsAlone: 10, // lead mails of one workspace in an hour before the rest is collected in one mail
  gather: 10 * MINUTE, // at most one mail of a kind in this time, so ten failed posts are one mail
  personHour: 40, // mails to one address in an hour, from all workspaces
  tickMails: 40, tickMs: 30000, // one round of the scheduler
  clients: 20, asksAddress: 3, asksUser: 10, // confirm mails in a day: to one address, from one person
  sendNow: 3, tests: 5, // in an hour
  keepDays: 60, oldDays: 7,
});
const RETRY = [2, 10, 30, 60, 120, 240, 480].map((m) => m * MINUTE);
const KINDS = ['lead', 'post', 'login', 'approval', 'review'];
const STOP_NAMES = Object.freeze({ lead: 'new leads', post: 'posts that need a hand', login: 'logins that end', approval: 'posts that wait for approval', review: 'answers from clients', report: 'the report', all: 'all e-mails' });
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;

const cleanEmail = (raw) => { const e = typeof raw === 'string' ? raw.trim().toLowerCase() : ''; return e.length <= 254 && EMAIL.test(e) && !e.includes('..') && !e.startsWith('.') && !e.includes('.@') ? e : ''; };
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const token = () => crypto.randomBytes(24).toString('hex');
const parse = (text, fallback) => { try { return JSON.parse(text) ?? fallback; } catch { return fallback; } };
const iso = (ms) => new Date(ms).toISOString();
const hasTable = (db, name) => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name));

const ready = new WeakSet();
/* Own tables, made when first needed, so no numbered database step is taken. */
function ensureTables(db) {
  if (ready.has(db)) return;
  db.exec(`
  CREATE TABLE IF NOT EXISTS mail_settings (
    workspace_id INTEGER PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    kinds TEXT NOT NULL DEFAULT '{}',
    lead_mode TEXT NOT NULL DEFAULT 'each' CHECK (lead_mode IN ('each', 'hour')),
    brand TEXT NOT NULL DEFAULT '', color TEXT NOT NULL DEFAULT '', app_url TEXT NOT NULL DEFAULT '', time_zone TEXT NOT NULL DEFAULT '',
    report TEXT NOT NULL DEFAULT '{}', report_next_at TEXT, report_last TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS mail_people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    notices INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0,
    confirmed_at TEXT, confirm_hash TEXT, confirm_until TEXT, asked_at TEXT,
    stopped TEXT NOT NULL DEFAULT '[]', stop_key TEXT NOT NULL UNIQUE,
    refused INTEGER NOT NULL DEFAULT 0, removed INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL,
    UNIQUE (workspace_id, email)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_mail_people_user ON mail_people(workspace_id, user_id) WHERE user_id IS NOT NULL;
  CREATE TABLE IF NOT EXISTS mail_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    kind TEXT NOT NULL, ref TEXT NOT NULL, data TEXT NOT NULL, at TEXT NOT NULL, mailed_at TEXT,
    UNIQUE (workspace_id, kind, ref)
  );
  CREATE INDEX IF NOT EXISTS idx_mail_events_open ON mail_events(workspace_id, kind) WHERE mailed_at IS NULL;
  CREATE TABLE IF NOT EXISTS mail_outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    person_id INTEGER NOT NULL REFERENCES mail_people(id) ON DELETE CASCADE,
    email TEXT NOT NULL, kind TEXT NOT NULL, dedupe TEXT NOT NULL UNIQUE,
    subject TEXT NOT NULL, html TEXT NOT NULL, text TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'sending', 'sent', 'refused', 'failed', 'unknown', 'dropped')),
    tries INTEGER NOT NULL DEFAULT 0, next_at TEXT NOT NULL, claimed_at TEXT, error TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, done_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_mail_outbox_due ON mail_outbox(state, next_at);
  CREATE INDEX IF NOT EXISTS idx_mail_outbox_recent ON mail_outbox(workspace_id, id);
  CREATE TABLE IF NOT EXISTS mail_asks (email_hash TEXT NOT NULL, user_id INTEGER NOT NULL, at TEXT NOT NULL);`);
  ready.add(db);
}

/* ---------- the server's mail account ---------- */
function publicOrigin(env) {
  for (const raw of [env.OMNI_PUBLIC_ORIGIN, env.PUBLIC_ORIGIN]) {
    const url = webUrl(raw);
    if (url) { const u = new URL(url); if (u.protocol === 'https:' || /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)) return u.origin; }
  }
  return '';
}
/** What the owner must still fill in on the server. Only names, never a value. */
function account(env, mailer) {
  const missing = [];
  if (!mailer) {
    if (!env.SMTP_HOST) missing.push('SMTP_HOST');
    if (!env.SMTP_HOST ? !env.SMTP_USER : env.SMTP_PASS && !env.SMTP_USER) missing.push('SMTP_USER');
    if (!env.SMTP_HOST ? !env.SMTP_PASS : env.SMTP_USER && !env.SMTP_PASS) missing.push('SMTP_PASS');
    if (!companyFrom(env)) missing.push('COMPANY_EMAIL');
  }
  if (!publicOrigin(env)) missing.push('OMNI_PUBLIC_ORIGIN');
  return { ready: !missing.length, missing, from: mailer ? '' : companyFrom(env), clock: String(env.OMNI_SCHEDULER_MODE || '').trim() !== 'off' };
}
const senderOf = (env, given) => (typeof given === 'function' ? given : createMailer(env));

/* ---------- settings and people ---------- */
const REPORT = Object.freeze({ on: false, cadence: 'weekly', weekday: 1, monthday: 1, time: '09:00' });
function settingsOf(db, ws) {
  const row = db.prepare('SELECT * FROM mail_settings WHERE workspace_id = ?').get(ws.id) || {};
  const look = hasTable(db, 'tenant_branding') ? db.prepare('SELECT brand_name, accent_color FROM tenant_branding WHERE workspace_id = ?').get(ws.id) : null;
  return {
    kinds: parse(row.kinds || '{}', {}), lead_mode: row.lead_mode || 'each', report: { ...REPORT, ...parse(row.report || '{}', {}) },
    report_next_at: row.report_next_at || null, report_last: parse(row.report_last || '{}', {}),
    brand: row.brand || (look && look.brand_name !== 'OmniSocial' && look.brand_name) || ws.name, color: row.color || (look && look.accent_color) || 'violet',
    app_url: row.app_url || '', zoned: Boolean(row.time_zone), time_zone: normalizeTimeZone(row.time_zone) || 'Asia/Karachi',
  };
}
function saveSettings(db, ws, patch, nowMs) {
  db.prepare("INSERT OR IGNORE INTO mail_settings (workspace_id, updated_at) VALUES (?, ?)").run(ws.id, iso(nowMs));
  const keys = Object.keys(patch); // only names written in this file
  db.prepare(`UPDATE mail_settings SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE workspace_id = ?`)
    .run(...keys.map((k) => (patch[k] && typeof patch[k] === 'object' ? JSON.stringify(patch[k]) : patch[k])), iso(nowMs), ws.id);
}

/* The row of a team member. The address always follows the sign-in address, and a new address must be confirmed again. */
function personFor(db, ws, user, nowMs) {
  const email = cleanEmail(user.email);
  if (!email) return null;
  let row = db.prepare('SELECT * FROM mail_people WHERE workspace_id = ? AND user_id = ?').get(ws.id, user.id);
  if (row && row.email === email) return row;
  return runImmediate(db, 'mail_person', () => {
    const other = db.prepare('SELECT * FROM mail_people WHERE workspace_id = ? AND email = ? AND (user_id IS NULL OR user_id != ?)').get(ws.id, email, user.id);
    if (other) db.prepare('DELETE FROM mail_people WHERE id = ?').run(other.id);
    if (row) {
      db.prepare("UPDATE mail_people SET email = ?, confirmed_at = NULL, confirm_hash = NULL, refused = 0, stopped = ? WHERE id = ?").run(email, other ? other.stopped : '[]', row.id);
    } else {
      const owner = user.id === ws.owner_id ? 1 : 0;
      db.prepare(`INSERT OR IGNORE INTO mail_people (workspace_id, user_id, email, notices, reports, confirmed_at, stopped, stop_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(ws.id, user.id, email, owner, owner, other ? other.confirmed_at : null, other ? other.stopped : '[]', token(), iso(nowMs));
    }
    return db.prepare('SELECT * FROM mail_people WHERE workspace_id = ? AND user_id = ?').get(ws.id, user.id);
  });
}
/** Everybody who may be in the list: active members, the owner first, then clients. */
function peopleOf(db, ws, nowMs) {
  const members = db.prepare(`SELECT u.id, u.email, u.name, u.email_verified_at, m.role FROM workspace_members m JOIN users u ON u.id = m.user_id
    WHERE m.workspace_id = ? AND m.status = 'active' ORDER BY u.id = ? DESC, u.id`).all(ws.id, ws.owner_id);
  const team = members.map((u) => { const row = personFor(db, ws, u, nowMs); return row && { ...row, name: u.name || '', role: u.role, confirmed: Boolean(u.email_verified_at || row.confirmed_at) }; }).filter(Boolean);
  const clients = db.prepare('SELECT * FROM mail_people WHERE workspace_id = ? AND user_id IS NULL ORDER BY id').all(ws.id)
    .map((row) => ({ ...row, name: '', role: 'client', notices: 0, confirmed: Boolean(row.confirmed_at) }));
  return [...team, ...clients].map((p) => ({ ...p, stopped: parse(p.stopped, []) }));
}
const stops = (p, kind) => p.stopped.includes('all') || p.stopped.includes(kind);
/** May this address get this kind of mail right now? */
const mayGet = (p, kind) => p.confirmed && !p.removed && !stops(p, kind) && p.refused < 3 && (kind === 'report' ? p.reports : p.role !== 'client' && p.notices);
const addressOk = (p) => p.confirmed && !p.removed && !stops(p, 'report') && p.refused < 3;
const waitsFor = (p, kind) => !p.confirmed && !p.removed && !stops(p, kind) && (kind === 'report' ? p.reports : p.role !== 'client' && p.notices);

/* ---------- writing one mail ---------- */
function frame(ctx, ws, set, person, kind, mail) {
  const stopUrl = `${ctx.origin}/mail/stop/${person.stop_key}/${kind}`, brand = plain(set.brand, 60);
  const app = webUrl(set.app_url || ctx.appUrl);
  const body = layout({
    brand, color: set.color, ...mail, button: mail.button && (mail.button.url || !app ? mail.button : { ...mail.button, url: app + mail.button.at }),
    why: mail.why || `You get this mail because ${person.role === 'client' ? `“${brand}” sends its report to this address and you agreed` : `it is switched on for “${brand}” in OmniSocial`}.`,
    stopUrl, stopText: mail.stopText || (kind === 'all' ? 'Never write to this address again' : 'Stop these e-mails'),
  });
  return { ...body, subject: plain(mail.subject, 140) };
}
/* Clients have no login, so only the team gets a button into the app. */
const reportFor = (ctx, ws, set, person, mail) => frame(ctx, ws, set, person, 'report', person.role === 'client' ? mail : { ...mail, button: { text: 'Open Analytics', at: '#analytics' } });
function enqueue(db, ws, person, kind, dedupe, mail, nowMs) {
  const info = db.prepare(`INSERT OR IGNORE INTO mail_outbox (workspace_id, person_id, email, kind, dedupe, subject, html, text, next_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(ws.id, person.id, person.email, kind, dedupe, mail.subject, mail.html, mail.text, iso(nowMs), iso(nowMs));
  return info.changes ? Number(info.lastInsertRowid) : null;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function when(value, timeZone) {
  const at = value instanceof Date ? value : parseExpiry(value);
  if (!at || Number.isNaN(at.getTime())) return '';
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.day} ${MONTHS[p.month - 1]}, ${p.hour}:${p.minute}`;
}
const wallDay = (d, t) => (/^\d{4}-\d\d-\d\d$/.test(d || '') ? `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}${t ? `, ${t}` : ''}` : '');
const site = (x) => plain([x.platform, x.account].filter(Boolean).join(' '), 80);
const many = (n, one, more) => (n === 1 ? one : `${n} ${more}`);
const LIST = 20;
const more = (n) => (n > LIST ? `And ${n - LIST} more in OmniSocial.` : '');

/* What each kind of mail says. items are the saved events, the newest last. */
const WRITE = {
  lead(items, set) {
    const at = (x) => when(x.at, set.time_zone), who = (x) => x.name || 'Somebody without a name', pages = new Set(items.map((x) => x.page));
    const button = { text: items.length === 1 ? 'Open the lead' : 'Open the leads', at: '#sites' };
    if (items.length === 1) return { subject: `New lead: ${who(items[0])}, ${items[0].page}`, title: 'New lead', line: `Somebody filled in a form on “${items[0].page}”.`,
      parts: [{ kind: 'facts', rows: [['Name', items[0].name || 'Not given'], ['Page', items[0].page], ['Time', at(items[0])]] }], button };
    return { subject: `${items.length} new leads${pages.size === 1 ? ` from ${items[0].page}` : ''}`, title: `${items.length} new leads`, line: 'Collected since the last mail.',
      parts: [{ kind: 'list', items: items.slice(-LIST).reverse().map((x) => ({ title: who(x), meta: `${x.page}, ${at(x)}` })), more: more(items.length) }], button };
  },
  post(items) {
    const one = items[0], n = items.length;
    return { subject: n === 1 ? (one.failed ? `A post did not go out: ${site(one)}` : `A post needs you: ${site(one)}`) : `${n} posts need you`,
      title: n === 1 ? (one.failed ? 'A post did not go out' : 'A post needs you') : `${n} posts need you`, line: '',
      parts: [{ kind: 'list', items: items.slice(-LIST).reverse().map((x) => ({ title: x.text || 'Post without words', meta: [site(x), wallDay(x.date, x.time)].filter(Boolean).join(', '), note: x.why })), more: more(n) }],
      button: { text: 'Open the queue', at: '#queue' } };
  },
  login(items, set) {
    const one = items[0], n = items.length, state = (x) => (x.ended ? 'The login has ended. Posts and numbers stop until you connect it again.' : `The login ends on ${when(x.ends, set.time_zone)}. Connect it again before that.`);
    return { subject: n === 1 ? (one.ended ? `The login of ${site(one)} has ended` : `The login of ${site(one)} ends soon`) : `${n} accounts must be connected again`,
      title: n === 1 ? (one.ended ? 'A login has ended' : 'A login ends soon') : `${n} accounts must be connected again`, line: '',
      parts: [{ kind: 'list', items: items.slice(-LIST).map((x) => ({ title: site(x), meta: state(x) })), more: more(n) }], button: { text: 'Open Connect', at: '#connect' } };
  },
  approval(items) {
    const n = items.length;
    return { subject: n === 1 ? `Waiting for approval: ${site(items[0])}` : `${n} posts wait for approval`, title: many(n, 'A post waits for approval', 'posts wait for approval'), line: '',
      parts: [{ kind: 'list', items: items.slice(-LIST).reverse().map((x) => ({ title: x.text || 'Post without words', meta: [site(x), x.date && `planned for ${wallDay(x.date, x.time)}`].filter(Boolean).join(', '), note: x.by && `Sent by ${x.by}` })), more: more(n) }],
      button: { text: 'Open the queue', at: '#queue' } };
  },
  review(items, set) {
    const n = items.length, did = { approve: 'approved the post', changes: 'asked for changes', comment: 'wrote a comment' }, who = (x) => x.name || 'Your client';
    return { subject: n === 1 ? `${who(items[0])} ${did[items[0].decision]}` : `${n} answers on your review links`, title: n === 1 ? `${who(items[0])} ${did[items[0].decision]}` : `${n} answers on your review links`, line: '',
      parts: [{ kind: 'list', items: items.slice(-LIST).reverse().map((x) => ({ title: n === 1 ? x.post || 'Post without words' : `${who(x)} ${did[x.decision]}`, meta: [n === 1 ? '' : x.post, site(x), when(x.at, set.time_zone)].filter(Boolean).join(', '), note: x.words && `“${x.words}”` })), more: more(n) }],
      button: { text: 'Open the queue', at: '#queue' } };
  },
};
function reportMail(db, ws, set, cadence, now) {
  const r = buildReport(db, ws, { cadence, brand: set.brand, timeZone: set.time_zone, now });
  return { ...r, subject: `${r.title}: ${cadence === 'monthly' ? 'monthly' : 'weekly'} report, ${r.period}` };
}

/* ---------- what happened: rows become events, one per thing ---------- */
function collect(db, ws, set, nowMs) {
  const add = db.prepare('INSERT OR IGNORE INTO mail_events (workspace_id, kind, ref, data, at) VALUES (?, ?, ?, ?, ?)');
  const put = (kind, ref, data, at = iso(nowMs)) => add.run(ws.id, kind, ref, JSON.stringify(data), at);
  // Only what came after the kind was switched on, and nothing older than a week.
  const since = (kind) => iso(Math.max(Date.parse(set.kinds[kind]) || nowMs, nowMs - LIMITS.oldDays * DAY));
  const home = isHome(db, ws), mine = `(p.workspace_id = ?${home ? ' OR (p.workspace_id IS NULL AND p.user_id = ?)' : ''})`, own = home ? [ws.id, ws.owner_id] : [ws.id];
  const after = (column) => `julianday(${column}) >= julianday(?)`;
  const words = (p) => plain(effectiveText(p), 90);
  if (set.kinds.lead && home && hasTable(db, 'funnel_leads') && hasTable(db, 'funnel_sites')) {
    for (const l of db.prepare('SELECT l.id, l.page, l.fields, l.created_at, s.name FROM funnel_leads l JOIN funnel_sites s ON s.id = l.site_id WHERE s.user_id = ? AND l.created_at >= ? ORDER BY l.id').all(ws.owner_id, since('lead'))) {
      put('lead', `l${l.id}`, { ...leadName(parse(l.fields, [])), page: plain(l.name, 80) || plain(l.page, 80) || 'your page', at: l.created_at }, l.created_at);
    }
  }
  if (set.kinds.post) {
    for (const q of db.prepare(`SELECT q.id AS q_id, q.state, q.detail, q.processed_at, p.* FROM publish_queue q JOIN posts p ON p.id = q.post_id
      WHERE q.state IN ('failed', 'copy_paste') AND ${after('q.processed_at')} AND ${mine} ORDER BY q.id`).all(since('post'), ...own)) {
      const check = needsDeliveryVerification(q.detail);
      put('post', `q${q.q_id}:${q.processed_at}`, { platform: q.platform, account: q.account, text: words(q), date: q.date, time: q.time, failed: q.state === 'failed' && !check,
        why: check ? 'Look on the platform first. It may be there already.' : plain(queueDetailInEnglish(q.detail), 200) });
    }
  }
  if (set.kinds.login) {
    for (const c of db.prepare("SELECT id, platform, handle, status, token_expires_at, refresh_token_enc, connected_at FROM social_connections WHERE workspace_id = ? AND disabled = 0 AND status IN ('connected', 'reconnect_needed') ORDER BY id").all(ws.id)) {
      const ends = parseExpiry(c.token_expires_at), ended = c.status === 'reconnect_needed' || Boolean(ends && !c.refresh_token_enc && ends.getTime() <= nowMs);
      const soon = !ended && ends && !c.refresh_token_enc && ends.getTime() <= nowMs + 7 * DAY; // with a refresh token the server renews it by itself
      if (ended || soon) put('login', `c${c.id}:${ended ? 'ended' : 'soon'}:${c.connected_at || ''}:${ends ? ends.toISOString().slice(0, 10) : ''}`, { platform: c.platform, account: c.handle, ended, ends: ends && ends.toISOString() });
    }
  }
  if (set.kinds.approval) {
    // A post that left review and comes back is a new question.
    db.prepare(`UPDATE mail_events SET ref = ref || ':' || id WHERE workspace_id = ? AND kind = 'approval' AND instr(ref, ':') = 0
      AND NOT EXISTS (SELECT 1 FROM posts p WHERE 'p' || p.id = mail_events.ref AND p.status = 'review')`).run(ws.id);
    for (const p of db.prepare(`SELECT p.*, u.name AS by_name FROM posts p LEFT JOIN users u ON u.id = COALESCE(p.author_id, p.user_id) WHERE p.status = 'review' AND ${after('p.updated_at')} AND ${mine} ORDER BY p.id`).all(since('approval'), ...own)) {
      put('approval', `p${p.id}`, { platform: p.platform, account: p.account, text: words(p), date: p.date, time: p.time, by: plain(p.by_name, 60), author: p.author_id || p.user_id });
    }
  }
  if (set.kinds.review) {
    const answers = [['s', "SELECT c.id AS c_id, c.name AS who, c.body, c.decision, c.created_at AS said, p.* FROM share_comments c JOIN share_links s ON s.id = c.share_id JOIN posts p ON p.id = s.post_id"]];
    if (hasTable(db, 'post_inline_comments')) answers.push(['i', "SELECT c.id AS c_id, c.author_name AS who, c.body, 'comment' AS decision, c.created_at AS said, p.* FROM post_inline_comments c JOIN posts p ON p.id = c.post_id"]);
    if (hasTable(db, 'share_set_answers')) answers.push(['m', "SELECT c.id AS c_id, c.name AS who, c.body, c.decision, c.created_at AS said, p.* FROM share_set_answers c JOIN posts p ON p.id = c.post_id"]);
    for (const [mark, sql] of answers) {
      for (const c of db.prepare(`${sql} WHERE ${after('c.created_at')} AND ${mine} ORDER BY c.id`).all(since('review'), ...own)) {
        put('review', `${mark}${c.c_id}`, { name: plain(c.who, 60), decision: c.decision, words: plain(c.body, 200), post: words(c), platform: c.platform, account: c.account, at: c.said });
      }
    }
  }
}
/* The name of a lead: the field called name, otherwise first and last name, otherwise nothing. */
function leadName(fields) {
  const list = (Array.isArray(fields) ? fields : []).filter((f) => f && f.value), named = (re) => list.find((f) => re.test(String(f.name || '')) || re.test(String(f.label || '')));
  const full = list.find((f) => f.type === 'name') || named(/^(?:full[ _-]?|your[ _-]?)?name$/i);
  const parts = full ? [full] : [named(/^first[ _-]?name$/i), named(/^(?:last[ _-]?name|surname)$/i)].filter(Boolean);
  return { name: plain(parts.map((f) => f.value).join(' '), 80) };
}

/* ---------- events become mails ---------- */
function compose(db, ctx, ws, set, nowMs) {
  const people = peopleOf(db, ws, nowMs);
  for (const kind of KINDS) {
    if (!set.kinds[kind]) continue;
    const open = db.prepare('SELECT * FROM mail_events WHERE workspace_id = ? AND kind = ? AND mailed_at IS NULL ORDER BY id').all(ws.id, kind);
    if (!open.length) continue;
    const done = db.prepare("UPDATE mail_events SET mailed_at = ?, data = '{}' WHERE id = ?"); // names of leads are not kept
    const to = people.filter((p) => mayGet(p, kind));
    const fresh = open.filter((e) => Date.parse(e.at) >= nowMs - LIMITS.oldDays * DAY);
    if (!to.length && fresh.length && people.some((p) => waitsFor(p, kind))) continue; // the address is not confirmed yet, so it waits
    open.filter((e) => !fresh.includes(e)).forEach((e) => done.run(iso(nowMs), e.id));
    if (!fresh.length) continue;
    if (!to.length) { fresh.forEach((e) => done.run(iso(nowMs), e.id)); continue; }
    const last = Date.parse(db.prepare('SELECT MAX(created_at) at FROM mail_outbox WHERE workspace_id = ? AND kind = ?').get(ws.id, kind).at) || 0;
    let groups;
    if (kind === 'lead') {
      const sent = db.prepare("SELECT COUNT(DISTINCT substr(dedupe, 1, instr(dedupe, ':p') - 1)) n FROM mail_outbox WHERE workspace_id = ? AND kind = 'lead' AND created_at > ?").get(ws.id, iso(nowMs - HOUR)).n;
      if (set.lead_mode === 'hour') { if (last > nowMs - HOUR) continue; groups = [fresh]; }
      else if (sent + fresh.length <= LIMITS.leadsAlone) groups = fresh.map((e) => [e]);
      else { if (last > nowMs - LIMITS.gather) continue; groups = [fresh]; }
    } else { if (last > nowMs - LIMITS.gather) continue; groups = [fresh]; }
    for (const group of groups) {
      const key = `${kind}:${group[0].id}-${group[group.length - 1].id}`;
      for (const p of to) {
        // Nobody is asked to approve a post they wrote.
        const items = group.map((e) => parse(e.data, {})).filter((x) => kind !== 'approval' || x.author !== p.user_id);
        if (items.length) enqueue(db, ws, p, kind, `${key}:p${p.id}`, frame(ctx, ws, set, p, kind, WRITE[kind](items, set)), nowMs);
      }
      group.forEach((e) => done.run(iso(nowMs), e.id));
    }
  }
}

/** The next moment the report is due after `fromMs`, on the clock of the chosen time zone. */
function nextReportAt(report, timeZone, fromMs) {
  const start = zonedToday(timeZone, new Date(fromMs));
  for (let i = 0; i < 70; i++) {
    const day = addDaysToIsoDate(start, i), weekday = new Date(`${day}T00:00:00Z`).getUTCDay() || 7;
    if (report.cadence === 'monthly' ? +day.slice(8) !== report.monthday : weekday !== report.weekday) continue;
    const at = localWallToUtcDate(day, report.time, timeZone);
    if (at && at.getTime() > fromMs) return at.toISOString();
  }
  return null;
}
function queueReport(db, ctx, ws, set, key, nowMs) {
  const people = peopleOf(db, ws, nowMs).filter((p) => mayGet(p, 'report'));
  if (!people.length) return { ids: [], reason: 'nobody' };
  const mail = reportMail(db, ws, set, set.report.cadence, new Date(nowMs));
  if (mail.empty) return { ids: [], reason: 'empty' };
  return { ids: people.map((p) => enqueue(db, ws, p, 'report', `${key}:p${p.id}`, reportFor(ctx, ws, set, p, mail), nowMs)).filter(Boolean), reason: '' };
}

/* ---------- sending ---------- */
/** Whose fault is it? The address (others go on), the mail account (all wait), or nobody knows. */
function verdict(err) {
  if (err.maybeSent) return 'unknown';
  if (['RCPT', 'DATA'].includes(err.smtpCommand)) return err.smtpCode >= 500 ? 'refused' : 'later';
  return 'account';
}
const WHY = {
  refused: 'Your mail server refused this address.', unknown: 'The connection broke while sending, so it may or may not have arrived. It is not sent again.',
  later: 'Your mail server asked to wait. It is tried again.', account: 'Your mail account did not take the mail. Check the SMTP keys on your server. It is tried again.',
  failed: 'It could not be sent after several tries.',
};
function claimNext(db, nowMs, ids) {
  return runImmediate(db, 'mail_claim', () => {
    // Left behind by a server that stopped while sending. It may have arrived, so it is not sent again.
    db.prepare("UPDATE mail_outbox SET state = 'unknown', error = ?, html = '', text = '', done_at = ? WHERE state = 'sending' AND claimed_at < ?").run(WHY.unknown, iso(nowMs), iso(nowMs - 10 * MINUTE));
    const row = db.prepare(`SELECT * FROM mail_outbox WHERE state = 'waiting' AND ${ids ? `id IN (${ids.map(() => '?').join(',')})` : "kind NOT IN ('test', 'confirm') AND next_at <= ?"} ORDER BY id LIMIT 1`).get(...(ids || [iso(nowMs)]));
    if (row) db.prepare("UPDATE mail_outbox SET state = 'sending', claimed_at = ?, tries = tries + 1 WHERE id = ?").run(iso(nowMs), row.id);
    return row || null;
  });
}
/** Sends what is due. With ids only those mails, once, for a person who is waiting for the answer. */
async function deliver(db, ctx, { ids = null } = {}) {
  const started = Date.now(), out = [], left = ids ? [...ids] : null;
  const close = (id, state, error = '') => db.prepare("UPDATE mail_outbox SET state = ?, error = ?, html = '', text = '', done_at = ? WHERE id = ?").run(state, error, iso(ctx.now()), id);
  const again = (id, error, at) => db.prepare("UPDATE mail_outbox SET state = 'waiting', error = ?, next_at = ? WHERE id = ?").run(error, iso(at), id);
  while (left ? left.length : out.length < LIMITS.tickMails && Date.now() - started < LIMITS.tickMs) {
    const row = claimNext(db, ctx.now(), left);
    if (!row) break;
    if (left) left.splice(left.indexOf(row.id), 1);
    const ws = db.prepare('SELECT * FROM workspaces WHERE id = ?').get(row.workspace_id), direct = row.kind === 'test' || row.kind === 'confirm';
    const person = ws && peopleOf(db, ws, ctx.now()).find((p) => p.id === row.person_id);
    // Asked again right before sending: somebody may have left the team or stopped the mails since.
    const allowed = person && person.email === row.email && (direct ? !person.removed && !stops(person, 'all')
      : row.dedupe.startsWith('old:') ? addressOk(person) : mayGet(person, row.kind));
    if (!allowed) { close(row.id, 'dropped', 'This address no longer gets these e-mails.'); out.push({ id: row.id, email: row.email, state: 'dropped' }); continue; }
    if (!direct && db.prepare("SELECT COUNT(*) n FROM mail_outbox WHERE email = ? AND state = 'sent' AND done_at > ?").get(row.email, iso(ctx.now() - HOUR)).n >= LIMITS.personHour) {
      db.prepare('UPDATE mail_outbox SET tries = tries - 1 WHERE id = ?').run(row.id);
      again(row.id, 'This address got many mails in the last hour. It is sent later.', ctx.now() + 15 * MINUTE); out.push({ id: row.id, email: row.email, state: 'later' }); continue;
    }
    const stopUrl = `${ctx.origin}/mail/stop/${person.stop_key}/${direct ? 'all' : row.kind}`;
    try {
      await ctx.mailer({ to: row.email, subject: row.subject, text: row.text, html: row.html, headers: {
        'Message-ID': `<omni-${row.id}-${person.stop_key.slice(0, 12)}@${new URL(ctx.origin).hostname}>`, 'Auto-Submitted': 'auto-generated',
        'List-Unsubscribe': `<${stopUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
      close(row.id, 'sent'); db.prepare('UPDATE mail_people SET refused = 0 WHERE id = ?').run(person.id);
      out.push({ id: row.id, email: row.email, state: 'sent' });
    } catch (err) {
      const why = verdict(err), tries = row.tries + 1;
      if (why === 'refused') db.prepare('UPDATE mail_people SET refused = refused + 1 WHERE id = ?').run(person.id);
      if (why === 'refused' || why === 'unknown') close(row.id, why, WHY[why]);
      else if (direct || tries > RETRY.length) close(row.id, 'failed', direct ? WHY[why].replace(' It is tried again.', '') : WHY.failed);
      else again(row.id, WHY[why], ctx.now() + RETRY[tries - 1]);
      out.push({ id: row.id, email: row.email, state: why === 'later' || why === 'account' ? (direct ? 'failed' : 'later') : why, error: WHY[why] });
      if (why === 'account') break; // the same account sends all of them, so the rest waits for the next round
    }
  }
  return out;
}

function context(env, { mailer, now, appUrl } = {}) {
  const clock = typeof now === 'function' ? () => { const v = now(); return v instanceof Date ? v.getTime() : Number(v) || Date.now(); } : () => Date.now();
  return { mailer: senderOf(env, mailer), given: typeof mailer === 'function' ? mailer : null, origin: publicOrigin(env), now: clock, appUrl: appUrl || webUrl(env.OMNI_APP_URL) || (env.OMNI_HOSTED_UI === '1' && publicOrigin(env) ? `${publicOrigin(env)}/OmniSocial/` : '') };
}

const working = new WeakSet();
/** One round, called by the scheduler every minute. Does nothing without a mail account. */
async function tick(db, { env = process.env, mailer, now } = {}) {
  const ctx = context(env, { mailer, now: now && (() => now) });
  if (!ctx.mailer || !ctx.origin || !hasTable(db, 'workspaces') || working.has(db)) return [];
  ensureTables(db);
  working.add(db);
  try {
    const nowMs = ctx.now();
    for (const { workspace_id: id } of db.prepare("SELECT workspace_id FROM mail_settings WHERE kinds != '{}' OR report_next_at IS NOT NULL").all()) {
      try {
        runImmediate(db, 'mail_round', () => {
          const ws = db.prepare('SELECT * FROM workspaces WHERE id = ?').get(id), set = settingsOf(db, ws);
          collect(db, ws, set, nowMs);
          compose(db, ctx, ws, set, nowMs);
          if (set.report_next_at && set.report_next_at <= iso(nowMs)) {
            const made = queueReport(db, ctx, ws, set, `report:${ws.id}:${set.report_next_at}`, nowMs);
            saveSettings(db, ws, { report_next_at: nextReportAt(set.report, set.time_zone, nowMs), report_last: { at: iso(nowMs), count: made.ids.length, reason: made.reason } }, nowMs);
          }
        });
      } catch (err) { console.error(`Mail round of workspace ${id} failed:`, err.message); }
    }
    runImmediate(db, 'mail_old', () => oldSchedules(db, ctx, { nowMs }));
    const sent = await deliver(db, ctx);
    const old = iso(nowMs - LIMITS.keepDays * DAY);
    db.prepare("DELETE FROM mail_events WHERE mailed_at IS NOT NULL AND mailed_at < ? AND NOT (kind = 'approval' AND instr(ref, ':') = 0) AND kind != 'login'").run(old);
    db.prepare('DELETE FROM mail_outbox WHERE done_at IS NOT NULL AND done_at < ?').run(old);
    db.prepare("DELETE FROM mail_outbox WHERE state = 'waiting' AND kind IN ('test', 'confirm') AND created_at < ?").run(iso(nowMs - DAY)); // nobody waits for these any more
    db.prepare('DELETE FROM mail_asks WHERE at < ?').run(iso(nowMs - 2 * DAY));
    return sent;
  } finally { working.delete(db); }
}

/* ---------- the older "Report email" schedules of the extra tools ---------- */
/** Their due reports go through the same outbox: only to an address that said yes, and once. */
function oldSchedules(db, ctx, { workspaceId = null, nowMs }) {
  if (!hasTable(db, 'complete_report_schedules')) return [];
  const { nextRun } = require('./complete-routes'), made = [];
  for (const row of db.prepare('SELECT * FROM complete_report_schedules WHERE enabled = 1 AND next_run_at <= ?').all(iso(nowMs))) {
    const ws = /^\d+$/.test(row.workspace_id || '') && db.prepare('SELECT * FROM workspaces WHERE id = ?').get(Number(row.workspace_id));
    if (!ws || (workspaceId && ws.id !== workspaceId)) continue;
    const data = parse(row.data, {}), next = nextRun(data, new Date(nowMs));
    db.prepare('UPDATE complete_report_schedules SET next_run_at = ?, data = ? WHERE id = ?').run(next, JSON.stringify({ ...data, nextRunAt: next }), row.id);
    // Numbers without a workspace are the owner's own, so only the owner can have them sent.
    const person = Number(data.userId) === ws.owner_id && addressIn(db, ws, row.email, nowMs);
    if (!person) { made.push({ scheduleId: row.id, email: row.email, ok: false, sent: false, code: 'address_not_confirmed', nextRunAt: next }); continue; }
    const set = settingsOf(db, ws), mail = reportMail(db, ws, set, data.cadence, new Date(nowMs));
    const id = mail.empty ? null : enqueue(db, ws, person, 'report', `old:${row.id}:${row.next_run_at}:p${person.id}`, reportFor(ctx, ws, set, person, mail), nowMs);
    made.push({ scheduleId: row.id, email: row.email, id, ok: Boolean(id), sent: false, code: id ? undefined : 'nothing_to_report', nextRunAt: next });
  }
  return made;
}
/** The person behind an address, if it may get the report. */
const addressIn = (db, ws, email, nowMs) => peopleOf(db, ws, nowMs).find((p) => p.email === cleanEmail(email) && addressOk(p)) || null;
/** May this person have the report of the workspace sent to this address? Gives the reason if not. */
function refuseReport(db, workspaceId, userId, email) {
  ensureTables(db);
  const ws = /^\d+$/.test(String(workspaceId)) && db.prepare('SELECT * FROM workspaces WHERE id = ?').get(Number(workspaceId));
  if (!ws || ws.owner_id !== userId) return { code: 'owner_only', message: 'Only the owner of this workspace can have its report sent.' };
  return addressIn(db, ws, email, Date.now()) ? null : { code: 'address_not_confirmed', message: 'This address has not confirmed yet. Add it in Settings, Notifications, By e-mail.' };
}
/** "Send what is due now" of the older route. */
async function dispatchOld(db, workspaceId, { env = process.env, mailer, now } = {}) {
  ensureTables(db);
  const ctx = context(env, { mailer, now });
  if (!ctx.mailer || !ctx.origin) return null;
  const made = runImmediate(db, 'mail_old', () => oldSchedules(db, ctx, { workspaceId, nowMs: ctx.now() })), ids = made.map((m) => m.id).filter(Boolean);
  const states = new Map((ids.length ? await deliver(db, ctx, { ids }) : []).map((r) => [r.id, r.state]));
  return made.map(({ id, ...m }) => (id ? { ...m, sent: states.get(id) === 'sent', ok: states.get(id) === 'sent', code: states.get(id) === 'sent' ? undefined : states.get(id) } : m));
}

module.exports = {
  KINDS, LIMITS, REPORT, STOP_NAMES, WHY, HOUR, DAY, ensureTables, account, context, publicOrigin, settingsOf, saveSettings, peopleOf, stops, mayGet,
  frame, enqueue, reportMail, queueReport, nextReportAt, deliver, tick, dispatchOld, refuseReport, cleanEmail, sha, token, iso,
};
