'use strict';

// Comment to DM on a post. The rule is saved on the post (posts.comment_dm, JSON text).
// When the post is live and Meta's own post ID is known, it becomes one row in `automations`.
// It sends only if the account is eligible and an owner or admin switched it on.

const crypto = require('node:crypto');
const {
  boundMetaAutomationConnection,
  normalizeAutomationPlatform,
  INELIGIBLE_META_AUTOMATION,
  PAUSED_BY_HAND,
} = require('./automations-engine');

const REASONS = Object.freeze({
  platform: 'Comment to DM works only on Instagram and Facebook Pages.',
  off: 'Switched off on the post.',
  removed: 'Comment to DM was removed from the post.',
  story: 'Comment to DM does not work on stories.',
  words: 'Add a word to look for, or choose any comment.',
  tooLong: 'The message and link are too long for Instagram. Make them shorter.',
  role: 'An owner or admin of the workspace must switch this on.',
  notPublished: 'Starts when the post is published.',
  noId: (platform) => `OmniSocial does not know the ${platform} ID of this post yet, so no message is sent.`,
  noAccount: (platform) => `No connected ${platform} account matches this post. Connect it in Connections, or choose the account for this rule.`,
  account: (platform) => `Reconnect this ${platform} account in Connections and allow comments and messages.`,
  missing: 'This rule was deleted. Save the post again to add it.',
});

const NATIVE_PROVIDER = { Instagram: 'instagram', 'Facebook Page': 'facebook' };
const INSTAGRAM_MESSAGE_BYTES = 1000;

const normHandle = (v) => String(v || '').trim().replace(/^@+/, '').normalize('NFC').toLowerCase();

// ---- The value on the post ----

// The same limits as cleanDm in post-parts.js, but a value that breaks them is refused, not cut.
// Returns { value: JSON text or null } or { error }.
// `reply` holds up to 5 public answers, one on each line. The engine picks one by chance.
const MAX_REPLIES = 5;
const replyLines = (text) => [...new Set(String(text || '').split(/\r?\n/).map((t) => t.trim()).filter(Boolean))];
function cleanCommentDm(raw) {
  if (raw === null || raw === '') return { value: null };
  let v = raw;
  if (typeof v === 'string') {
    try { v = v.length <= 20000 ? JSON.parse(v) : undefined; } catch { v = undefined; }
    if (v === null) return { value: null };
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { error: 'Comment to DM must be a JSON object.' };
  if (Array.isArray(v.reply) && v.reply.every((t) => typeof t === 'string')) v = { ...v, reply: v.reply.join('\n') };
  if (v.on !== undefined && typeof v.on !== 'boolean') return { error: 'Comment to DM: "on" must be true or false.' };
  if (v.match !== undefined && !['any', 'word'].includes(v.match)) return { error: 'Comment to DM: "match" must be "any" or "word".' };
  for (const key of ['words', 'message', 'link', 'reply', 'siteId']) {
    if (v[key] !== undefined && v[key] !== null && typeof v[key] !== 'string') return { error: `Comment to DM: "${key}" must be text.` };
  }
  const line = (key) => (v[key] || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E\u2066-\u2069]/g, '').trim();
  const words = [...new Set(line('words').split(/[,\n]/).map((w) => w.trim()).filter(Boolean))];
  if (words.length > 10 || words.some((w) => w.length > 40)) {
    return { error: 'Comment to DM: use at most 10 words with 40 characters each.' };
  }
  const replies = replyLines(line('reply'));
  if (replies.length > MAX_REPLIES) return { error: `Comment to DM: use at most ${MAX_REPLIES} public answers, one on each line.` };
  if (replies.some((t) => t.length > 300)) return { error: 'Comment to DM: each public answer can have at most 300 characters.' };
  for (const [key, max, label] of [['message', 900, 'message'], ['siteId', 80, 'site ID']]) {
    if (line(key).length > max) return { error: `Comment to DM: the ${label} can have at most ${max} characters.` };
  }
  let link = '';
  if (line('link')) {
    try {
      const u = new URL(line('link'));
      if (/^https?:$/.test(u.protocol) && !u.username && !u.password) link = u.href;
    } catch { /* refused below */ }
    if (!link) return { error: 'Comment to DM: the link must start with http:// or https://.' };
    if (link.length > 500) return { error: 'Comment to DM: the link can have at most 500 characters.' };
  }
  const rule = {
    on: v.on !== false, match: v.match === 'any' ? 'any' : 'word', words: words.join(', '),
    message: line('message'), link, reply: replies.join('\n'), siteId: line('siteId'),
  };
  if (!rule.message && !rule.link) return { error: 'Comment to DM needs a message or a link.' };
  return { value: JSON.stringify(rule) };
}

function storedRule(text) {
  if (!text) return null;
  try {
    const rule = JSON.parse(text);
    return rule && typeof rule === 'object' && !Array.isArray(rule) ? rule : null;
  } catch { return null; }
}
const withoutPerson = (rule) => { const { by: _by, ...rest } = rule; return JSON.stringify(rest); };

function isManager(db, workspaceId, userId) {
  return Boolean(userId && db.prepare(
    "SELECT 1 FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active' AND role IN ('admin', 'owner')"
  ).get(workspaceId, userId));
}

// Keeps who switched the rule on (`by`) next to it. An unchanged rule keeps its person, so an
// editor who saves the caption does not take over. '' remembers that a rule was removed.
function stampCommentDm(value, previous, userId) {
  const before = storedRule(previous);
  if (!value) return before || previous === '' ? '' : null;
  const rule = storedRule(value);
  const same = before && withoutPerson(before) === withoutPerson(rule);
  return JSON.stringify({ ...rule, by: (same && before.by) || userId });
}

// The app leaves the rule out when it is off. The text is kept, so it can be switched on again.
// Returns undefined when there is nothing to switch off.
function switchedOffCommentDm(previous) {
  const rule = storedRule(previous);
  return rule?.on ? JSON.stringify({ ...rule, on: false }) : undefined;
}

// An owner or admin who saves the post with the rule on switches it on.
function takeOverCommentDm(db, value, workspaceId, userId) {
  const rule = storedRule(value);
  if (!rule || !rule.on || !workspaceId || rule.by === userId
      || !isManager(db, workspaceId, userId) || isManager(db, workspaceId, rule.by)) return value;
  return JSON.stringify({ ...rule, by: userId });
}

function setRulePerson(db, post, userId) {
  const rule = storedRule(post.comment_dm);
  if (rule && rule.by !== userId) {
    db.prepare('UPDATE posts SET comment_dm = ? WHERE id = ?').run(JSON.stringify({ ...rule, by: userId }), post.id);
  }
}

// ---- The published post ----

// Only an ID with Meta's own shape can receive comments. A publishing service may return its own ID.
function metaPostId(platform, value) {
  const id = String(value ?? '').trim();
  const shape = platform === 'Instagram' ? /^\d{10,25}$/ : /^(?:\d{5,25}_)?\d{5,25}$/;
  return shape.test(id) ? id : '';
}

/**
 * Remember the ID the social network gave a published post, then add or update its rule.
 * brokerPostId is the publishing service's own ID: the same value is not Meta's ID.
 * userId is set when a person typed the ID; then an owner or admin must stand behind a team rule.
 */
function recordPostRelease(db, postId, { platform, account = '', connectionId = null, providerPostId, brokerPostId = '', userId = null, now = new Date() }) {
  const metaPlatform = normalizeAutomationPlatform(platform);
  if (!metaPlatform) return null;
  const raw = String(providerPostId ?? '').trim();
  const id = raw === String(brokerPostId ?? '').trim() ? '' : metaPostId(metaPlatform, raw);
  const conn = connectionId
    ? db.prepare('SELECT id, workspace_id, handle, external_account_id FROM social_connections WHERE id = ?').get(connectionId) : null;
  const post = db.prepare('SELECT id, workspace_id, comment_dm FROM posts WHERE id = ?').get(postId);
  if (!post) return null;
  if (userId && post.workspace_id && !isManager(db, post.workspace_id, userId)) setRulePerson(db, post, userId);
  // An ID typed later keeps the account the post was published with.
  const before = conn ? null : db.prepare('SELECT * FROM post_releases WHERE post_id = ? AND platform = ?').get(post.id, metaPlatform);
  if (conn || before || raw) db.prepare(
    `INSERT OR REPLACE INTO post_releases
       (post_id, workspace_id, connection_id, platform, external_account_id, handle, provider_post_id, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(post.id, (conn || before || post).workspace_id ?? null, conn ? conn.id : before?.connection_id ?? null, metaPlatform,
    String((conn || before)?.external_account_id || ''), String((conn || before)?.handle || account || ''), id, new Date(now).toISOString());
  return syncPostRule(db, post.id, { now });
}

// Messages need a direct Meta connection. A post published through a publishing service has
// another connection row for the same account, so look for the same account in the same place.
function findSendingConnection(db, post, platform, release, target, existing) {
  const spaces = post.workspace_id ? [post.workspace_id] : db.prepare(
    "SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND role IN ('admin', 'owner') ORDER BY workspace_id"
  ).all(post.user_id).map((r) => r.workspace_id);
  if (!spaces.length) return { workspaceId: null, connection: null };
  const rows = db.prepare(
    `SELECT id, workspace_id, platform, handle, external_account_id FROM social_connections
     WHERE provider = ? AND workspace_id IN (${spaces.map(() => '?').join(',')}) ORDER BY id`
  ).all(NATIVE_PROVIDER[platform], ...spaces).filter((r) => normalizeAutomationPlatform(r.platform) === platform);
  const page = platform === 'Facebook Page' && target.includes('_') ? target.split('_')[0] : '';
  const handle = normHandle(release?.handle || post.account);
  const same = rows.filter((r) => (page ? r.external_account_id === page
    : r.id === release?.connection_id
      || (release?.external_account_id && r.external_account_id === release.external_account_id)
      || !handle || normHandle(r.handle) === handle));
  const home = [release?.workspace_id, existing?.workspace_id].find((id) => spaces.includes(id)) ?? null;
  const exact = same.filter((r) => r.id === release?.connection_id);
  const near = same.filter((r) => r.workspace_id === home);
  const pick = [exact, near, same].find((list) => list.length === 1);
  return { workspaceId: pick ? pick[0].workspace_id : home || spaces[0], connection: pick ? pick[0] : null };
}

// What the rule of a post should be now. `reason` is empty when it may run.
function planPostRule(db, post, { now = new Date(), existing = null } = {}) {
  const rule = storedRule(post.comment_dm);
  if (!rule) return null;
  const platform = normalizeAutomationPlatform(post.platform);
  const plan = { rule, platform, target: '', workspaceId: post.workspace_id || null, connection: null, state: 'paused', reason: '' };
  if (!platform) return { ...plan, reason: REASONS.platform };

  const words = rule.match === 'any' ? [] : String(rule.words || '').split(',').map((w) => w.trim()).filter(Boolean);
  const message = rule.link && !rule.message.includes(rule.link) ? [rule.message, rule.link].filter(Boolean).join('\n\n') : rule.message;
  Object.assign(plan, { words, message });
  const release = db.prepare('SELECT * FROM post_releases WHERE post_id = ? AND platform = ?').get(post.id, platform);
  plan.target = release?.provider_post_id || metaPostId(platform, post.release_id)
    || (!release && existing?.platform === platform && existing.target_post_id) || '';

  if (!rule.on) plan.reason = REASONS.off;
  else if (post.post_type === 'story') plan.reason = REASONS.story;
  else if (rule.match !== 'any' && !words.length) plan.reason = REASONS.words;
  else if (platform === 'Instagram' && Buffer.byteLength(message, 'utf8') > INSTAGRAM_MESSAGE_BYTES) plan.reason = REASONS.tooLong;
  else if (post.workspace_id && !isManager(db, post.workspace_id, rule.by)) plan.reason = REASONS.role;

  if (!plan.target) {
    if (plan.reason) return plan;
    return { ...plan, state: 'waiting', reason: release || post.status === 'posted' ? REASONS.noId(platform) : REASONS.notPublished };
  }

  const found = findSendingConnection(db, post, platform, release, plan.target, existing);
  plan.workspaceId = found.workspaceId;
  plan.connection = found.connection;
  if (!plan.connection && existing?.connection_id && (!post.workspace_id || existing.workspace_id === post.workspace_id)) {
    // Someone chose the account for this rule by hand.
    plan.connection = db.prepare('SELECT id, workspace_id, external_account_id FROM social_connections WHERE id = ? AND workspace_id = ?')
      .get(existing.connection_id, existing.workspace_id) || null;
    if (plan.connection) plan.workspaceId = plan.connection.workspace_id;
  }
  if (!plan.reason) {
    if (!plan.connection) plan.reason = REASONS.noAccount(platform);
    else if (!isManager(db, plan.workspaceId, rule.by)) plan.reason = REASONS.role;
    else if (!boundMetaAutomationConnection(db, {
      workspace_id: plan.workspaceId, platform, connection_id: plan.connection.id, send_dm: true,
    }, new Date(now), undefined)) plan.reason = REASONS.account(platform);
  }
  if (!plan.reason) plan.state = 'live';
  return plan;
}

// Add, update or pause the one rule of a post. Safe to call again at any time.
function syncPostRule(db, postId, { now = new Date() } = {}) {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) return null;
  const existing = db.prepare('SELECT * FROM automations WHERE post_id = ?').get(post.id);
  // Made in the rule form for a post that never had a rule of its own.
  if (post.comment_dm === null) return existing?.id ?? null;
  const plan = planPostRule(db, post, { now, existing });
  const nowIso = new Date(now).toISOString();
  if (!plan || !plan.target || !plan.workspaceId) {
    if (existing) {
      db.prepare('UPDATE automations SET enabled = 0, blocked_reason = ?, updated_at = ? WHERE id = ?')
        .run(plan ? plan.reason || REASONS.noAccount(plan.platform) : REASONS.removed, nowIso, existing.id);
    }
    return existing?.id ?? null;
  }
  if (!existing && !plan.rule.on) return null;

  // A rule someone paused by hand stays paused until it is switched off and on again.
  const heldByHand = existing && !existing.enabled && existing.blocked_reason === PAUSED_BY_HAND && plan.rule.on;
  const row = {
    workspace_id: plan.workspaceId,
    user_id: plan.rule.by && db.prepare('SELECT id FROM users WHERE id = ?').get(plan.rule.by)?.id || null,
    platform: plan.platform,
    connection_id: plan.connection?.id ?? null,
    channel_key: plan.connection ? `${plan.platform}:${plan.connection.external_account_id}` : '',
    target_post_id: plan.target,
    match_type: plan.rule.match === 'any' ? 'any_comment' : 'keyword_contains',
    whole_word: 1,
    keywords_json: JSON.stringify(plan.words),
    dm_templates_json: JSON.stringify([plan.message]),
    public_reply_templates_json: JSON.stringify(replyLines(plan.rule.reply)),
    send_dm: 1,
    send_public_reply: replyLines(plan.rule.reply).length ? 1 : 0,
    enabled: !plan.reason && !heldByHand ? 1 : 0,
    blocked_reason: heldByHand ? PAUSED_BY_HAND : plan.reason,
    updated_at: nowIso,
  };
  if (existing) {
    db.prepare(`UPDATE automations SET ${Object.keys(row).map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
      .run(...Object.values(row), existing.id);
    return existing.id;
  }
  const added = { id: `auto_${crypto.randomBytes(9).toString('hex')}`, post_id: post.id, name: `Comment to DM, post ${post.id}`, created_at: nowIso, ...row };
  db.prepare(`INSERT INTO automations (${Object.keys(added).join(', ')}) VALUES (${Object.keys(added).map(() => '?').join(', ')})`)
    .run(...Object.values(added));
  return added.id;
}

// True when a save changes the rule. A paused rule is looked at again too: its account may be connected now.
function postRuleChanged(db, before, data) {
  return ['comment_dm', 'platform', 'account', 'post_type', 'workspace_id'].some((f) => data[f] !== undefined && data[f] !== before[f])
    || Boolean(data.comment_dm && db.prepare('SELECT 1 FROM automations WHERE post_id = ? AND enabled = 0').get(before.id));
}

// An owner or admin enables the rule of a post in the rule list, so the next save keeps it on.
function approvePostRule(db, postId, userId) {
  const post = db.prepare('SELECT id, workspace_id, comment_dm FROM posts WHERE id = ?').get(postId);
  const next = post && takeOverCommentDm(db, post.comment_dm, post.workspace_id, userId);
  if (post && next !== post.comment_dm) db.prepare('UPDATE posts SET comment_dm = ? WHERE id = ?').run(next, post.id);
  // The account may have been connected after the rule was saved. Otherwise the text in the rule list stays.
  if (!db.prepare('SELECT connection_id FROM automations WHERE post_id = ?').get(postId)?.connection_id) syncPostRule(db, postId);
}

// The post a rule from the rule form belongs to. Only a post this person can see, and only one rule per post.
function postForRule(db, { postId, platform, workspaceId, userId }) {
  if (postId === undefined || postId === null || postId === '') return null;
  const post = /^[1-9]\d{0,14}$/.test(String(postId)) && db.prepare('SELECT id, user_id, workspace_id, platform FROM posts WHERE id = ?').get(Number(postId));
  if (!post || (post.workspace_id ? post.workspace_id !== workspaceId : post.user_id !== userId)) throw new Error('Post not found.');
  if (normalizeAutomationPlatform(post.platform) !== normalizeAutomationPlatform(platform)) throw new Error('The rule and the post must use the same platform.');
  if (db.prepare('SELECT 1 FROM automations WHERE post_id = ?').get(post.id)) throw new Error('This post already has a rule. Change that rule.');
  return post.id;
}

// One line for every post with Comment to DM: is it live, paused or waiting, and why.
function listPostRules(db, { workspaceId, userId, now = new Date() }) {
  const mine = "p.comment_dm <> '' AND (p.workspace_id = ? OR (p.workspace_id IS NULL AND p.user_id = ?))";
  const rules = new Map(db.prepare(`SELECT a.* FROM automations a JOIN posts p ON p.id = a.post_id WHERE ${mine}`)
    .all(workspaceId, userId).map((rule) => [rule.post_id, rule]));
  return db.prepare(
    `SELECT p.id, p.user_id, p.workspace_id, p.platform, p.account, p.post_type, p.status, p.release_id, p.comment_dm
     FROM posts p WHERE ${mine} ORDER BY p.id DESC`
  ).all(workspaceId, userId).map((post) => {
    const rule = rules.get(post.id);
    if (rule) return { post_id: post.id, automation_id: rule.id, ...ruleState(db, rule, now) };
    const plan = planPostRule(db, post, { now });
    if (!plan) return null;
    return { post_id: post.id, automation_id: null,
      state: plan.state === 'live' ? 'paused' : plan.state, reason: plan.reason || REASONS.missing };
  }).filter(Boolean);
}

// An enabled rule is live only while its account can still send.
function ruleState(db, rule, now = new Date()) {
  if (!rule.enabled) return { state: 'paused', reason: rule.blocked_reason || PAUSED_BY_HAND };
  const conn = boundMetaAutomationConnection(db, rule, new Date(now), undefined);
  return conn ? { state: 'live', reason: '' } : { state: 'paused', reason: INELIGIBLE_META_AUTOMATION };
}

module.exports = {
  cleanCommentDm,
  stampCommentDm,
  switchedOffCommentDm,
  postForRule,
  takeOverCommentDm,
  recordPostRelease,
  syncPostRule,
  postRuleChanged,
  approvePostRule,
  listPostRules,
  ruleState,
};
