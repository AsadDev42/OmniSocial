// SQLite database (Node built-in node:sqlite, koi native build nahi chahiye)
const { DatabaseSync } = require('node:sqlite');
const { rollbackIfActive } = require('./sqlite-transactions');
const fs = require('fs');
const path = require('path');

// Portable pure JS Unicode normalizers shared by local SQLite functions
// (omni_norm / omni_search) and shadow-column writers for Cloudflare D1,
// Turso LibSQL, and Neon Postgres (which do not support JS db.function).
function normalizeHandle(v) {
  // Cycle 22 (574) + Cycle 25 (663): '@ÄBC' aur 'äbc' (NFC) aik hi account
  return String(v ?? '').trim().replace(/^@+/, '').normalize('NFC').toLowerCase();
}

function normalizeSearchText(v) {
  // Cycle 26 (678) + Cycle 32 (811) + Cycle 33 (818) + Cycle 34 (840) + Cycle 35 (857):
  // fullwidth/circled/roman compatibility forms, combining marks, ligatures, final sigma, long s
  return String(v ?? '')
    .normalize('NFKD')
    .replace(/[\p{Mn}\p{Me}]/gu, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/ø/g, 'o')
    .replace(/[đð]/g, 'd')
    .replace(/ł/g, 'l')
    .replace(/þ/g, 'th')
    .replace(/ŋ/g, 'n')
    .replace(/ħ/g, 'h')
    .replace(/ŧ/g, 't')
    .replace(/ı/g, 'i')
    .replace(/ﬀ/g, 'ff')
    .replace(/ﬁ/g, 'fi')
    .replace(/ﬂ/g, 'fl')
    .replace(/ﬃ/g, 'ffi')
    .replace(/ﬄ/g, 'ffl')
    .replace(/[ﬅﬆ]/g, 'st')
    .replace(/ς/g, 'σ')
    .replace(/ſ/g, 's');
}

function buildSearchNorm(record, fields) {
  if (!record || typeof record !== 'object' || !Array.isArray(fields)) return '';
  const parts = [];
  for (const field of fields) {
    const norm = normalizeSearchText(record[field] ?? '').trim();
    if (norm) parts.push(norm);
  }
  return parts.join('\n');
}

// Declarative shadow-column & index blueprint for D1/Turso/Neon portability.
// Kept optional via ensureNormShadowColumns(db) so local SQLite SELECT * / sync
// contracts remain untouched until hosted SQL portability is enabled.
const SHADOW_NORM_SPEC = Object.freeze([
  Object.freeze({
    table: 'posts',
    handleColumns: Object.freeze([Object.freeze({ source: 'account', shadow: 'account_norm' })]),
    searchFields: Object.freeze(['text', 'platform', 'account', 'comment', 'media', 'date', 'time', 'status', 'post_type', 'timezone', 'history', 'variants']),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_posts_account_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_posts_account_norm ON posts(user_id, platform, account_norm)' }),
      Object.freeze({ name: 'idx_posts_search_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_posts_search_norm ON posts(user_id, search_norm)' }),
    ]),
  }),
  Object.freeze({
    table: 'accounts',
    handleColumns: Object.freeze([Object.freeze({ source: 'handle', shadow: 'handle_norm' })]),
    searchFields: Object.freeze(['platform', 'handle', 'note']),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_accounts_handle_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_accounts_handle_norm ON accounts(user_id, platform, handle_norm)' }),
      Object.freeze({ name: 'idx_accounts_search_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_accounts_search_norm ON accounts(user_id, search_norm)' }),
    ]),
  }),
  Object.freeze({
    table: 'outreach',
    handleColumns: Object.freeze([Object.freeze({ source: 'brand', shadow: 'brand_norm' })]),
    searchFields: Object.freeze(['brand', 'from_account', 'date', 'status', 'status_date', 'note', 'website_issue', 'reply', 'next_action']),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_outreach_brand_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_outreach_brand_norm ON outreach(user_id, brand_norm)' }),
      Object.freeze({ name: 'idx_outreach_search_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_outreach_search_norm ON outreach(user_id, search_norm)' }),
    ]),
  }),
  Object.freeze({
    table: 'stats',
    handleColumns: Object.freeze([Object.freeze({ source: 'account', shadow: 'account_norm' })]),
    searchFields: Object.freeze(['platform', 'date', 'account', 'source']),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_stats_account_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_stats_account_norm ON stats(user_id, platform, account_norm, date)' }),
      Object.freeze({ name: 'idx_stats_search_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_stats_search_norm ON stats(user_id, search_norm)' }),
    ]),
  }),
  Object.freeze({
    table: 'social_connections',
    handleColumns: Object.freeze([Object.freeze({ source: 'handle', shadow: 'handle_norm' })]),
    searchFields: Object.freeze([]),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_connections_handle_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_connections_handle_norm ON social_connections(workspace_id, platform, handle_norm)' }),
    ]),
  }),
  Object.freeze({
    table: 'library_items',
    handleColumns: Object.freeze([]),
    searchFields: Object.freeze(['kind', 'name', 'content']),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_library_search_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_library_search_norm ON library_items(user_id, search_norm)' }),
    ]),
  }),
  Object.freeze({
    table: 'bio_links',
    handleColumns: Object.freeze([]),
    searchFields: Object.freeze(['name', 'url']),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_bio_search_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_bio_search_norm ON bio_links(user_id, search_norm)' }),
    ]),
  }),
  Object.freeze({
    table: 'inbox_messages',
    handleColumns: Object.freeze([]),
    searchFields: Object.freeze(['sender', 'message', 'reply', 'platform', 'account', 'status', 'received_at']),
    indexes: Object.freeze([
      Object.freeze({ name: 'idx_inbox_search_norm', sql: 'CREATE INDEX IF NOT EXISTS idx_inbox_search_norm ON inbox_messages(user_id, search_norm)' }),
    ]),
  }),
]);

function openDb(file, options = {}) {
  const dbPath = file || process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'omnisocial.db');
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  // Cycle 22 (574): SQLite lower() sirf ASCII hai, '@ÄBC' aur 'äbc'
  // alag account ban jatay thay. Milan JS wala hai, har jagah aik.
  db.function('omni_norm', { deterministic: true }, normalizeHandle); // Cycle 25 (663): Ä ki dono shaklain aik account
  // Cycle 26 (678): search bhi Unicode par hai. SQLite LIKE sirf
  // ASCII case milata tha, 'äbc' se 'ÄBC' wali post milti hi nahi thi.
  // Cycle 32 (811), Cycle 33 (818), Cycle 34 (840), Cycle 35 (857)
  db.function('omni_search', { deterministic: true }, normalizeSearchText);
  try {
    // WAL initialization can itself need a lock (including recovery on Windows).
    // Install the existing wait policy before any lock-taking startup work.
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    migrate(db);
    ensureConnectionColumns(db);
    addLinkColumns(db);
    if (options && options.enableNormShadowColumns === true) {
      ensureNormShadowColumns(db);
    }
    return db;
  } catch (err) {
    try { db.close(); } catch { /* Preserve the original initialization error. */ }
    throw err;
  }
}

// Removing the last policy must not send held Personal posts via a surviving
// alias. Retain the old owner’s exact slot, not the account or any credential.
const protectPersonalSlots = `
  INSERT INTO retired_channel_slots(post_id, platform, account, date, time, timezone, cutoff)
  SELECT p.id,p.platform,omni_norm(p.account),p.date,p.time,p.timezone,
    MAX(CASE WHEN q.paused=1 THEN '9999-12-31 23:59' ELSE q.resume_after END)
  FROM posts p JOIN social_connections c ON c.workspace_id=OLD.id AND c.platform=p.platform
    AND (p.account='' OR omni_norm(c.handle)=omni_norm(p.account))
  JOIN channel_publishing q ON q.connection_id=c.id
  WHERE p.user_id=OLD.owner_id AND p.workspace_id IS NULL AND p.status='ready'
    AND (q.paused=1 OR q.resume_after IS NOT NULL)
  GROUP BY p.id
  ON CONFLICT DO UPDATE SET cutoff=MAX(cutoff,excluded.cutoff);`;

const protectPersonalSlotsScoped = `
  INSERT INTO retired_channel_slots(post_id, platform, account, date, time, timezone, cutoff)
  SELECT p.id,p.platform,omni_norm(p.account),p.date,p.time,p.timezone,
    MAX(CASE WHEN q.paused=1 THEN '9999-12-31 23:59' ELSE q.resume_after END)
  FROM posts p JOIN social_connections c ON c.workspace_id=OLD.id AND c.platform=p.platform
    AND c.connected_by=OLD.owner_id
    AND (p.account='' OR omni_norm(c.handle)=omni_norm(p.account))
  JOIN channel_publishing q ON q.connection_id=c.id
  WHERE p.user_id=OLD.owner_id AND p.workspace_id IS NULL AND p.status='ready'
    AND (q.paused=1 OR q.resume_after IS NOT NULL)
  GROUP BY p.id
  ON CONFLICT DO UPDATE SET cutoff=MAX(cutoff,excluded.cutoff);`;

// Schema migrations: PRAGMA user_version se version track hota hai
const { REQUIRED_APPROVAL_MIGRATION } = require('./team-review-policy');
const MIGRATIONS = [
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL DEFAULT '',
    text TEXT NOT NULL DEFAULT '',
    comment TEXT NOT NULL DEFAULT '',
    media TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL DEFAULT '',
    time TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','ready','posted')),
    recycle INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    handle TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    connected INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (user_id, platform, handle)
  );
  CREATE TABLE outreach (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    brand TEXT NOT NULL,
    from_account TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','followup','replied')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date TEXT NOT NULL DEFAULT '',
    platform TEXT NOT NULL DEFAULT '',
    followers INTEGER NOT NULL DEFAULT 0,
    reach INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE library_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL DEFAULT 'hashtag' CHECK (kind IN ('hashtag','prompt','template','note')),
    name TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE bio_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE publish_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    due_at TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','published','copy_paste','failed')),
    detail TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    processed_at TEXT
  );
  CREATE INDEX idx_posts_user ON posts(user_id, status, date);
  CREATE INDEX idx_queue_due ON publish_queue(state, due_at);
  `,
  `
  CREATE TABLE workspaces (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE workspace_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner','admin','editor','viewer')),
    status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','active')),
    invite_token_hash TEXT,
    invited_by INTEGER REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    accepted_at TEXT,
    UNIQUE (workspace_id, email)
  );
  CREATE TABLE social_connections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    connected_by INTEGER REFERENCES users(id),
    provider TEXT NOT NULL DEFAULT 'bulkpublish',
    platform TEXT NOT NULL,
    handle TEXT NOT NULL DEFAULT '',
    external_account_id TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','connected','reconnect_needed','disconnected')),
    access_token_enc TEXT,
    refresh_token_enc TEXT,
    token_expires_at TEXT,
    scopes TEXT NOT NULL DEFAULT '',
    state_hash TEXT,
    connected_at TEXT,
    last_checked_at TEXT,
    last_refreshed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (workspace_id, platform, handle)
  );
  CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    actor_user_id INTEGER REFERENCES users(id),
    action TEXT NOT NULL,
    target TEXT NOT NULL DEFAULT '',
    detail TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  ALTER TABLE posts ADD COLUMN workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL;
  ALTER TABLE posts ADD COLUMN author_id INTEGER REFERENCES users(id);
  ALTER TABLE posts ADD COLUMN approved_by INTEGER REFERENCES users(id);
  CREATE INDEX idx_members_user ON workspace_members(user_id, status);
  CREATE INDEX idx_connections_ws ON social_connections(workspace_id, status);
  CREATE INDEX idx_audit_ws ON audit_log(workspace_id, id);
  CREATE INDEX idx_posts_ws ON posts(workspace_id, status);
  `,
  `
  ALTER TABLE stats ADD COLUMN engagement INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE stats ADD COLUMN posts_count INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE stats ADD COLUMN source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual','mcp','bulkpublish','upload-post','postfast','api'));
  CREATE INDEX idx_stats_user_platform_date ON stats(user_id, platform, date);
  `,
  // Cycle 2: sync contract (issues 62, 63) — outreach ke saaray status,
  // status tareekhein/history, post order, library/bio sort.
  // Outreach table dobara banti hai kyun ke SQLite CHECK badalna nahi deta.
  `
  ALTER TABLE posts ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE library_items ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE outreach_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    brand TEXT NOT NULL,
    from_account TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'sent'
      CHECK (status IN ('sent','followup','followup2','replied','closed')),
    status_date TEXT NOT NULL DEFAULT '',
    status_dates TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  INSERT INTO outreach_new (id, user_id, brand, from_account, date, status, created_at)
    SELECT id, user_id, brand, from_account, date, status, created_at FROM outreach;
  DROP TABLE outreach;
  ALTER TABLE outreach_new RENAME TO outreach;
  CREATE INDEX idx_outreach_user_status ON outreach(user_id, status, date);
  CREATE INDEX idx_bio_user_sort ON bio_links(user_id, sort, id);
  CREATE INDEX idx_library_user_sort ON library_items(user_id, sort, id);
  CREATE INDEX idx_posts_user_order ON posts(user_id, sort_order, id);
  `,
  // Cycle 3: post ka chuna hua account (49/52), invite/state expiry (75/89),
  // analytics duplicate rok (157) aur indexes (78).
  `
  ALTER TABLE posts ADD COLUMN account TEXT NOT NULL DEFAULT '';
  ALTER TABLE workspace_members ADD COLUMN invite_expires_at TEXT;
  ALTER TABLE social_connections ADD COLUMN state_expires_at TEXT;
  DELETE FROM stats WHERE platform != '' AND date != '' AND id NOT IN (
    SELECT MAX(id) FROM stats WHERE platform != '' AND date != ''
    GROUP BY user_id, platform, date);
  CREATE UNIQUE INDEX idx_stats_user_platform_date_unique
    ON stats(user_id, platform, date) WHERE platform != '' AND date != '';
  CREATE INDEX idx_outreach_user_brand ON outreach(user_id, brand);
  CREATE INDEX idx_stats_user_date ON stats(user_id, date);
  CREATE INDEX idx_bio_user ON bio_links(user_id);
  CREATE INDEX idx_connections_platform_handle
    ON social_connections(workspace_id, platform, handle, status);
  `,
  // Cycle 4 (78): har table mein updated_at + trigger, taake har update par
  // waqt khud badlay (audit_log jaan boojh kar bahar hai, wo record hai).
  `
  ALTER TABLE users ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE users SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE accounts ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE accounts SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE outreach ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE outreach SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE stats ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE stats SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE library_items ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE library_items SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE bio_links ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE bio_links SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE publish_queue ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE publish_queue SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE workspaces ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE workspaces SET updated_at = created_at WHERE updated_at = '';
  ALTER TABLE workspace_members ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
  UPDATE workspace_members SET updated_at = created_at WHERE updated_at = '';
  CREATE TRIGGER trg_users_updated AFTER UPDATE ON users FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE users SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_posts_updated AFTER UPDATE ON posts FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE posts SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_accounts_updated AFTER UPDATE ON accounts FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE accounts SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_outreach_updated AFTER UPDATE ON outreach FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE outreach SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_stats_updated AFTER UPDATE ON stats FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE stats SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_library_updated AFTER UPDATE ON library_items FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE library_items SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_bio_updated AFTER UPDATE ON bio_links FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE bio_links SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_queue_updated AFTER UPDATE ON publish_queue FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE publish_queue SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_workspaces_updated AFTER UPDATE ON workspaces FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE workspaces SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_members_updated AFTER UPDATE ON workspace_members FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE workspace_members SET updated_at = datetime('now') WHERE id = NEW.id; END;
  CREATE TRIGGER trg_connections_updated AFTER UPDATE ON social_connections FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE social_connections SET updated_at = datetime('now') WHERE id = NEW.id; END;
  `,
  // Cycle 5 (80): rate limit ka hisaab database mein, restart par nahi urta
  `
  CREATE TABLE rate_limits (
    key TEXT NOT NULL,
    ts INTEGER NOT NULL
  );
  CREATE INDEX idx_rate_limits_key_ts ON rate_limits(key, ts);
  `,
  // Cycle 6: token band karna (74/199), outreach note/masla/jawab (56),
  // analytics account wise (57), post history + platform variants (149/150)
  `
  ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE outreach ADD COLUMN note TEXT NOT NULL DEFAULT '';
  ALTER TABLE outreach ADD COLUMN website_issue TEXT NOT NULL DEFAULT '';
  ALTER TABLE outreach ADD COLUMN reply TEXT NOT NULL DEFAULT '';
  ALTER TABLE outreach ADD COLUMN next_action TEXT NOT NULL DEFAULT '';
  ALTER TABLE stats ADD COLUMN account TEXT NOT NULL DEFAULT '';
  ALTER TABLE posts ADD COLUMN history TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE posts ADD COLUMN variants TEXT NOT NULL DEFAULT '{}';
  `,
  // Cycle 7: password reset + email verify (74), post results (141),
  // unified inbox (140), client share links (142), analytics account-wise
  // duplicate rok (215: pehle unique index account ko nahi dekhta tha, is
  // liye 4 Instagram accounts ka aik hi din ka record aik doosray ko kha
  // jata tha), scheduler claim ki unique rok (218).
  `
  ALTER TABLE users ADD COLUMN email_verified_at TEXT;
  ALTER TABLE users ADD COLUMN verify_token_hash TEXT;
  ALTER TABLE users ADD COLUMN verify_expires_at TEXT;
  ALTER TABLE users ADD COLUMN reset_token_hash TEXT;
  ALTER TABLE users ADD COLUMN reset_expires_at TEXT;
  ALTER TABLE posts ADD COLUMN result_reach INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE posts ADD COLUMN result_saves INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE posts ADD COLUMN result_clicks INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE inbox_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL DEFAULT '',
    account TEXT NOT NULL DEFAULT '',
    sender TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL DEFAULT '',
    reply TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','replied','closed')),
    received_at TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_inbox_user_status ON inbox_messages(user_id, status, id);
  CREATE TABLE share_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE share_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    share_id INTEGER NOT NULL REFERENCES share_links(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    decision TEXT NOT NULL DEFAULT 'comment' CHECK (decision IN ('comment','approve','changes')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_share_post ON share_links(post_id, id);
  CREATE INDEX idx_share_comments ON share_comments(share_id, id);
  DELETE FROM stats WHERE platform != '' AND date != '' AND id NOT IN (
    SELECT MAX(id) FROM stats WHERE platform != '' AND date != ''
    GROUP BY user_id, platform, account, date);
  DROP INDEX IF EXISTS idx_stats_user_platform_date_unique;
  CREATE UNIQUE INDEX idx_stats_user_platform_account_date_unique
    ON stats(user_id, platform, account, date) WHERE platform != '' AND date != '';
  DELETE FROM publish_queue WHERE state = 'queued' AND id NOT IN (
    SELECT MAX(id) FROM publish_queue WHERE state = 'queued' GROUP BY post_id);
  CREATE UNIQUE INDEX idx_queue_one_queued_per_post
    ON publish_queue(post_id) WHERE state = 'queued';
  `,
  // 100-user test: do device sync conflict pakarne ke liye har user ka
  // sync_version. Push par base_version purana ho to 409, data nahi urta.
  `
  ALTER TABLE users ADD COLUMN sync_version INTEGER NOT NULL DEFAULT 0;
  `,
  // Cycle 11 (306): updated_at second tak tha. Copy-paste ke usi second
  // mein edit ho to waqt barabar rehta tha aur post dobara line mein
  // nahi ati thi. Ab millisecond tak ka waqt likhta hai.
  `
  DROP TRIGGER IF EXISTS trg_users_updated;
  CREATE TRIGGER trg_users_updated AFTER UPDATE ON users FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE users SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_posts_updated;
  CREATE TRIGGER trg_posts_updated AFTER UPDATE ON posts FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE posts SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_accounts_updated;
  CREATE TRIGGER trg_accounts_updated AFTER UPDATE ON accounts FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE accounts SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_outreach_updated;
  CREATE TRIGGER trg_outreach_updated AFTER UPDATE ON outreach FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE outreach SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_stats_updated;
  CREATE TRIGGER trg_stats_updated AFTER UPDATE ON stats FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE stats SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_library_updated;
  CREATE TRIGGER trg_library_updated AFTER UPDATE ON library_items FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE library_items SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_bio_updated;
  CREATE TRIGGER trg_bio_updated AFTER UPDATE ON bio_links FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE bio_links SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_queue_updated;
  CREATE TRIGGER trg_queue_updated AFTER UPDATE ON publish_queue FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE publish_queue SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_workspaces_updated;
  CREATE TRIGGER trg_workspaces_updated AFTER UPDATE ON workspaces FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE workspaces SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_members_updated;
  CREATE TRIGGER trg_members_updated AFTER UPDATE ON workspace_members FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE workspace_members SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  DROP TRIGGER IF EXISTS trg_connections_updated;
  CREATE TRIGGER trg_connections_updated AFTER UPDATE ON social_connections FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE social_connections SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id; END;
  `,
  // Real-world: double click ya slow internet par retry se duplicate
  // record na bane. Client Idempotency-Key bhejta hai, server pehchan
  // yaad rakhta hai aur dobara wahi record wapis kar deta hai.
  `
  CREATE TABLE idempotency_keys (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resource TEXT NOT NULL,
    key TEXT NOT NULL,
    record_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, resource, key)
  );
  `,
  // Cycle 12 (323): Idempotency-Key ke saath asal body ka fingerprint
  // bhi yaad rehta hai. Wahi key alag body par aye to purana record
  // chup chaap wapis nahi ata, saaf 409 ata hai.
  `
  ALTER TABLE idempotency_keys ADD COLUMN fingerprint TEXT NOT NULL DEFAULT '';
  `,
  // Cycle 15 (399): post ki qism aur schedule timezone asal column
  // hain. Pehle tool ye bhejta tha, backend field pehchanta hi nahi
  // tha is liye sync girta tha aur reload par dono ghayab ho jatay thay.
  `
  ALTER TABLE posts ADD COLUMN post_type TEXT NOT NULL DEFAULT 'post';
  ALTER TABLE posts ADD COLUMN timezone TEXT NOT NULL DEFAULT 'Asia/Karachi';
  `,
  // Cycle 17 (456): media link apni kind hai, 'Media:' naam wala note
  // pull par media nahi ban jata
  `
  CREATE TABLE library_items_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL DEFAULT 'hashtag'
      CHECK (kind IN ('hashtag','prompt','template','note','media')),
    name TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    sort INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT ''
  );
  INSERT INTO library_items_new (id, user_id, kind, name, content, created_at, sort, updated_at)
    SELECT id, user_id, kind, name, content, created_at, sort, updated_at FROM library_items;
  DROP TABLE library_items;
  ALTER TABLE library_items_new RENAME TO library_items;
  CREATE INDEX idx_library_user_sort ON library_items(user_id, sort, id);
  CREATE TRIGGER trg_library_updated AFTER UPDATE ON library_items FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE library_items SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
    WHERE id = NEW.id; END;
  `,
  `
  ALTER TABLE share_links ADD COLUMN feedback_only INTEGER NOT NULL DEFAULT 0
    CHECK (feedback_only IN (0, 1));
  `,
  `
  ALTER TABLE workspace_members ADD COLUMN invite_revision TEXT;
  `,
  `
  ALTER TABLE posts ADD COLUMN assignee_member_id INTEGER REFERENCES workspace_members(id) ON DELETE SET NULL;
  CREATE INDEX posts_assigned_member_idx ON posts(assignee_member_id) WHERE assignee_member_id IS NOT NULL;
  CREATE TRIGGER workspace_assignee_no_viewers AFTER UPDATE OF role,status,workspace_id ON workspace_members
  WHEN NEW.role='viewer' OR NEW.status<>'active' OR NEW.workspace_id<>OLD.workspace_id
  BEGIN
    UPDATE posts SET assignee_member_id=NULL WHERE assignee_member_id=OLD.id;
  END;
  `,
  `
  CREATE TABLE outreach_opt_outs (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    brand_key TEXT NOT NULL,
    brand TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY(user_id,brand_key)
  );
  `,
  `
  ALTER TABLE inbox_messages ADD COLUMN message_type TEXT NOT NULL DEFAULT 'unknown';
  ALTER TABLE inbox_messages ADD COLUMN reply_confirmed INTEGER NOT NULL DEFAULT 0;
  `,
  `
  CREATE TABLE stats_nullable (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date TEXT NOT NULL DEFAULT '',
    platform TEXT NOT NULL DEFAULT '',
    followers INTEGER NOT NULL DEFAULT 0,
    reach INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    engagement INTEGER,
    posts_count INTEGER,
    source TEXT NOT NULL DEFAULT 'manual'
      CHECK (source IN ('manual','mcp','bulkpublish','upload-post','postfast','api')),
    updated_at TEXT NOT NULL DEFAULT '',
    account TEXT NOT NULL DEFAULT ''
  );
  INSERT INTO stats_nullable SELECT id,user_id,date,platform,followers,reach,created_at,
    engagement,posts_count,source,updated_at,account FROM stats;
  DROP TABLE stats;
  ALTER TABLE stats_nullable RENAME TO stats;
  CREATE INDEX idx_stats_user_platform_date ON stats(user_id,platform,date);
  CREATE INDEX idx_stats_user_date ON stats(user_id,date);
  CREATE UNIQUE INDEX idx_stats_user_platform_account_date_unique
    ON stats(user_id,platform,account,date) WHERE platform <> '' AND date <> '';
  CREATE TRIGGER trg_stats_updated AFTER UPDATE ON stats FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE stats SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id;
    END;
  `,
  `
  CREATE TABLE post_carousel_references (
    post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
    manifest_version INTEGER NOT NULL DEFAULT 1 CHECK (manifest_version = 1),
    revision INTEGER NOT NULL CHECK (revision BETWEEN 1 AND 2147483647),
    references_json TEXT NOT NULL
      CHECK (length(references_json) <= 16000 AND json_valid(references_json)
        AND json_type(references_json) = 'array'
        AND (json_array_length(references_json) = 0 OR json_array_length(references_json) BETWEEN 2 AND 10))
  );
  CREATE TRIGGER keep_carousel_references_with_draft BEFORE UPDATE
    OF workspace_id, status, post_type, media, platform, account ON posts
    WHEN EXISTS (SELECT 1 FROM post_carousel_references WHERE post_id = OLD.id AND references_json <> '[]')
      AND (NEW.workspace_id IS NOT OLD.workspace_id
        OR NEW.status NOT IN ('draft', 'review')
        OR NEW.post_type IS NOT OLD.post_type OR NEW.media IS NOT OLD.media
        OR NEW.platform IS NOT OLD.platform OR NEW.account IS NOT OLD.account)
  BEGIN
    SELECT RAISE(ABORT, 'omni_carousel_reference_conflict');
  END;
  `,
  `
  CREATE TABLE post_carousel_originals (
    post_id INTEGER NOT NULL REFERENCES post_carousel_references(post_id) ON DELETE CASCADE,
    item_id TEXT NOT NULL CHECK (length(item_id) BETWEEN 1 AND 64),
    content_type TEXT NOT NULL CHECK (content_type IN ('image/png', 'image/jpeg')),
    bytes BLOB NOT NULL CHECK (typeof(bytes) = 'blob' AND length(bytes) BETWEEN 1 AND 524288),
    PRIMARY KEY (post_id, item_id)
  );
  `,
  `
  ALTER TABLE share_links ADD COLUMN review_binding TEXT
    CHECK (review_binding IS NULL OR length(review_binding) = 64);
  `,
  `
  CREATE TABLE IF NOT EXISTS channel_publishing (
    connection_id INTEGER PRIMARY KEY REFERENCES social_connections(id) ON DELETE CASCADE,
    paused INTEGER NOT NULL DEFAULT 0 CHECK(paused IN (0,1)),
    revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
    resume_after TEXT
  );
  CREATE TABLE IF NOT EXISTS retired_channel_slots (
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    platform TEXT NOT NULL, account TEXT NOT NULL,
    date TEXT NOT NULL, time TEXT NOT NULL, timezone TEXT NOT NULL, cutoff TEXT NOT NULL,
    PRIMARY KEY(post_id,platform,account,date,time,timezone)
  );
  CREATE TRIGGER IF NOT EXISTS channel_workspace_removed BEFORE DELETE ON workspaces
  BEGIN
    ${protectPersonalSlots}
  END;
  CREATE TRIGGER IF NOT EXISTS channel_workspace_transferred BEFORE UPDATE OF owner_id ON workspaces
    WHEN OLD.owner_id <> NEW.owner_id
  BEGIN
    ${protectPersonalSlots}
    UPDATE channel_publishing SET revision=revision+1
      WHERE connection_id IN (SELECT id FROM social_connections WHERE workspace_id=OLD.id);
  END;
  -- Reauthorizing invalidates an open confirmation without ever lifting a pause.
  CREATE TRIGGER IF NOT EXISTS channel_publishing_reauthorized AFTER UPDATE OF
    status, provider, external_account_id, connected_at, handle, platform ON social_connections
    WHEN OLD.status IS NOT NEW.status OR OLD.provider IS NOT NEW.provider
      OR OLD.external_account_id IS NOT NEW.external_account_id OR OLD.handle IS NOT NEW.handle
      OR OLD.platform IS NOT NEW.platform OR NEW.connected_at IS NOT OLD.connected_at
  BEGIN
    INSERT INTO channel_publishing (connection_id,revision) VALUES (NEW.id,1)
      ON CONFLICT(connection_id) DO UPDATE SET revision = revision + 1;
  END;
  `,
  `
  CREATE TABLE whatsapp_team_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    origin TEXT NOT NULL,
    installation TEXT NOT NULL,
    conversation_id TEXT NOT NULL,
    author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    request_id TEXT NOT NULL,
    text TEXT,
    created_at TEXT NOT NULL,
    removed_at TEXT,
    CHECK ((removed_at IS NULL AND text IS NOT NULL AND length(text) BETWEEN 1 AND 1000)
      OR (removed_at IS NOT NULL AND text IS NULL)),
    UNIQUE (workspace_id, origin, installation, conversation_id, author_id, request_id)
  );
  CREATE INDEX idx_whatsapp_team_notes_live ON whatsapp_team_notes
    (workspace_id, origin, installation, conversation_id, id) WHERE removed_at IS NULL;
  `,
  `
  ALTER TABLE posts ADD COLUMN youtube_title TEXT CHECK (
    youtube_title IS NULL OR (
      typeof(youtube_title) = 'text' AND length(youtube_title) BETWEEN 1 AND 100
      AND platform = 'YouTube' AND post_type IN ('video','reel') AND workspace_id IS NULL
      AND instr(youtube_title, '<') = 0 AND instr(youtube_title, '>') = 0
      AND instr(youtube_title, char(0)) = 0 AND instr(youtube_title, char(10)) = 0
      AND instr(youtube_title, char(13)) = 0
    )
  );
  `,
  `
  ALTER TABLE posts ADD COLUMN recycle_until TEXT NOT NULL DEFAULT '' CHECK (
    recycle_until = '' OR (length(recycle_until) = 10 AND recycle IN (7,14,30))
  );
  `,
  `
  ALTER TABLE share_links ADD COLUMN review_scope TEXT
    CHECK (review_scope IS NULL OR
      ((review_scope GLOB 'w:[1-9]*' OR review_scope GLOB 'p:[1-9]*')
       AND length(review_scope) BETWEEN 3 AND 17
       AND substr(review_scope, 3) NOT GLOB '*[^0-9]*'));
  CREATE INDEX idx_share_links_review_scope ON share_links(review_scope, id);
  `,
  `
  CREATE TABLE IF NOT EXISTS test_checkout (
    workspace INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ref TEXT NOT NULL UNIQUE,
    session TEXT,
    plan TEXT NOT NULL,
    period TEXT NOT NULL,
    channels INTEGER NOT NULL,
    PRIMARY KEY(workspace, owner)
  );
  CREATE TABLE IF NOT EXISTS whatsapp_thread_meta (
    workspace_id INTEGER NOT NULL,
    conversation_id TEXT NOT NULL,
    assignee TEXT NOT NULL DEFAULT '',
    assignee_member_id INTEGER,
    human_takeover INTEGER NOT NULL DEFAULT 0,
    updated_by INTEGER,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (workspace_id, conversation_id)
  );
  DROP TRIGGER IF EXISTS channel_workspace_removed;
  CREATE TRIGGER channel_workspace_removed BEFORE DELETE ON workspaces
  BEGIN
    ${protectPersonalSlotsScoped}
  END;
  DROP TRIGGER IF EXISTS channel_workspace_transferred;
  CREATE TRIGGER channel_workspace_transferred BEFORE UPDATE OF owner_id ON workspaces
    WHEN OLD.owner_id <> NEW.owner_id
  BEGIN
    ${protectPersonalSlotsScoped}
    UPDATE channel_publishing SET revision=revision+1
      WHERE connection_id IN (SELECT id FROM social_connections WHERE workspace_id=OLD.id);
  END;
  `,
  // Phase 0: additive post metadata, attribution, threads, alt texts, and group ID
  `
  ALTER TABLE posts ADD COLUMN platform_meta TEXT NOT NULL DEFAULT '{}';
  ALTER TABLE posts ADD COLUMN creation_method TEXT NOT NULL DEFAULT 'ui';
  ALTER TABLE posts ADD COLUMN thread_items TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE posts ADD COLUMN alt_texts TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE posts ADD COLUMN post_group_id TEXT;
  `,
  // Phase 1: ADR-001 durable WAL leasing job store, composer/agency tables, and additive columns
  `
  CREATE TABLE IF NOT EXISTS workflow_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_type TEXT NOT NULL,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    channel_key TEXT NOT NULL DEFAULT '',
    run_at_utc TEXT NOT NULL,
    lease_owner TEXT,
    lease_until TEXT,
    attempt INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    idempotency_key TEXT UNIQUE,
    state TEXT NOT NULL DEFAULT 'pending'
      CHECK (state IN ('pending','leased','completed','failed','verify_hold','dead_letter','cancelled')),
    verify_hold INTEGER NOT NULL DEFAULT 0 CHECK (verify_hold IN (0, 1)),
    payload_json TEXT NOT NULL DEFAULT '{}',
    result_json TEXT,
    last_error TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_workflow_jobs_due ON workflow_jobs(state, run_at_utc, id);
  CREATE INDEX IF NOT EXISTS idx_workflow_jobs_lease ON workflow_jobs(state, lease_until);
  CREATE INDEX IF NOT EXISTS idx_workflow_jobs_ws ON workflow_jobs(workspace_id, state, id);
  CREATE INDEX IF NOT EXISTS idx_workflow_jobs_channel ON workflow_jobs(channel_key, state, run_at_utc);

  CREATE TABLE IF NOT EXISTS workflow_dead_letters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_job_id INTEGER,
    job_type TEXT NOT NULL,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    channel_key TEXT NOT NULL DEFAULT '',
    idempotency_key TEXT,
    attempt INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 0,
    payload_json TEXT NOT NULL DEFAULT '{}',
    last_error TEXT NOT NULL DEFAULT '',
    failed_at_utc TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_workflow_dlq_ws ON workflow_dead_letters(workspace_id, id DESC);

  CREATE TABLE IF NOT EXISTS channel_rate_locks (
    channel_key TEXT PRIMARY KEY,
    lock_until_utc TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#6938dc',
    notes TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    UNIQUE (workspace_id, name)
  );
  CREATE INDEX IF NOT EXISTS idx_customers_ws ON customers(workspace_id, id);

  CREATE TABLE IF NOT EXISTS channel_sets (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    channels_json TEXT NOT NULL DEFAULT '[]',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_channel_sets_ws ON channel_sets(workspace_id, id);

  CREATE TABLE IF NOT EXISTS signatures (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    auto_add INTEGER NOT NULL DEFAULT 0 CHECK (auto_add IN (0, 1)),
    is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_signatures_ws ON signatures(workspace_id, id);

  CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#6938dc',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    UNIQUE (workspace_id, name)
  );
  CREATE INDEX IF NOT EXISTS idx_tags_ws ON tags(workspace_id, id);

  CREATE TABLE IF NOT EXISTS post_tags (
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    PRIMARY KEY (post_id, tag_id)
  );
  CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON post_tags(tag_id, post_id);

  CREATE TABLE IF NOT EXISTS channel_time_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    channel_key TEXT NOT NULL,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    time_hhmm TEXT NOT NULL,
    timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    UNIQUE (workspace_id, channel_key, day_of_week, time_hhmm)
  );
  CREATE INDEX IF NOT EXISTS idx_channel_time_slots_ws ON channel_time_slots(workspace_id, channel_key, day_of_week, time_hhmm);

  CREATE TABLE IF NOT EXISTS post_inline_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    share_id INTEGER NOT NULL REFERENCES share_links(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    parent_comment_id INTEGER REFERENCES post_inline_comments(id) ON DELETE CASCADE,
    anchor_start INTEGER NOT NULL CHECK (anchor_start >= 0),
    anchor_end INTEGER NOT NULL CHECK (anchor_end >= anchor_start),
    quote_text TEXT NOT NULL DEFAULT '',
    author_name TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    resolved INTEGER NOT NULL DEFAULT 0 CHECK (resolved IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_post_inline_comments_share ON post_inline_comments(share_id, id);
  CREATE INDEX IF NOT EXISTS idx_post_inline_comments_post ON post_inline_comments(post_id, id);

  ALTER TABLE social_connections ADD COLUMN custom_name TEXT;
  ALTER TABLE social_connections ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE social_connections ADD COLUMN customer_id TEXT;
  ALTER TABLE social_connections ADD COLUMN extra_settings TEXT NOT NULL DEFAULT '{}';
  ALTER TABLE social_connections ADD COLUMN bot_profile_json TEXT;

  ALTER TABLE posts ADD COLUMN signature_id TEXT;
  ALTER TABLE posts ADD COLUMN customer_id TEXT;
  ALTER TABLE posts ADD COLUMN release_id TEXT;
  ALTER TABLE posts ADD COLUMN automation_id TEXT;
  ALTER TABLE posts ADD COLUMN repeat_every_days INTEGER;
  ALTER TABLE posts ADD COLUMN thread_delay_minutes INTEGER NOT NULL DEFAULT 0;
  `,
  // Phase 2: Zero-Trust Agentic Identity, Multi-Hop Delegation, Immutable SHA-256 Evidence Ledger,
  // Trust Events, Trace Spans, API Keys, OAuth2 DCR/Relays, RSS Poller, Webhooks, and Shortlinks
  `
  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS agent_identities (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    owner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    agent_type TEXT NOT NULL
      CHECK (agent_type IN ('mcp_client','cli','api_key','orchestrator','subagent','voice_agent')),
    alg TEXT NOT NULL DEFAULT 'Ed25519'
      CHECK (alg IN ('Ed25519','ECDSA-P256')),
    public_key_pem TEXT NOT NULL,
    key_id TEXT NOT NULL UNIQUE,
    private_key_enc TEXT,
    retiring_public_key_pem TEXT,
    retiring_key_id TEXT,
    retiring_alg TEXT CHECK (retiring_alg IS NULL OR retiring_alg IN ('Ed25519','ECDSA-P256')),
    retiring_expires_at TEXT,
    scopes_json TEXT NOT NULL DEFAULT '[]',
    channel_constraints_json TEXT NOT NULL DEFAULT '[]',
    autonomous_publish_opt_in INTEGER NOT NULL DEFAULT 0 CHECK (autonomous_publish_opt_in IN (0, 1)),
    issuer TEXT NOT NULL,
    issuer_signature TEXT NOT NULL,
    issued_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    revocation_reason TEXT,
    last_verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_agent_identities_ws ON agent_identities(workspace_id, revoked_at, id);
  CREATE INDEX IF NOT EXISTS idx_agent_identities_owner ON agent_identities(workspace_id, owner_user_id);

  CREATE TABLE IF NOT EXISTS agent_delegations (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    delegator_id TEXT NOT NULL,
    delegatee_id TEXT NOT NULL,
    root_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scopes_json TEXT NOT NULL DEFAULT '[]',
    channel_constraints_json TEXT NOT NULL DEFAULT '[]',
    parent_link_hash TEXT,
    link_hash TEXT NOT NULL UNIQUE,
    alg TEXT NOT NULL DEFAULT 'Ed25519' CHECK (alg IN ('Ed25519','ECDSA-P256')),
    signature TEXT NOT NULL,
    issued_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_agent_delegations_ws ON agent_delegations(workspace_id, delegatee_id, revoked_at);
  CREATE INDEX IF NOT EXISTS idx_agent_delegations_delegator ON agent_delegations(workspace_id, delegator_id);
  CREATE INDEX IF NOT EXISTS idx_agent_delegations_parent ON agent_delegations(parent_link_hash);

  CREATE TABLE IF NOT EXISTS evidence_ledger (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    chain_scope TEXT NOT NULL,
    chain_seq INTEGER NOT NULL,
    trace_id TEXT NOT NULL,
    agent_id TEXT NOT NULL,
    action_type TEXT NOT NULL,
    intent_json TEXT NOT NULL,
    authorization_proof_hash TEXT NOT NULL,
    decision TEXT NOT NULL,
    outcome_json TEXT,
    prev_record_hash TEXT NOT NULL,
    record_hash TEXT NOT NULL,
    alg TEXT NOT NULL,
    key_id TEXT NOT NULL,
    signature TEXT NOT NULL,
    timestamp_utc TEXT NOT NULL,
    UNIQUE(chain_scope, chain_seq)
  );
  CREATE INDEX IF NOT EXISTS idx_evidence_ledger_scope_seq ON evidence_ledger(chain_scope, chain_seq);
  CREATE INDEX IF NOT EXISTS idx_evidence_ledger_agent ON evidence_ledger(chain_scope, agent_id, chain_seq);
  CREATE INDEX IF NOT EXISTS idx_evidence_ledger_trace ON evidence_ledger(trace_id);
  CREATE TRIGGER IF NOT EXISTS trg_evidence_ledger_no_update
    BEFORE UPDATE ON evidence_ledger
    BEGIN SELECT RAISE(ABORT, 'evidence_ledger_immutable'); END;
  CREATE TRIGGER IF NOT EXISTS trg_evidence_ledger_no_delete
    BEFORE DELETE ON evidence_ledger
    BEGIN SELECT RAISE(ABORT, 'evidence_ledger_immutable'); END;

  CREATE TABLE IF NOT EXISTS agent_trust_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    agent_id TEXT NOT NULL,
    event_type TEXT NOT NULL
      CHECK (event_type IN ('outcome_achieved','outcome_failed','hitl_rejected','chain_tamper','scope_escalation','revoked_replay','key_rotated')),
    weight REAL NOT NULL DEFAULT 0.0,
    trace_id TEXT NOT NULL DEFAULT '',
    detail_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_agent_trust_events_ws_agent ON agent_trust_events(workspace_id, agent_id, id);

  CREATE TABLE IF NOT EXISTS agent_trace_spans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trace_id TEXT NOT NULL,
    span_id TEXT NOT NULL UNIQUE,
    parent_span_id TEXT,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    agent_id TEXT NOT NULL,
    step TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    total_cost_usd REAL NOT NULL DEFAULT 0.0,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    input_hash TEXT NOT NULL DEFAULT '',
    confidence REAL,
    tools_called_json TEXT NOT NULL DEFAULT '[]',
    errors_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'ok',
    started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    completed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_ws ON agent_trace_spans(workspace_id, id DESC);
  CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_trace ON agent_trace_spans(trace_id, id);
  CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_agent ON agent_trace_spans(agent_id, id DESC);

  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT REFERENCES agent_identities(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    key_prefix TEXT NOT NULL,
    key_hash TEXT NOT NULL UNIQUE,
    scopes_json TEXT NOT NULL DEFAULT '[]',
    channel_constraints_json TEXT NOT NULL DEFAULT '[]',
    rate_limit_rpm INTEGER NOT NULL DEFAULT 60,
    last_used_at TEXT,
    expires_at TEXT,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_api_keys_ws ON api_keys(workspace_id, revoked_at, id);
  CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);

  CREATE TABLE IF NOT EXISTS oauth_apps (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    owner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    client_id TEXT NOT NULL UNIQUE,
    client_secret_enc TEXT,
    name TEXT NOT NULL,
    redirect_uris_json TEXT NOT NULL DEFAULT '[]',
    scopes_json TEXT NOT NULL DEFAULT '[]',
    is_dcr INTEGER NOT NULL DEFAULT 0 CHECK (is_dcr IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_oauth_apps_ws ON oauth_apps(workspace_id, id);

  CREATE TABLE IF NOT EXISTS oauth_tokens (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES oauth_apps(client_id) ON DELETE CASCADE,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT REFERENCES agent_identities(id) ON DELETE SET NULL,
    access_token_hash TEXT UNIQUE,
    refresh_token_hash TEXT UNIQUE,
    code_hash TEXT UNIQUE,
    code_challenge TEXT,
    redirect_uri TEXT,
    scopes_json TEXT NOT NULL DEFAULT '[]',
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_oauth_tokens_ws ON oauth_tokens(workspace_id, revoked_at);
  CREATE INDEX IF NOT EXISTS idx_oauth_tokens_client ON oauth_tokens(client_id);

  CREATE TABLE IF NOT EXISTS oauth_self_hosted_relays (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    relay_token_hash TEXT NOT NULL UNIQUE,
    target_url TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    last_seen_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_oauth_relays_ws ON oauth_self_hosted_relays(workspace_id, enabled);

  CREATE TABLE IF NOT EXISTS rss_feeds (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    channel_keys_json TEXT NOT NULL DEFAULT '[]',
    mode TEXT NOT NULL DEFAULT 'template' CHECK (mode IN ('template','ai_rewrite')),
    template TEXT NOT NULL DEFAULT '{{title}} {{link}}',
    target_status TEXT NOT NULL DEFAULT 'draft' CHECK (target_status IN ('draft','review')),
    poll_interval_minutes INTEGER NOT NULL DEFAULT 60 CHECK (poll_interval_minutes BETWEEN 15 AND 1440),
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    last_polled_at TEXT,
    last_error TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_rss_feeds_ws ON rss_feeds(workspace_id, enabled);

  CREATE TABLE IF NOT EXISTS rss_seen_items (
    feed_id TEXT NOT NULL REFERENCES rss_feeds(id) ON DELETE CASCADE,
    item_guid TEXT NOT NULL,
    post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
    seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    PRIMARY KEY (feed_id, item_guid)
  );

  CREATE TABLE IF NOT EXISTS webhooks (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    secret_enc TEXT NOT NULL,
    events_json TEXT NOT NULL DEFAULT '[]',
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_webhooks_ws ON webhooks(workspace_id, enabled);

  CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    webhook_id TEXT NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    payload_json TEXT NOT NULL DEFAULT '{}',
    status_code INTEGER,
    attempt INTEGER NOT NULL DEFAULT 1,
    success INTEGER NOT NULL DEFAULT 0 CHECK (success IN (0, 1)),
    error TEXT NOT NULL DEFAULT '',
    delivered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_hook ON webhook_deliveries(webhook_id, delivered_at DESC);
  CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_ws ON webhook_deliveries(workspace_id, delivered_at DESC);

  CREATE TABLE IF NOT EXISTS short_links (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
    slug TEXT NOT NULL UNIQUE,
    target_url TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'local'
      CHECK (provider IN ('local','dub','shortio','kutt','linkdrip')),
    external_short_url TEXT,
    clicks_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_short_links_ws ON short_links(workspace_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS short_link_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    short_link_id TEXT NOT NULL REFERENCES short_links(id) ON DELETE CASCADE,
    referrer TEXT NOT NULL DEFAULT '',
    user_agent_hash TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    clicked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_short_link_clicks_link ON short_link_clicks(short_link_id, clicked_at DESC);
  `,
  // Migration 34 (Phases 3-7 Full Parity): Media Storage, OAuth2/PKCE Vault, Auto-Plugs & Comment-to-DM,
  // Live Analytics & GitHub Stars, Multi-Agent Social OS & HITL, Enterprise SSO/Notifications/Ops/Billing,
  // and Default-OFF Voice Agent sessions (29 additive tables; total 80 SQLite tables).
  `
  -- === Phase 3: Media Storage & Design Studio ===
  CREATE TABLE IF NOT EXISTS media_assets (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    media_kind TEXT NOT NULL CHECK (media_kind IN ('image', 'video')),
    size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
    sha256 TEXT NOT NULL,
    width INTEGER,
    height INTEGER,
    duration_ms INTEGER,
    alt_text TEXT NOT NULL DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]',
    source TEXT NOT NULL DEFAULT 'upload' CHECK (source IN ('upload', 'canvas', 'stock', 'canva', 'ai', 'clip')),
    storage_driver TEXT NOT NULL DEFAULT 'local_disk',
    object_key TEXT NOT NULL,
    thumbnail_key TEXT,
    thumbnail_mime TEXT,
    status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('processing', 'ready', 'failed')),
    processing_meta_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_media_assets_ws_created ON media_assets(workspace_id, created_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS idx_media_assets_ws_kind ON media_assets(workspace_id, media_kind, status);
  CREATE INDEX IF NOT EXISTS idx_media_assets_sha256 ON media_assets(workspace_id, sha256);
  CREATE TRIGGER IF NOT EXISTS trg_media_assets_updated AFTER UPDATE ON media_assets FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at BEGIN
    UPDATE media_assets SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = NEW.id;
  END;

  -- === Phase 4A: Tier-2 OAuth2/PKCE Vault & Client Connect Links ===
  CREATE TABLE IF NOT EXISTS workspace_oauth_apps (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    client_id TEXT NOT NULL,
    client_secret_enc TEXT NOT NULL,
    redirect_uri TEXT NOT NULL DEFAULT '',
    extra_config_enc TEXT,
    scopes_override TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (workspace_id, provider)
  );
  CREATE INDEX IF NOT EXISTS idx_workspace_oauth_apps_ws
    ON workspace_oauth_apps(workspace_id, provider);

  CREATE TABLE IF NOT EXISTS oauth_pkce_states (
    id TEXT PRIMARY KEY,
    state_hash TEXT NOT NULL UNIQUE,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    provider TEXT NOT NULL,
    code_verifier_enc TEXT NOT NULL,
    code_challenge TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    requested_scopes TEXT NOT NULL DEFAULT '',
    reconnect_connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    client_connect_token_id TEXT,
    meta_json TEXT NOT NULL DEFAULT '{}',
    expires_at TEXT NOT NULL,
    consumed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_oauth_pkce_states_ws
    ON oauth_pkce_states(workspace_id, provider, expires_at);
  CREATE INDEX IF NOT EXISTS idx_oauth_pkce_states_exp
    ON oauth_pkce_states(expires_at);

  CREATE TABLE IF NOT EXISTS client_connect_tokens (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    token_hash TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL DEFAULT '',
    customer_id TEXT,
    label TEXT NOT NULL DEFAULT '',
    redirect_url TEXT NOT NULL DEFAULT '',
    allow_multiple INTEGER NOT NULL DEFAULT 0 CHECK (allow_multiple IN (0, 1)),
    max_uses INTEGER NOT NULL DEFAULT 1 CHECK (max_uses >= 1),
    use_count INTEGER NOT NULL DEFAULT 0 CHECK (use_count >= 0),
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    last_used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_client_connect_tokens_ws
    ON client_connect_tokens(workspace_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS mentions_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    connection_id INTEGER NOT NULL REFERENCES social_connections(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    query_norm TEXT NOT NULL,
    mention_id TEXT NOT NULL,
    handle TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    meta_json TEXT NOT NULL DEFAULT '{}',
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (connection_id, mention_id)
  );
  CREATE INDEX IF NOT EXISTS idx_mentions_cache_lookup
    ON mentions_cache(connection_id, query_norm, expires_at);
  CREATE INDEX IF NOT EXISTS idx_mentions_cache_ws
    ON mentions_cache(workspace_id, provider, handle);

  -- === Phase 4B: Auto-Plugs, PostPlug & Comment-to-DM Automations ===
  CREATE TABLE IF NOT EXISTS plug_rules (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    plug_type TEXT NOT NULL CHECK (plug_type IN ('auto_plug', 'auto_repost', 'post_plug')),
    source_connection_id INTEGER REFERENCES social_connections(id) ON DELETE CASCADE,
    platform TEXT NOT NULL DEFAULT '',
    channel_key TEXT NOT NULL DEFAULT '',
    action_type TEXT NOT NULL DEFAULT 'reply' CHECK (action_type IN ('reply', 'repost', 'like', 'comment')),
    boost_actions_json TEXT NOT NULL DEFAULT '[]',
    trigger_mode TEXT NOT NULL DEFAULT 'threshold_or_delay'
      CHECK (trigger_mode IN ('likes_threshold', 'reposts_threshold', 'delay_minutes', 'threshold_or_delay', 'on_publish')),
    min_likes INTEGER NOT NULL DEFAULT 0 CHECK (min_likes >= 0),
    min_reposts INTEGER NOT NULL DEFAULT 0 CHECK (min_reposts >= 0),
    delay_minutes INTEGER NOT NULL DEFAULT 0 CHECK (delay_minutes BETWEEN 0 AND 1440),
    window_hours INTEGER NOT NULL DEFAULT 18 CHECK (window_hours BETWEEN 1 AND 168),
    reply_text TEXT NOT NULL DEFAULT '',
    reply_variants_json TEXT NOT NULL DEFAULT '[]',
    target_connection_ids_json TEXT NOT NULL DEFAULT '[]',
    stagger_min_seconds INTEGER NOT NULL DEFAULT 60 CHECK (stagger_min_seconds BETWEEN 5 AND 86400),
    stagger_max_seconds INTEGER NOT NULL DEFAULT 300 CHECK (stagger_max_seconds BETWEEN 5 AND 86400),
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_plug_rules_ws ON plug_rules(workspace_id, enabled, plug_type);
  CREATE INDEX IF NOT EXISTS idx_plug_rules_source ON plug_rules(source_connection_id, enabled);

  CREATE TABLE IF NOT EXISTS plug_executions (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    rule_id TEXT NOT NULL REFERENCES plug_rules(id) ON DELETE CASCADE,
    post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
    external_post_id TEXT NOT NULL DEFAULT '',
    post_ref TEXT NOT NULL,
    actor_connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    actor_key TEXT NOT NULL DEFAULT 'source',
    action_type TEXT NOT NULL CHECK (action_type IN ('reply', 'repost', 'like', 'comment')),
    trigger_reason TEXT NOT NULL DEFAULT '',
    metrics_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'scheduled'
      CHECK (status IN ('scheduled', 'executed', 'skipped', 'failed', 'verify_hold')),
    job_id INTEGER,
    idempotency_key TEXT NOT NULL UNIQUE,
    provider_action_id TEXT NOT NULL DEFAULT '',
    scheduled_for_utc TEXT,
    executed_at_utc TEXT,
    error TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (rule_id, post_ref, actor_key, action_type)
  );
  CREATE INDEX IF NOT EXISTS idx_plug_exec_ws ON plug_executions(workspace_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_plug_exec_rule ON plug_executions(rule_id, status);
  CREATE INDEX IF NOT EXISTS idx_plug_exec_post ON plug_executions(post_id, status);
  CREATE INDEX IF NOT EXISTS idx_plug_exec_ext ON plug_executions(rule_id, external_post_id) WHERE external_post_id != '';

  CREATE TABLE IF NOT EXISTS automations (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    platform TEXT NOT NULL DEFAULT 'Instagram' CHECK (platform IN ('Instagram', 'Facebook Page')),
    connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    channel_key TEXT NOT NULL DEFAULT '',
    target_post_id TEXT NOT NULL DEFAULT '',
    match_type TEXT NOT NULL DEFAULT 'keyword_contains'
      CHECK (match_type IN ('keyword_contains', 'keyword_exact', 'regex', 'any_comment')),
    keywords_json TEXT NOT NULL DEFAULT '[]',
    regex_pattern TEXT NOT NULL DEFAULT '',
    case_sensitive INTEGER NOT NULL DEFAULT 0 CHECK (case_sensitive IN (0, 1)),
    public_reply_templates_json TEXT NOT NULL DEFAULT '[]',
    dm_templates_json TEXT NOT NULL DEFAULT '[]',
    send_public_reply INTEGER NOT NULL DEFAULT 1 CHECK (send_public_reply IN (0, 1)),
    send_dm INTEGER NOT NULL DEFAULT 1 CHECK (send_dm IN (0, 1)),
    pacing_seconds INTEGER NOT NULL DEFAULT 5 CHECK (pacing_seconds BETWEEN 5 AND 300),
    opt_out_keywords_json TEXT NOT NULL DEFAULT '["STOP","UNSUBSCRIBE","OPT OUT"]',
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_automations_ws ON automations(workspace_id, enabled, platform);
  CREATE INDEX IF NOT EXISTS idx_automations_channel ON automations(channel_key, enabled);

  CREATE TABLE IF NOT EXISTS automation_runs (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    automation_id TEXT REFERENCES automations(id) ON DELETE CASCADE,
    platform TEXT NOT NULL DEFAULT '',
    channel_key TEXT NOT NULL DEFAULT '',
    external_post_id TEXT NOT NULL DEFAULT '',
    external_comment_id TEXT NOT NULL DEFAULT '',
    sender_id_hash TEXT NOT NULL DEFAULT '',
    sender_handle_redacted TEXT NOT NULL DEFAULT '',
    comment_excerpt_redacted TEXT NOT NULL DEFAULT '',
    matched_rule_detail TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL
      CHECK (status IN (
        'queued', 'sent', 'replied_only', 'skipped_opt_out', 'opt_out_recorded',
        'skipped_duplicate', 'skipped_no_match', 'failed', 'verify_hold'
      )),
    public_reply_status TEXT NOT NULL DEFAULT 'none'
      CHECK (public_reply_status IN ('none', 'queued', 'sent', 'failed', 'skipped')),
    dm_status TEXT NOT NULL DEFAULT 'none'
      CHECK (dm_status IN ('none', 'queued', 'sent', 'failed', 'skipped_opt_out', 'skipped')),
    job_id INTEGER,
    scheduled_for_utc TEXT,
    executed_at_utc TEXT,
    provider_reply_id TEXT NOT NULL DEFAULT '',
    provider_dm_id TEXT NOT NULL DEFAULT '',
    error_redacted TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_automation_runs_auto ON automation_runs(automation_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_automation_runs_ws ON automation_runs(workspace_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_automation_runs_comment ON automation_runs(automation_id, external_comment_id);

  CREATE TABLE IF NOT EXISTS automation_opt_outs (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    platform TEXT NOT NULL DEFAULT 'all',
    sender_key TEXT NOT NULL,
    sender_handle_key TEXT NOT NULL DEFAULT '',
    sender_label_redacted TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL DEFAULT 'user_stop',
    source_message_redacted TEXT NOT NULL DEFAULT '',
    opted_out_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (workspace_id, platform, sender_key)
  );
  CREATE INDEX IF NOT EXISTS idx_automation_opt_outs_lookup
    ON automation_opt_outs(workspace_id, sender_key, platform);
  CREATE INDEX IF NOT EXISTS idx_automation_opt_outs_handle
    ON automation_opt_outs(workspace_id, sender_handle_key, platform) WHERE sender_handle_key != '';

  -- === Phase 4C: Live Analytics & GitHub Star Trends ===
  CREATE TABLE IF NOT EXISTS analytics_channel_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    platform TEXT NOT NULL,
    account_handle TEXT NOT NULL DEFAULT '',
    snapshot_date TEXT NOT NULL,
    followers INTEGER,
    impressions INTEGER,
    reach INTEGER,
    engagements INTEGER,
    profile_views INTEGER,
    clicks INTEGER,
    posts_count INTEGER,
    breakdown_json TEXT NOT NULL DEFAULT '{}',
    extra_metrics_json TEXT NOT NULL DEFAULT '{}',
    source TEXT NOT NULL DEFAULT 'live_adapter',
    synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (workspace_id, platform, account_handle, snapshot_date)
  );
  CREATE INDEX IF NOT EXISTS idx_analytics_chan_ws_date
    ON analytics_channel_snapshots(workspace_id, snapshot_date DESC);
  CREATE INDEX IF NOT EXISTS idx_analytics_chan_ws_plat
    ON analytics_channel_snapshots(workspace_id, platform, snapshot_date DESC);
  CREATE INDEX IF NOT EXISTS idx_analytics_chan_conn
    ON analytics_channel_snapshots(connection_id, snapshot_date DESC);

  CREATE TABLE IF NOT EXISTS analytics_post_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    platform TEXT NOT NULL,
    external_post_id TEXT NOT NULL DEFAULT '',
    impressions INTEGER,
    reach INTEGER,
    likes INTEGER,
    comments INTEGER,
    shares INTEGER,
    saves INTEGER,
    clicks INTEGER,
    engagement_rate REAL,
    media_metrics_json TEXT NOT NULL DEFAULT '{}',
    source TEXT NOT NULL DEFAULT 'live_adapter',
    synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (workspace_id, post_id, platform)
  );
  CREATE INDEX IF NOT EXISTS idx_analytics_post_ws_post
    ON analytics_post_metrics(workspace_id, post_id);
  CREATE INDEX IF NOT EXISTS idx_analytics_post_ws_plat
    ON analytics_post_metrics(workspace_id, platform, synced_at DESC);

  CREATE TABLE IF NOT EXISTS github_repos (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    owner TEXT NOT NULL,
    repo TEXT NOT NULL,
    full_name TEXT NOT NULL,
    html_url TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    pat_enc TEXT,
    stars_count INTEGER,
    forks_count INTEGER,
    watchers_count INTEGER,
    open_issues_count INTEGER,
    default_branch TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT '',
    last_synced_at TEXT,
    last_error TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (workspace_id, full_name COLLATE NOCASE)
  );
  CREATE INDEX IF NOT EXISTS idx_github_repos_ws
    ON github_repos(workspace_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS github_star_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    repo_id TEXT NOT NULL REFERENCES github_repos(id) ON DELETE CASCADE,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    snapshot_date TEXT NOT NULL,
    stars_count INTEGER NOT NULL,
    forks_count INTEGER NOT NULL,
    watchers_count INTEGER,
    open_issues_count INTEGER,
    stars_delta INTEGER,
    forks_delta INTEGER,
    synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (repo_id, snapshot_date)
  );
  CREATE INDEX IF NOT EXISTS idx_github_snaps_repo_date
    ON github_star_snapshots(repo_id, snapshot_date ASC);
  CREATE INDEX IF NOT EXISTS idx_github_snaps_ws_date
    ON github_star_snapshots(workspace_id, snapshot_date DESC);

  -- === Phase 5: Multi-Agent Social OS, Copilot, HITL & AI Connectors ===
  CREATE TABLE IF NOT EXISTS agent_trace_spans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trace_id TEXT NOT NULL,
    span_id TEXT NOT NULL UNIQUE,
    parent_span_id TEXT,
    workspace_id INTEGER,
    agent_id TEXT NOT NULL,
    step TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    total_cost_usd REAL NOT NULL DEFAULT 0.0,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    input_hash TEXT NOT NULL DEFAULT '',
    confidence REAL,
    tools_called_json TEXT NOT NULL DEFAULT '[]',
    errors_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'ok',
    started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    completed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_ws ON agent_trace_spans(workspace_id, id DESC);
  CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_trace ON agent_trace_spans(trace_id, id);
  CREATE INDEX IF NOT EXISTS idx_agent_trace_spans_agent ON agent_trace_spans(agent_id, id DESC);

  CREATE TABLE IF NOT EXISTS agent_pipeline_runs (
    id TEXT PRIMARY KEY,
    trace_id TEXT NOT NULL UNIQUE,
    workspace_id INTEGER,
    user_id INTEGER,
    request_id TEXT NOT NULL DEFAULT '',
    pipeline_type TEXT NOT NULL DEFAULT 'social_os',
    status TEXT NOT NULL DEFAULT 'running'
      CHECK (status IN ('running','completed','awaiting_hitl','degraded','halted','failed','quarantined')),
    input_hash TEXT NOT NULL DEFAULT '',
    state_json TEXT NOT NULL DEFAULT '{}',
    task_ledger_json TEXT NOT NULL DEFAULT '[]',
    contradictions_json TEXT NOT NULL DEFAULT '[]',
    degraded_branches_json TEXT NOT NULL DEFAULT '[]',
    fallback_level INTEGER NOT NULL DEFAULT 1,
    total_input_tokens INTEGER NOT NULL DEFAULT 0,
    total_output_tokens INTEGER NOT NULL DEFAULT 0,
    total_cost_usd REAL NOT NULL DEFAULT 0.0,
    total_latency_ms INTEGER NOT NULL DEFAULT 0,
    final_confidence REAL,
    final_score REAL,
    hitl_approval_id TEXT,
    error TEXT NOT NULL DEFAULT '',
    started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    completed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_agent_pipeline_runs_ws ON agent_pipeline_runs(workspace_id, started_at DESC);
  CREATE INDEX IF NOT EXISTS idx_agent_pipeline_runs_status ON agent_pipeline_runs(workspace_id, status);

  CREATE TABLE IF NOT EXISTS agent_artifacts (
    id TEXT PRIMARY KEY,
    trace_id TEXT NOT NULL,
    workspace_id INTEGER,
    agent_role TEXT NOT NULL,
    artifact_type TEXT NOT NULL,
    summary_200t TEXT NOT NULL DEFAULT '',
    content_json TEXT NOT NULL DEFAULT '{}',
    content_hash TEXT NOT NULL DEFAULT '',
    confidence REAL,
    fallback_level INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_agent_artifacts_trace ON agent_artifacts(trace_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_agent_artifacts_ws ON agent_artifacts(workspace_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS copilot_threads (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER,
    user_id INTEGER,
    title TEXT NOT NULL DEFAULT 'New Copilot Thread',
    channel_scope TEXT NOT NULL DEFAULT '[]',
    provider TEXT NOT NULL DEFAULT 'ollama',
    model TEXT NOT NULL DEFAULT 'ollama/llama3.2',
    context_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_copilot_threads_ws ON copilot_threads(workspace_id, updated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_copilot_threads_user ON copilot_threads(user_id, updated_at DESC);

  CREATE TABLE IF NOT EXISTS copilot_messages (
    id TEXT PRIMARY KEY,
    thread_id TEXT NOT NULL REFERENCES copilot_threads(id) ON DELETE CASCADE,
    workspace_id INTEGER,
    role TEXT NOT NULL CHECK (role IN ('user','assistant','system','tool')),
    content TEXT NOT NULL DEFAULT '',
    trace_id TEXT,
    provider TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    degraded INTEGER NOT NULL DEFAULT 0 CHECK (degraded IN (0, 1)),
    pipeline_stages_json TEXT NOT NULL DEFAULT '[]',
    drafts_json TEXT NOT NULL DEFAULT '[]',
    hitl_approval_id TEXT,
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_copilot_messages_thread ON copilot_messages(thread_id, created_at ASC);
  CREATE INDEX IF NOT EXISTS idx_copilot_messages_trace ON copilot_messages(trace_id);

  CREATE TABLE IF NOT EXISTS hitl_approvals (
    id TEXT PRIMARY KEY,
    trace_id TEXT NOT NULL,
    workspace_id INTEGER,
    post_id INTEGER,
    gate_type TEXT NOT NULL DEFAULT 'blocking_approval'
      CHECK (gate_type IN ('blocking_approval','blocking_review','advisory_flag','adaptive_sampling')),
    action_type TEXT NOT NULL DEFAULT 'review',
    trigger_reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending','approved','rejected','changes_requested','expired_rejected')),
    decision_summary TEXT NOT NULL DEFAULT '',
    recommended_action TEXT NOT NULL DEFAULT '',
    reasoning_trace_json TEXT NOT NULL DEFAULT '{}',
    alternatives_json TEXT NOT NULL DEFAULT '[]',
    blast_radius_json TEXT NOT NULL DEFAULT '{}',
    consequence_json TEXT NOT NULL DEFAULT '{}',
    confidence REAL,
    evaluator_score REAL,
    timeout_default TEXT NOT NULL DEFAULT 'default_reject'
      CHECK (timeout_default IN ('default_reject')),
    sla_hours INTEGER NOT NULL DEFAULT 24,
    expires_at TEXT NOT NULL,
    artifact_ref TEXT,
    decided_by INTEGER,
    decided_at TEXT,
    decision_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_hitl_approvals_ws_status ON hitl_approvals(workspace_id, status, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_hitl_approvals_trace ON hitl_approvals(trace_id);


  CREATE TABLE IF NOT EXISTS ai_connector_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL,
    provider TEXT NOT NULL CHECK (provider IN ('heygen','reelfarm','hubspot')),
    api_key_enc TEXT NOT NULL,
    updated_by INTEGER,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (workspace_id, provider)
  );
  CREATE INDEX IF NOT EXISTS idx_ai_connector_keys_ws ON ai_connector_keys(workspace_id, provider);

  -- === Phase 6: Enterprise SSO, Notifications, Ops, White-Label & Billing ===
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN ('post.published','post.failed','approval.requested','agent.trust_alert','workspace.invited','system.announcement')),
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    link TEXT NOT NULL DEFAULT '',
    metadata_json TEXT NOT NULL DEFAULT '{}',
    read_at TEXT,
    emailed_at TEXT,
    digest_included_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC, id);
  CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, read_at);
  CREATE INDEX IF NOT EXISTS idx_notifications_digest ON notifications(user_id, digest_included_at, created_at);

  CREATE TABLE IF NOT EXISTS user_notification_prefs (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    digest_frequency TEXT NOT NULL DEFAULT 'daily' CHECK (digest_frequency IN ('instant','daily','weekly','off')),
    email_enabled INTEGER NOT NULL DEFAULT 1 CHECK (email_enabled IN (0, 1)),
    in_app_enabled INTEGER NOT NULL DEFAULT 1 CHECK (in_app_enabled IN (0, 1)),
    events_json TEXT NOT NULL DEFAULT '{"post.published":true,"post.failed":true,"approval.requested":true,"agent.trust_alert":true,"workspace.invited":true}',
    quiet_hours_start TEXT NOT NULL DEFAULT '',
    quiet_hours_end TEXT NOT NULL DEFAULT '',
    timezone TEXT NOT NULL DEFAULT 'UTC',
    last_digest_sent_at TEXT,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS system_announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info','warning','error')),
    starts_at TEXT,
    ends_at TEXT,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    dismissible INTEGER NOT NULL DEFAULT 1 CHECK (dismissible IN (0, 1)),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_system_announcements_active ON system_announcements(active, created_at DESC);

  CREATE TABLE IF NOT EXISTS tenant_branding (
    workspace_id INTEGER PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    brand_name TEXT NOT NULL DEFAULT 'OmniSocial',
    support_url TEXT NOT NULL DEFAULT '',
    custom_domain TEXT NOT NULL DEFAULT '',
    logo_url TEXT NOT NULL DEFAULT '',
    accent_color TEXT NOT NULL DEFAULT '#6938dc',
    hide_powered_by INTEGER NOT NULL DEFAULT 0 CHECK (hide_powered_by IN (0, 1)),
    embed_allowed_origins_json TEXT NOT NULL DEFAULT '[]',
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_tenant_branding_domain ON tenant_branding(custom_domain);

  CREATE TABLE IF NOT EXISTS oidc_states (
    state_hash TEXT PRIMARY KEY,
    provider TEXT NOT NULL CHECK (provider IN ('google','github','apple','oidc')),
    nonce_hash TEXT NOT NULL,
    code_verifier_enc TEXT NOT NULL,
    redirect_uri TEXT NOT NULL DEFAULT '',
    return_to TEXT NOT NULL DEFAULT '/',
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    consumed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_oidc_states_expires ON oidc_states(expires_at);

  CREATE TABLE IF NOT EXISTS stripe_webhook_events (
    event_id TEXT PRIMARY KEY,
    provider TEXT NOT NULL DEFAULT 'stripe' CHECK (provider IN ('stripe','revenuecat')),
    event_type TEXT NOT NULL,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
    payload_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'processed' CHECK (status IN ('processed','ignored','failed')),
    received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_ws ON stripe_webhook_events(workspace_id, received_at DESC);

  CREATE TABLE IF NOT EXISTS workspace_subscriptions (
    workspace_id INTEGER PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('self_hosted_unlimited','free','starter','pro','team','enterprise')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','trialing','past_due','canceled','incomplete','paused')),
    provider TEXT NOT NULL DEFAULT 'self_hosted' CHECK (provider IN ('self_hosted','stripe','revenuecat','manual')),
    external_customer_id TEXT NOT NULL DEFAULT '',
    external_subscription_id TEXT NOT NULL DEFAULT '',
    seats_limit INTEGER,
    channels_limit INTEGER,
    webhooks_limit INTEGER,
    monthly_posts_limit INTEGER,
    price_monthly_usd INTEGER NOT NULL DEFAULT 0,
    current_period_end TEXT,
    cancel_at_period_end INTEGER NOT NULL DEFAULT 0 CHECK (cancel_at_period_end IN (0, 1)),
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_workspace_subscriptions_ext ON workspace_subscriptions(external_subscription_id);

  -- === Phase 7: Opt-In Conversational Voice Agents (Default-OFF) ===
  CREATE TABLE IF NOT EXISTS voice_sessions (
    conversation_id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT NOT NULL,
    agent_role TEXT NOT NULL CHECK (agent_role IN ('briefing_concierge','ops_copilot','client_approval')),
    share_token_hash TEXT,
    voice_identity_id TEXT,
    session_token_hash TEXT,
    expires_at TEXT NOT NULL,
    ended_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_voice_sessions_ws ON voice_sessions(workspace_id, expires_at);
  CREATE INDEX IF NOT EXISTS idx_voice_sessions_user ON voice_sessions(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_voice_sessions_share ON voice_sessions(share_token_hash) WHERE share_token_hash IS NOT NULL;

  CREATE TABLE IF NOT EXISTS voice_hitl_proposals (
    id TEXT PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    conversation_id TEXT NOT NULL,
    requested_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id TEXT NOT NULL,
    proposal_type TEXT NOT NULL DEFAULT 'reschedule' CHECK (proposal_type IN ('reschedule')),
    current_date TEXT NOT NULL DEFAULT '',
    current_time TEXT NOT NULL DEFAULT '',
    current_timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
    proposed_date TEXT NOT NULL,
    proposed_time TEXT NOT NULL DEFAULT '',
    proposed_timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
    reason TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending_hitl' CHECK (status IN ('pending_hitl','approved','rejected')),
    evidence_record_hash TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_voice_hitl_proposals_ws ON voice_hitl_proposals(workspace_id, status, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_voice_hitl_proposals_post ON voice_hitl_proposals(post_id, status);
  `,
  // Draft-only WhatsApp rules. No scheduler or provider consumes this table.
  `
  CREATE TABLE whatsapp_rule_drafts (
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    origin TEXT NOT NULL,
    installation TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('welcome','keyword','away','followup')),
    reply TEXT NOT NULL CHECK (length(reply) <= 1000),
    keyword TEXT NOT NULL CHECK (length(keyword) <= 60 AND (kind = 'keyword' OR keyword = '')),
    paused INTEGER NOT NULL CHECK (paused IN (0, 1)),
    revision INTEGER NOT NULL CHECK (revision > 0),
    PRIMARY KEY (workspace_id, origin, installation, kind)
  );
  `,
  // No cascade from editor or social connection removal: relinking the same
  // provider Page must not make an uncertain message eligible again.
  `
  CREATE TABLE meta_inbox_reply_attempts (
    id TEXT NOT NULL PRIMARY KEY,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    actor_user_id INTEGER NOT NULL,
    key_tag TEXT NOT NULL CHECK (length(key_tag) = 64),
    request_digest TEXT NOT NULL CHECK (length(request_digest) = 64),
    intent_digest TEXT NOT NULL CHECK (length(intent_digest) = 64),
    state TEXT NOT NULL CHECK (state IN ('dispatching','accepted','rejected','unconfirmed')),
    receipt_digest TEXT CHECK (receipt_digest IS NULL OR length(receipt_digest) = 64),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (workspace_id, actor_user_id, request_digest),
    CHECK ((state = 'accepted') = (receipt_digest IS NOT NULL))
  );
  CREATE UNIQUE INDEX idx_meta_reply_unresolved_intent
    ON meta_inbox_reply_attempts(workspace_id, intent_digest)
    WHERE state IN ('dispatching','unconfirmed');
  `,
  // A private Studio reference is draft data, never a provider URL.
  `
  ALTER TABLE posts ADD COLUMN team_video_asset_id TEXT CHECK (
    team_video_asset_id IS NULL OR (
      workspace_id IS NOT NULL AND status = 'draft' AND post_type = 'reel'
      AND COALESCE(media, '') = '' AND COALESCE(recycle, 0) = 0
      AND COALESCE(repeat_every_days, 0) = 0
    )
  );
  CREATE TRIGGER team_video_require_uploaded_asset_on_insert BEFORE INSERT ON posts
  WHEN NEW.team_video_asset_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM media_assets WHERE id = NEW.team_video_asset_id AND workspace_id = NEW.workspace_id
      AND status = 'ready' AND media_kind = 'video' AND mime_type IN ('video/webm','video/mp4','video/quicktime')
  ) BEGIN
    SELECT RAISE(ABORT, 'omni_team_video_conflict');
  END;
  CREATE TRIGGER team_video_require_uploaded_asset_on_update
  BEFORE UPDATE OF team_video_asset_id ON posts
  WHEN NEW.team_video_asset_id IS NOT NULL AND NEW.team_video_asset_id IS NOT OLD.team_video_asset_id AND NOT EXISTS (
    SELECT 1 FROM media_assets WHERE id = NEW.team_video_asset_id AND workspace_id = NEW.workspace_id
      AND status = 'ready' AND media_kind = 'video' AND mime_type IN ('video/webm','video/mp4','video/quicktime')
  ) BEGIN
    SELECT RAISE(ABORT, 'omni_team_video_conflict');
  END;
  CREATE TRIGGER team_video_detach_before_leaving_draft
  BEFORE UPDATE OF team_video_asset_id, workspace_id, status, post_type, media, recycle, repeat_every_days ON posts
  WHEN OLD.team_video_asset_id IS NOT NULL AND (
    NEW.workspace_id IS NOT OLD.workspace_id OR NEW.status IS NOT 'draft' OR NEW.post_type IS NOT 'reel'
    OR COALESCE(NEW.media, '') != '' OR COALESCE(NEW.recycle, 0) != 0 OR COALESCE(NEW.repeat_every_days, 0) != 0
  ) BEGIN
    SELECT RAISE(ABORT, 'omni_team_video_conflict');
  END;
  CREATE TRIGGER team_video_revoke_previous_client_links AFTER UPDATE OF team_video_asset_id ON posts
  WHEN NEW.team_video_asset_id IS NOT NULL AND NEW.team_video_asset_id IS NOT OLD.team_video_asset_id BEGIN
    UPDATE share_links SET revoked = 1 WHERE post_id = NEW.id AND revoked = 0;
  END;
  CREATE TRIGGER team_video_block_client_links BEFORE INSERT ON share_links
  WHEN EXISTS (SELECT 1 FROM posts WHERE id = NEW.post_id AND team_video_asset_id IS NOT NULL) BEGIN
    SELECT RAISE(ABORT, 'omni_team_video_conflict');
  END;
  CREATE TRIGGER team_video_clear_references_on_workspace_delete BEFORE DELETE ON workspaces BEGIN
    UPDATE posts SET team_video_asset_id = NULL WHERE workspace_id = OLD.id AND team_video_asset_id IS NOT NULL;
  END;
  `,
  // Do not backfill: a historical queue timestamp cannot identify a submitted revision.
  `
  CREATE TABLE publish_delivery_receipts (
    queue_id INTEGER NOT NULL PRIMARY KEY REFERENCES publish_queue(id) ON DELETE CASCADE,
    revision_sha256 TEXT NOT NULL CHECK (length(revision_sha256) = 64)
  );
  `,
  `
  CREATE TABLE support_tickets (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    idempotency_sha256 TEXT NOT NULL CHECK (length(idempotency_sha256) = 64),
    reference TEXT NOT NULL UNIQUE CHECK (length(reference) = 36),
    category TEXT NOT NULL CHECK (category IN ('account','connections','inbox','publishing','analytics','billing','other')),
    subject TEXT NOT NULL CHECK (length(subject) BETWEEN 1 AND 120),
    message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 4000),
    status TEXT NOT NULL DEFAULT 'recorded' CHECK (status = 'recorded'),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (user_id,idempotency_sha256)
  );
  CREATE INDEX support_tickets_history ON support_tickets(user_id,created_at DESC,id DESC);
  `,
  `
  ALTER TABLE support_tickets ADD COLUMN state TEXT NOT NULL DEFAULT 'open' CHECK (state IN ('open','closed'));
  ALTER TABLE support_tickets ADD COLUMN revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0);
  CREATE TABLE support_ticket_events (
    ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    actor TEXT NOT NULL CHECK (actor IN ('customer','staff')),
    type TEXT NOT NULL CHECK (type IN ('reply','closed','reopened')),
    message TEXT,
    revision INTEGER NOT NULL CHECK (revision > 0),
    idempotency_sha256 TEXT NOT NULL CHECK (length(idempotency_sha256) = 64),
    created_at TEXT NOT NULL,
    CHECK ((type = 'reply' AND message IS NOT NULL AND length(message) BETWEEN 1 AND 4000)
      OR (type IN ('closed','reopened') AND message IS NULL)),
    UNIQUE (ticket_id, actor_user_id, idempotency_sha256),
    PRIMARY KEY (ticket_id, revision)
  );
  `,
  `
  CREATE TABLE team_review_opinions (
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    reviewer_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    review_version TEXT NOT NULL CHECK (length(review_version) = 64),
    opinion TEXT NOT NULL CHECK (opinion IN ('support','changes')),
    PRIMARY KEY (post_id, workspace_id, reviewer_user_id)
  );
  `,
  REQUIRED_APPROVAL_MIGRATION,
  `CREATE TABLE public_bio (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    page_id TEXT NOT NULL UNIQUE, version TEXT NOT NULL, content TEXT NOT NULL, clicks TEXT NOT NULL);`,
  // Comment to DM on a post. comment_dm is JSON text, NULL = never set.
  // post_releases keeps the ID the social network gave the published post.
  `
  ALTER TABLE posts ADD COLUMN comment_dm TEXT;
  ALTER TABLE automations ADD COLUMN post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL;
  ALTER TABLE automations ADD COLUMN whole_word INTEGER NOT NULL DEFAULT 0 CHECK (whole_word IN (0, 1));
  ALTER TABLE automations ADD COLUMN blocked_reason TEXT NOT NULL DEFAULT '';
  ALTER TABLE automations ADD COLUMN target_post_link TEXT NOT NULL DEFAULT '';
  CREATE TABLE IF NOT EXISTS post_releases (
    post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
    connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    platform TEXT NOT NULL,
    external_account_id TEXT NOT NULL DEFAULT '',
    handle TEXT NOT NULL DEFAULT '',
    provider_post_id TEXT NOT NULL DEFAULT '',
    published_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_automations_post ON automations(post_id) WHERE post_id IS NOT NULL;
  CREATE INDEX IF NOT EXISTS idx_automation_runs_person ON automation_runs(workspace_id, external_post_id, sender_id_hash);
  CREATE TRIGGER IF NOT EXISTS automations_post_deleted BEFORE DELETE ON posts
    WHEN EXISTS (SELECT 1 FROM automations WHERE post_id = OLD.id)
    BEGIN
      UPDATE automations SET enabled = 0, blocked_reason = 'The post was deleted in OmniSocial.',
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE post_id = OLD.id;
    END;
  CREATE TRIGGER IF NOT EXISTS team_required_comment_dm_guard BEFORE UPDATE OF comment_dm ON posts
    WHEN NEW.status = 'ready' AND NEW.comment_dm IS NOT OLD.comment_dm
      AND EXISTS (SELECT 1 FROM workspaces WHERE id IN (OLD.workspace_id, NEW.workspace_id) AND requires_two_reviewers = 1)
    BEGIN SELECT RAISE(ABORT, 'omni_team_review_locked'); END;
  CREATE TRIGGER IF NOT EXISTS team_required_comment_dm_receipt AFTER UPDATE OF comment_dm ON posts
    WHEN NEW.status IN ('draft', 'review') AND NEW.comment_dm IS NOT OLD.comment_dm
      AND EXISTS (SELECT 1 FROM workspaces WHERE id = NEW.workspace_id AND requires_two_reviewers = 1)
    BEGIN
      DELETE FROM team_review_opinions WHERE post_id = NEW.id AND formal = 1;
      UPDATE posts SET required_review_version = NULL WHERE id = NEW.id AND required_review_version IS NOT NULL;
    END;
  `,
  // Funnel pages published on this server, their forms and their results.
  `
  CREATE TABLE IF NOT EXISTS funnel_sites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    version TEXT NOT NULL,
    online INTEGER NOT NULL DEFAULT 0 CHECK (online IN (0, 1)),
    forms TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL,
    UNIQUE (user_id, project_id)
  );
  CREATE TABLE IF NOT EXISTS funnel_files (
    site_id INTEGER NOT NULL REFERENCES funnel_sites(id) ON DELETE CASCADE,
    path TEXT NOT NULL,
    variant TEXT NOT NULL DEFAULT 'A' CHECK (variant IN ('A', 'B')),
    type TEXT NOT NULL,
    page TEXT NOT NULL DEFAULT '',
    body BLOB NOT NULL,
    PRIMARY KEY (site_id, path, variant)
  );
  CREATE TABLE IF NOT EXISTS funnel_visits (
    site_id INTEGER NOT NULL REFERENCES funnel_sites(id) ON DELETE CASCADE,
    page TEXT NOT NULL,
    variant TEXT NOT NULL DEFAULT 'A',
    day TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT '',
    n INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (site_id, page, variant, day, source)
  );
  CREATE TABLE IF NOT EXISTS funnel_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_id INTEGER NOT NULL REFERENCES funnel_sites(id) ON DELETE CASCADE,
    page TEXT NOT NULL DEFAULT '',
    form TEXT NOT NULL,
    fields TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT '',
    medium TEXT NOT NULL DEFAULT '',
    campaign TEXT NOT NULL DEFAULT '',
    variant TEXT NOT NULL DEFAULT 'A',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_funnel_leads_site ON funnel_leads(site_id, id);
  `,
  // Name, colour and logo of the business on a client review link. JSON text, NULL = none.
  `ALTER TABLE share_links ADD COLUMN brand TEXT;`,
  // Posts of accounts connected by the platform's own login go out by themselves.
  // media_files: the files of a post in their order, as files of the media library.
  // auto_publish_runs: how far the sending of one post is, so a restart goes on and never sends twice.
  // publish_results: what the platform answered, in words the pages can show.
  `
  ALTER TABLE posts ADD COLUMN media_files TEXT;
  CREATE TABLE IF NOT EXISTS auto_publish_runs (
    post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
    queue_id INTEGER,
    connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    provider TEXT NOT NULL,
    revision TEXT NOT NULL,
    stage TEXT NOT NULL CHECK (stage IN ('preparing','waiting','retry','sending','confirming','held','stopped','done')),
    progress_enc TEXT,
    tries INTEGER NOT NULL DEFAULT 0,
    polls INTEGER NOT NULL DEFAULT 0,
    next_try_at TEXT,
    lease_until TEXT,
    code TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL DEFAULT '',
    help TEXT NOT NULL DEFAULT '',
    started_at TEXT NOT NULL,
    sent_at TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_auto_publish_runs_stage ON auto_publish_runs(stage, next_try_at);
  CREATE TABLE IF NOT EXISTS publish_results (
    queue_id INTEGER PRIMARY KEY REFERENCES publish_queue(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
    provider TEXT NOT NULL DEFAULT '',
    code TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL DEFAULT '',
    help TEXT NOT NULL DEFAULT '',
    live_url TEXT NOT NULL DEFAULT '',
    provider_post_id TEXT NOT NULL DEFAULT '',
    published_at TEXT,
    comment_state TEXT NOT NULL DEFAULT 'none' CHECK (comment_state IN ('none','waiting','sending','posted','failed','unknown','by_hand')),
    comment_text TEXT NOT NULL DEFAULT '',
    comment_id TEXT NOT NULL DEFAULT '',
    comment_reason TEXT NOT NULL DEFAULT '',
    comment_tries INTEGER NOT NULL DEFAULT 0,
    comment_next_at TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_publish_results_post ON publish_results(post_id);
  CREATE INDEX IF NOT EXISTS idx_publish_results_day ON publish_results(connection_id, published_at);
  CREATE INDEX IF NOT EXISTS idx_publish_results_comment ON publish_results(comment_state) WHERE comment_state IN ('waiting','sending');
  CREATE TRIGGER IF NOT EXISTS team_required_media_files_guard BEFORE UPDATE OF media_files ON posts
    WHEN NEW.status = 'ready' AND NEW.media_files IS NOT OLD.media_files
      AND EXISTS (SELECT 1 FROM workspaces WHERE id IN (OLD.workspace_id, NEW.workspace_id) AND requires_two_reviewers = 1)
    BEGIN SELECT RAISE(ABORT, 'omni_team_review_locked'); END;
  CREATE TRIGGER IF NOT EXISTS team_required_media_files_receipt AFTER UPDATE OF media_files ON posts
    WHEN NEW.status IN ('draft', 'review') AND NEW.media_files IS NOT OLD.media_files
      AND EXISTS (SELECT 1 FROM workspaces WHERE id = NEW.workspace_id AND requires_two_reviewers = 1)
    BEGIN
      DELETE FROM team_review_opinions WHERE post_id = NEW.id AND formal = 1;
      UPDATE posts SET required_review_version = NULL WHERE id = NEW.id AND required_review_version IS NOT NULL;
    END;
  `,
  // One link for a client to approve many posts. The token and the password are kept as hashes only.
  // share_set_answers.binding: the fingerprint of the version of the post the answer was about.
  `
  CREATE TABLE IF NOT EXISTS share_sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    review_scope TEXT NOT NULL,
    name TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    brand TEXT,
    expires_at TEXT NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0 CHECK (revoked IN (0, 1)),
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_share_sets_scope ON share_sets(review_scope, user_id);
  CREATE TABLE IF NOT EXISTS share_set_posts (
    set_id INTEGER NOT NULL REFERENCES share_sets(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    PRIMARY KEY (set_id, post_id)
  );
  CREATE INDEX IF NOT EXISTS idx_share_set_posts_post ON share_set_posts(post_id);
  CREATE TABLE IF NOT EXISTS share_set_answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    set_id INTEGER NOT NULL REFERENCES share_sets(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    binding TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    decision TEXT NOT NULL CHECK (decision IN ('approve', 'changes')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_share_set_answers_set ON share_set_answers(set_id, id);
  CREATE INDEX IF NOT EXISTS idx_share_set_answers_post ON share_set_answers(post_id);
  `,
];
const THREAD_META_MIGRATION_INDEX = MIGRATIONS.findIndex((sql) => sql.includes('whatsapp_thread_meta'));
const PHASE0_POST_COLS_MIGRATION_INDEX = MIGRATIONS.findIndex((sql) => sql.includes('ADD COLUMN platform_meta'));
const PHASE1_MIGRATION_INDEX = MIGRATIONS.findIndex((sql) => sql.includes('CREATE TABLE IF NOT EXISTS workflow_jobs'));
const PHASE0_POST_COLUMNS = Object.freeze([
  ['platform_meta', "TEXT NOT NULL DEFAULT '{}'"],
  ['creation_method', "TEXT NOT NULL DEFAULT 'ui'"],
  ['thread_items', "TEXT NOT NULL DEFAULT '[]'"],
  ['alt_texts', "TEXT NOT NULL DEFAULT '[]'"],
  ['post_group_id', 'TEXT'],
]);
const PHASE1_TABLES_SQL = MIGRATIONS[PHASE1_MIGRATION_INDEX].split('ALTER TABLE social_connections')[0];
const PHASE1_CONNECTION_COLUMNS = Object.freeze([
  ['custom_name', 'TEXT'],
  ['disabled', 'INTEGER NOT NULL DEFAULT 0'],
  ['customer_id', 'TEXT'],
  ['extra_settings', "TEXT NOT NULL DEFAULT '{}'"],
  ['bot_profile_json', 'TEXT'],
]);
const PHASE1_POST_COLUMNS = Object.freeze([
  ['signature_id', 'TEXT'],
  ['customer_id', 'TEXT'],
  ['release_id', 'TEXT'],
  ['automation_id', 'TEXT'],
  ['repeat_every_days', 'INTEGER'],
  ['thread_delay_minutes', 'INTEGER NOT NULL DEFAULT 0'],
]);
// An automation that belongs to a post (Comment to DM in Write a post).
const POST_RULE_COLUMNS = Object.freeze([
  ['post_id', 'INTEGER REFERENCES posts(id) ON DELETE SET NULL'],
  ['whole_word', 'INTEGER NOT NULL DEFAULT 0 CHECK (whole_word IN (0, 1))'],
  ['blocked_reason', "TEXT NOT NULL DEFAULT ''"],
  ['target_post_link', "TEXT NOT NULL DEFAULT ''"],
]);
const SHARE_BRAND_MIGRATION_INDEX = MIGRATIONS.findIndex((sql) => sql.includes('share_links ADD COLUMN brand'));
const COMMENT_DM_MIGRATION_INDEX = MIGRATIONS.findIndex((sql) => sql.includes('ADD COLUMN comment_dm'));
const COMMENT_DM_REST_SQL = MIGRATIONS[COMMENT_DM_MIGRATION_INDEX]
  .slice(MIGRATIONS[COMMENT_DM_MIGRATION_INDEX].indexOf('CREATE TABLE'));
const MEDIA_FILES_MIGRATION_INDEX = MIGRATIONS.findIndex((sql) => sql.includes('ADD COLUMN media_files'));
const MEDIA_FILES_REST_SQL = MIGRATIONS[MEDIA_FILES_MIGRATION_INDEX]
  .slice(MIGRATIONS[MEDIA_FILES_MIGRATION_INDEX].indexOf('CREATE TABLE'));

function addMissingColumns(db, tableName, columns) {
  const existingCols = new Set(db.prepare(`PRAGMA table_info(${tableName})`).all().map((col) => col.name));
  for (const [colName, colDef] of columns) {
    if (!existingCols.has(colName)) {
      db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`);
    }
  }
}

/* Small additions to existing tables. They only ever add a missing column, so they need no version number. */
function ensureConnectionColumns(db) {
  const has = (table) => db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
  // The owner's switch "Sync posts and numbers" for one account. Publishing and messages do not look at it.
  if (has('social_connections')) addMissingColumns(db, 'social_connections', [['sync_paused', 'INTEGER NOT NULL DEFAULT 0']]);
  // Which account came in through a client link, for the person who sent the link.
  if (has('client_connect_tokens')) addMissingColumns(db, 'client_connect_tokens', [['connected_as', "TEXT NOT NULL DEFAULT ''"]]);
  // The version of the post the client saw last on a review link. NULL = not opened since this column exists.
  if (has('share_links')) addMissingColumns(db, 'share_links', [['shown_version', 'TEXT']]);
  // Where the post is live, typed in by a person. NULL = never said, '' = taken out again.
  if (has('posts')) addMissingColumns(db, 'posts', [['live_url', 'TEXT']]);
}

// Counted links and news feeds. The columns are looked up on every start instead of
// being a numbered migration, so this step can run twice and in any order.
const LINK_COLUMNS = [
  ['name', "TEXT NOT NULL DEFAULT ''"],
  ['contact_id', "TEXT NOT NULL DEFAULT ''"],
  ['last_clicked_at', 'TEXT'],
  ['deleted_at', 'TEXT'],
];
const FEED_COLUMNS = [['max_items', 'INTEGER NOT NULL DEFAULT 10']];
function addLinkColumns(db) {
  const has = (table, columns) => {
    const names = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    return columns.every(([name]) => names.includes(name));
  };
  if (has('short_links', LINK_COLUMNS) && has('rss_feeds', FEED_COLUMNS)) return;
  db.exec('BEGIN IMMEDIATE');
  try {
    addMissingColumns(db, 'short_links', LINK_COLUMNS);
    addMissingColumns(db, 'rss_feeds', FEED_COLUMNS);
    db.exec('COMMIT');
  } catch (e) {
    rollbackIfActive(db);
    throw e;
  }
}

function migrate(db) {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  // Cycle 12 (342): nayi DB puranay code par khulay to chup chaap
  // aadha kaam nahi hota, saaf wajah ke saath rukta hai
  if (version > MIGRATIONS.length) {
    throw new Error(`Database version ${version} is newer than the code (the code supports up to ${MIGRATIONS.length}). Update the code first.`);
  }
  for (let i = version; i < MIGRATIONS.length; i++) {
    // Issue 168: analytics duplicate saaf karne wali migration (index 4)
    // se pehle ginati log karo, chup chaap delete na ho
    if (i === 4) {
      try {
        const dup = db.prepare(
          `SELECT COUNT(*) c FROM stats WHERE platform != '' AND date != '' AND id NOT IN (
             SELECT MAX(id) FROM stats WHERE platform != '' AND date != ''
             GROUP BY user_id, platform, date)`).get().c;
        if (dup) console.warn(`[migrate] removing ${dup} duplicate stats records (the last record for each platform/date is kept)`);
      } catch { /* stats table na ho to migration khud sambhalegi */ }
    }
    db.exec('BEGIN');
    try {
      if (i === PHASE0_POST_COLS_MIGRATION_INDEX) {
        addMissingColumns(db, 'posts', PHASE0_POST_COLUMNS);
      } else if (i === PHASE1_MIGRATION_INDEX) {
        db.exec(PHASE1_TABLES_SQL);
        addMissingColumns(db, 'social_connections', PHASE1_CONNECTION_COLUMNS);
        addMissingColumns(db, 'posts', PHASE1_POST_COLUMNS);
      } else if (i === COMMENT_DM_MIGRATION_INDEX) {
        addMissingColumns(db, 'posts', [['comment_dm', 'TEXT']]);
        addMissingColumns(db, 'automations', POST_RULE_COLUMNS);
        db.exec(COMMENT_DM_REST_SQL);
      } else if (i === SHARE_BRAND_MIGRATION_INDEX) {
        addMissingColumns(db, 'share_links', [['brand', 'TEXT']]);
      } else if (i === MEDIA_FILES_MIGRATION_INDEX) {
        addMissingColumns(db, 'posts', [['media_files', 'TEXT']]);
        db.exec(MEDIA_FILES_REST_SQL);
      } else {
        db.exec(MIGRATIONS[i]);
      }
      if (i === THREAD_META_MIGRATION_INDEX
          && !db.prepare('PRAGMA table_info(whatsapp_thread_meta)').all().some((col) => col.name === 'assignee_member_id')) {
        db.exec('ALTER TABLE whatsapp_thread_meta ADD COLUMN assignee_member_id INTEGER');
      }
      db.exec(`PRAGMA user_version = ${i + 1}`);
      db.exec('COMMIT');
    } catch (e) {
      rollbackIfActive(db);
      throw e;
    }
  }
}

function expectedShadowColumns(spec) {
  const cols = spec.handleColumns.map((h) => h.shadow);
  if (spec.searchFields.length > 0) cols.push('search_norm');
  return cols;
}

function inspectNormShadowSchema(db) {
  const missingColumns = [];
  const missingIndexes = [];
  const tables = {};
  for (const spec of SHADOW_NORM_SPEC) {
    const existingCols = new Set(db.prepare(`PRAGMA table_info(${spec.table})`).all().map((r) => r.name));
    const existingIdxs = new Set(db.prepare(`PRAGMA index_list(${spec.table})`).all().map((r) => r.name));
    const wantedCols = expectedShadowColumns(spec);
    const wantedIdxs = spec.indexes.map((idx) => idx.name);
    const tableMissingCols = wantedCols.filter((c) => !existingCols.has(c));
    const tableMissingIdxs = wantedIdxs.filter((n) => !existingIdxs.has(n));
    for (const c of tableMissingCols) missingColumns.push(`${spec.table}.${c}`);
    for (const n of tableMissingIdxs) missingIndexes.push(n);
    tables[spec.table] = {
      presentColumns: wantedCols.filter((c) => existingCols.has(c)),
      missingColumns: tableMissingCols,
      presentIndexes: wantedIdxs.filter((n) => existingIdxs.has(n)),
      missingIndexes: tableMissingIdxs,
    };
  }
  return {
    ready: missingColumns.length === 0 && missingIndexes.length === 0,
    missingColumns,
    missingIndexes,
    tables,
  };
}

// Idempotent optional migration helper preparing shadow columns (handle_norm,
// brand_norm, account_norm, search_norm) and indexes for D1/Turso/Neon migration.
// Safe to invoke multiple times; backfills using pure JS normalizers only.
function ensureNormShadowColumns(db, { backfill = true } = {}) {
  const appliedColumns = [];
  const appliedIndexes = [];
  let backfilledRows = 0;

  db.exec('SAVEPOINT omni_norm_shadow');
  try {
    for (const spec of SHADOW_NORM_SPEC) {
      const existingCols = new Set(db.prepare(`PRAGMA table_info(${spec.table})`).all().map((r) => r.name));
      const shadowCols = expectedShadowColumns(spec);
      for (const col of shadowCols) {
        if (!existingCols.has(col)) {
          db.exec(`ALTER TABLE ${spec.table} ADD COLUMN ${col} TEXT NOT NULL DEFAULT ''`);
          appliedColumns.push(`${spec.table}.${col}`);
        }
      }
      const existingIdxs = new Set(db.prepare(`PRAGMA index_list(${spec.table})`).all().map((r) => r.name));
      for (const idx of spec.indexes) {
        if (!existingIdxs.has(idx.name)) {
          db.exec(idx.sql);
          appliedIndexes.push(idx.name);
        }
      }
      if (backfill && shadowCols.length > 0) {
        const selectCols = [...new Set([
          'id',
          ...spec.handleColumns.map((h) => h.source),
          ...spec.searchFields,
          ...shadowCols,
        ])];
        const rows = db.prepare(`SELECT ${selectCols.join(', ')} FROM ${spec.table}`).all();
        if (rows.length > 0) {
          const updateStmt = db.prepare(
            `UPDATE ${spec.table} SET ${shadowCols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`
          );
          for (const row of rows) {
            const nextValues = {};
            for (const h of spec.handleColumns) {
              nextValues[h.shadow] = normalizeHandle(row[h.source]);
            }
            if (spec.searchFields.length > 0) {
              nextValues.search_norm = buildSearchNorm(row, spec.searchFields);
            }
            const changed = shadowCols.some((c) => String(row[c] ?? '') !== nextValues[c]);
            if (changed) {
              updateStmt.run(...shadowCols.map((c) => nextValues[c]), row.id);
              backfilledRows++;
            }
          }
        }
      }
    }
    db.exec('RELEASE SAVEPOINT omni_norm_shadow');
  } catch (e) {
    try { db.exec('ROLLBACK TO SAVEPOINT omni_norm_shadow'); } catch { /* ignore */ }
    try { db.exec('RELEASE SAVEPOINT omni_norm_shadow'); } catch { /* ignore */ }
    throw e;
  }

  return {
    appliedColumns,
    appliedIndexes,
    backfilledRows,
    ready: inspectNormShadowSchema(db).ready,
  };
}

module.exports = {
  openDb,
  MIGRATIONS,
  ensureConnectionColumns,
  POST_RULE_COLUMNS,
  normalizeHandle,
  normalizeSearchText,
  buildSearchNorm,
  SHADOW_NORM_SPEC,
  inspectNormShadowSchema,
  ensureNormShadowColumns,
};
