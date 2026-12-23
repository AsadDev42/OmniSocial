'use strict';

/* One store for everything a workspace keeps in the browser and /api/sync has no column for: contacts, sites, campaigns
   and so on. Each item is one JSON record. A browser asks for "everything after revision n" and sends its own changes
   together with the revision they are based on, so nobody writes over a change they have not seen.
   docs/SYNC.md explains the whole thing. */
const { rollbackIfActive } = require('./sqlite-transactions');

const RECORD_SYNC_SCHEMA = 1;

/* team: one copy for everybody in the workspace. own: private to one account, never shown to the team.
   read / write: the lowest role that may do it. A new kind needs one line here and one in sync-records.js of the app. */
const TEAM = { team: true, read: 'viewer', write: 'editor' };
const CHATS = { team: true, read: 'editor', write: 'editor' }; // customer chats: a viewer does not see them anywhere else either
const OWN = { team: false };
const KINDS = {
  'contact': TEAM, 'site': TEAM, 'site-block': TEAM, 'campaign': TEAM, 'ad-template': TEAM, 'competitor': TEAM, 'competitor-setup': TEAM, 'voice': TEAM, 'template': TEAM, 'idea': TEAM,
  'saved-reply': TEAM, 'signature': TEAM, 'person': TEAM, 'group': TEAM, 'look': TEAM, 'reviews': TEAM, 'short-link': TEAM, 'comment-post': TEAM, 'library-file': TEAM, 'file': TEAM, 'team-post-more': TEAM,
  'wa-chat': CHATS, 'wa-chat-note': CHATS, 'wa-reply': CHATS, 'wa-tools': CHATS, 'wa-rules': CHATS, 'wa-setup': CHATS,
  'post-more': OWN, 'brand-more': OWN, 'brand-draft': OWN, 'message-more': OWN, 'saved-set-more': OWN, 'link-more': OWN, 'account': OWN, 'team-work': OWN,
  'prefs': OWN, 'queue-times': OWN, 'time-zone': OWN, 'goal': OWN, 'topic': OWN, 'seen': OWN, 'assistant-chat': OWN,
};

const LIMITS = { push: 200, page: 500, pageBytes: 6e6, recordBytes: 2e6, records: 20000, bytes: 60e6, tombstones: 20000 };
const RANK = { viewer: 1, editor: 2, admin: 3, owner: 4 };

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS sync_clock (one INTEGER PRIMARY KEY CHECK (one = 1), rev INTEGER NOT NULL);
  INSERT OR IGNORE INTO sync_clock (one, rev) VALUES (1, 0);
  CREATE TABLE IF NOT EXISTS sync_records (
    space TEXT NOT NULL,
    kind TEXT NOT NULL,
    id TEXT NOT NULL,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    data TEXT,
    bytes INTEGER NOT NULL DEFAULT 0,
    rev INTEGER NOT NULL,
    edited_at INTEGER NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    deleted INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1)),
    PRIMARY KEY (space, kind, id),
    CHECK ((workspace_id IS NULL) <> (user_id IS NULL)),
    CHECK ((deleted = 1) = (data IS NULL))
  );
  CREATE INDEX IF NOT EXISTS sync_records_rev ON sync_records (space, rev);
  CREATE INDEX IF NOT EXISTS sync_records_workspace ON sync_records (workspace_id) WHERE workspace_id IS NOT NULL;
  CREATE INDEX IF NOT EXISTS sync_records_user ON sync_records (user_id) WHERE user_id IS NOT NULL;
`;

/* Passwords, tokens and keys never belong in synced data. A field with such a name, or text that has the shape of a
   known key, is refused, so a mistake in a page can not carry one to the server. */
const SECRET_NAME = /(?:token|secret|password|passwd|passcode|apikey|privatekey|accesskey|signingkey|encryptionkey|credentials?|cookie|authorization)$/;
const SECRET_VALUE = [
  /\bsk-[A-Za-z0-9_-]{20,}/, /\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}/, /\bEAA[A-Za-z0-9]{60,}/, /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/, /\bgh[opsur]_[A-Za-z0-9]{30,}/, /\bgithub_pat_[A-Za-z0-9_]{30,}/,
  /\bAIza[A-Za-z0-9_-]{35}/, /\bAKIA[A-Z0-9]{16}\b/, /\bya29\.[A-Za-z0-9_-]{20,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
];
function secretIn(value, depth = 0) {
  if (typeof value === 'string') return value.length >= 20 && SECRET_VALUE.some((re) => re.test(value)) ? 'text that looks like a key' : '';
  if (!value || typeof value !== 'object') return '';
  if (depth > 40) return 'too many levels';
  if (Array.isArray(value)) {
    for (const x of value) { const hit = secretIn(x, depth + 1); if (hit) return hit; }
    return '';
  }
  for (const [name, x] of Object.entries(value)) {
    if (typeof x === 'string' && x.trim() && SECRET_NAME.test(name.replace(/[^A-Za-z]/g, '').toLowerCase())) return name.slice(0, 60);
    const hit = secretIn(x, depth + 1); if (hit) return hit;
  }
  return '';
}

const goodId = (v) => typeof v === 'string' && v.length > 0 && v.length <= 300 && !/[\u0000-\u001F\u007F]/.test(v);
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const nowText = () => new Date().toISOString();

function registerSyncRecords(app, db, { requireAuth, strictId, unknownQuery, unknownBody, memberRole, rateLimit, tokenKey, limits = {} }) {
  const max = { ...LIMITS, ...limits };
  db.exec(SCHEMA);
  const PATH = '/api/workspaces/:id/records';
  const COLS = 'kind, id, data, rev, edited_at, updated_at, updated_by, deleted';
  const one = db.prepare(`SELECT ${COLS} FROM sync_records WHERE space = ? AND kind = ? AND id = ?`);
  const later = db.prepare(`SELECT ${COLS}, bytes FROM sync_records WHERE space IN (?, ?) AND rev > ? ORDER BY rev LIMIT ?`);
  const clock = db.prepare('SELECT rev FROM sync_clock WHERE one = 1');
  const tick = db.prepare('UPDATE sync_clock SET rev = rev + 1 WHERE one = 1');
  const total = db.prepare('SELECT COUNT(*) n, COALESCE(SUM(bytes), 0) b FROM sync_records WHERE space = ? AND deleted = 0');
  const write = db.prepare(`INSERT INTO sync_records (space, kind, id, workspace_id, user_id, data, bytes, rev, edited_at, updated_at, updated_by, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (space, kind, id) DO UPDATE SET data = excluded.data, bytes = excluded.bytes, rev = excluded.rev, edited_at = excluded.edited_at,
      updated_at = excluded.updated_at, updated_by = excluded.updated_by, deleted = excluded.deleted`);
  const trim = db.prepare(`DELETE FROM sync_records WHERE space = ? AND deleted = 1 AND rev <=
    (SELECT rev FROM sync_records WHERE space = ? AND deleted = 1 ORDER BY rev DESC LIMIT 1 OFFSET ?)`);
  const people = db.prepare(`SELECT u.id, u.name FROM users u JOIN workspace_members m ON m.user_id = u.id WHERE m.workspace_id = ? AND m.status = 'active'`);
  const personal = db.prepare('SELECT sync_version FROM users WHERE id = ?');

  /* The workspace has to be named in the address, and the person has to be in it. A stranger learns nothing about it. */
  const access = (req, res) => {
    const id = strictId(req.params.id), role = id && memberRole(db, id, req.userId);
    if (!role) { res.status(404).json({ error: 'Workspace not found.', code: 'workspace_not_found' }); return null; }
    return { id, role, team: `w${id}`, own: `u${req.userId}` };
  };
  const may = (role, need) => (RANK[role] || 0) >= RANK[need];
  const show = (row) => ({ kind: row.kind, id: row.id, rev: row.rev, deleted: !!row.deleted, data: row.deleted ? null : JSON.parse(row.data),
    edited_at: row.edited_at, updated_at: row.updated_at, by: row.updated_by });

  app.get(PATH, requireAuth, rateLimit('sync-records-read', limits.reads || 240, 60 * 1000, tokenKey), (req, res) => {
    if (unknownQuery(req, ['since', 'limit'])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' });
    const who = access(req, res); if (!who) return undefined;
    const num = (v, d) => (v === undefined ? d : /^\d{1,15}$/.test(String(v)) ? Number(v) : NaN);
    const since = num(req.query.since, 0), limit = num(req.query.limit, max.page);
    if (!Number.isSafeInteger(since) || !Number.isInteger(limit) || limit < 1 || limit > max.page) return res.status(400).json({ error: 'since and limit must be whole numbers' });
    const records = []; let next = since, bytes = 0, more = false, seen = 0;
    for (const row of later.iterate(who.team, who.own, since, limit + 1)) {
      if (seen === limit || (seen && bytes + row.bytes > max.pageBytes)) { more = true; break; }
      seen++; next = row.rev; bytes += row.bytes;
      const kind = KINDS[row.kind];
      if (kind && (!kind.team || may(who.role, kind.read))) records.push(show(row));
    }
    const team = people.all(who.id);
    res.set('Cache-Control', 'no-store');
    return res.json({ schema: RECORD_SYNC_SCHEMA, records, next: more ? next : Math.max(next, since), more, head: clock.get().rev, role: who.role, now: Date.now(),
      members: team.length, people: Object.fromEntries(team.map((u) => [u.id, u.name || ''])), sync_version: personal.get(req.userId)?.sync_version ?? 0 });
  });

  app.post(PATH, requireAuth, rateLimit('sync-records-write', limits.writes || 120, 60 * 1000, tokenKey), (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' });
    if (unknownBody(req.body, ['records']) || !Array.isArray(req.body?.records)) return res.status(400).json({ error: 'Send a list named records' });
    const who = access(req, res); if (!who) return undefined;
    const list = req.body.records;
    if (!list.length || list.length > max.push) return res.status(400).json({ error: `Send 1 to ${max.push} records at a time`, code: 'too_many_records' });
    const results = [], now = Date.now(), size = {};
    const answer = (r, x) => results.push({ kind: typeof r?.kind === 'string' ? r.kind.slice(0, 60) : '', id: typeof r?.id === 'string' ? r.id.slice(0, 300) : '', ...x });
    const refuse = (r, code, error, extra) => answer(r, { code, error, ...extra });
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const r of list) {
        if (!plain(r) || unknownBody(r, ['kind', 'id', 'base', 'data', 'deleted', 'edited_at'])) { refuse(r, 'invalid', 'This record has a field the server does not know'); continue; }
        const kind = typeof r.kind === 'string' && Object.hasOwn(KINDS, r.kind) ? KINDS[r.kind] : null;
        if (!kind) { refuse(r, 'unknown_kind', 'The server does not know this kind of record'); continue; }
        if (!goodId(r.id)) { refuse(r, 'invalid', 'The record has no usable id'); continue; }
        if (kind.team && !may(who.role, kind.write)) { refuse(r, 'read_only', 'Your role in this team can only read'); continue; }
        const base = r.base === undefined || r.base === null ? 0 : r.base;
        if (!Number.isSafeInteger(base) || base < 0) { refuse(r, 'invalid', 'base must be a revision number'); continue; }
        const gone = r.deleted === true;
        if (!gone && !plain(r.data)) { refuse(r, 'invalid', 'data must be an object'); continue; }
        const space = kind.team ? who.team : who.own, old = one.get(space, r.kind, r.id), text = gone ? null : JSON.stringify(r.data), bytes = gone ? 0 : Buffer.byteLength(text);
        /* The same content again, for example because the answer to the first try was lost */
        if (old && !!old.deleted === gone && (gone || old.data === text)) { answer(r, { ok: true, rev: old.rev }); continue; }
        if (!old && gone) { answer(r, { ok: true, rev: 0 }); continue; }
        if ((old ? old.rev : 0) !== base) {
          if (old) answer(r, { conflict: true, current: show(old) }); else answer(r, { conflict: true, current: null });
          continue;
        }
        if (bytes > max.recordBytes) { refuse(r, 'too_big', `One record can be up to ${Math.round(max.recordBytes / 1e6)} MB`); continue; }
        const secret = gone ? '' : secretIn(r.data);
        if (secret) { refuse(r, 'looks_secret', 'This looks like a password or an access key, so it was not saved', { field: secret }); continue; }
        size[space] ??= total.get(space);
        const was = old && !old.deleted ? Buffer.byteLength(old.data) : 0, count = size[space].n + (gone ? -1 : was ? 0 : 1), sum = size[space].b - was + bytes;
        if (!gone && (count > max.records || sum > max.bytes)) { refuse(r, 'full', 'This workspace has reached the most the server keeps'); continue; }
        size[space] = { n: count, b: sum };
        tick.run();
        const rev = clock.get().rev, edited = Number.isSafeInteger(r.edited_at) && r.edited_at > 0 ? Math.min(r.edited_at, now) : now;
        write.run(space, r.kind, r.id, kind.team ? who.id : null, kind.team ? null : req.userId, text, bytes, rev, edited, nowText(), req.userId, gone ? 1 : 0);
        answer(r, { ok: true, rev });
      }
      for (const space of [who.team, who.own]) trim.run(space, space, max.tombstones);
      db.exec('COMMIT');
    } catch (e) { rollbackIfActive(db); throw e; }
    return res.json({ results, now: Date.now(), role: who.role });
  });
}

/* For "Export my account": what this person keeps privately, and what their workspaces share with them. */
function exportSyncRecords(db, userId) {
  return db.prepare(`SELECT r.workspace_id, r.kind, r.id, r.data, r.updated_at, m.role FROM sync_records r
      LEFT JOIN workspace_members m ON m.workspace_id = r.workspace_id AND m.user_id = ? AND m.status = 'active'
      WHERE r.deleted = 0 AND (r.user_id = ? OR m.id IS NOT NULL) ORDER BY r.rev`).all(userId, userId)
    .filter((r) => KINDS[r.kind] && (!KINDS[r.kind].team || (RANK[r.role] || 0) >= RANK[KINDS[r.kind].read]))
    .map(({ role, data, ...r }) => ({ ...r, data: JSON.parse(data) }));
}

module.exports = { registerSyncRecords, exportSyncRecords, secretIn, KINDS, RECORD_SYNC_SCHEMA };
