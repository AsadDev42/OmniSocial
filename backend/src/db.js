// SQLite database (Node built-in node:sqlite, koi native build nahi chahiye)
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

function openDb(file) {
  const dbPath = file || process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'omnisocial.db');
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  // Cycle 22 (574): SQLite lower() sirf ASCII hai, '@ÄBC' aur 'äbc'
  // alag account ban jatay thay. Milan JS wala hai, har jagah aik.
  db.function('omni_norm', { deterministic: true },
    (v) => String(v ?? '').trim().replace(/^@+/, '').normalize('NFC').toLowerCase()); // Cycle 25 (663): Ä ki dono shaklain aik account
  // Cycle 26 (678): search bhi Unicode par hai. SQLite LIKE sirf
  // ASCII case milata tha, 'äbc' se 'ÄBC' wali post milti hi nahi thi.
  db.function('omni_search', { deterministic: true },
    // Cycle 32 (811): cafe likhne par café bhi milta hai
    // Cycle 34 (840): ligature (ﬁ), Greek aakhri sigma (ς), lamba
    // s (ſ) aur U+036F se bahar walay combining nishan bhi miltay hain
    (v) => String(v ?? '').normalize('NFKD') /* Cycle 35 (857): fullwidth/circled/roman shaklain bhi milti hain */.replace(/[\p{Mn}\p{Me}]/gu, '')
      .normalize('NFC').toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae')
      .replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/[đð]/g, 'd')
      .replace(/ł/g, 'l').replace(/þ/g, 'th').replace(/ŋ/g, 'n')
      .replace(/ħ/g, 'h').replace(/ŧ/g, 't').replace(/ı/g, 'i')
      .replace(/ﬀ/g, 'ff').replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl')
      .replace(/ﬃ/g, 'ffi').replace(/ﬄ/g, 'ffl').replace(/[ﬅﬆ]/g, 'st')
      .replace(/ς/g, 'σ').replace(/ſ/g, 's')); // Cycle 33 (818)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;'); // Cycle 8 (242): scheduler+API aik saath likhein to foran SQLITE_BUSY nahi
  migrate(db);
  return db;
}

// Schema migrations: PRAGMA user_version se version track hota hai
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
];

function migrate(db) {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  // Cycle 12 (342): nayi DB puranay code par khulay to chup chaap
  // aadha kaam nahi hota, saaf wajah ke saath rukta hai
  if (version > MIGRATIONS.length) {
    throw new Error(`Database version ${version} is code se naya hai (code ${MIGRATIONS.length} tak samajhta hai). Pehle code update karo.`);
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
        if (dup) console.warn(`[migrate] stats ke ${dup} duplicate record saaf ho rahe hain (har platform/date ka aakhri record rahega)`);
      } catch { /* stats table na ho to migration khud sambhalegi */ }
    }
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[i]);
      db.exec(`PRAGMA user_version = ${i + 1}`);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
}

module.exports = { openDb, MIGRATIONS };
