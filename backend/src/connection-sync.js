'use strict';
// "Sync posts and numbers" for one connected account: is it possible, is it on, and what did the last reading say.
// The switch is the column social_connections.sync_paused. live-analytics.js asks it before every reading.

/* Posting services such as BulkPublish keep the login themselves, so there is nothing to read with. */
function syncSupported(row) {
  if (!row || !row.access_token_enc) return false;
  const { getAdaptersMap } = require('./channels/registry');
  const { normalizePostPlatform } = require('./live-analytics');
  const platform = normalizePostPlatform(row.platform);
  const adapter = platform && getAdaptersMap()[platform];
  return Boolean(adapter && (typeof adapter.fetchAccountAnalytics === 'function' || typeof adapter.fetchPostAnalytics === 'function'));
}

const hasTable = (db, name) => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name));
const PROBLEMS = new Set(['try_later', 'reconnect', 'permission', 'not_found', 'upstream_error']);

/* Only what is stored: no reading yet means last_at is null, never a guess. */
function syncInfo(db, row) {
  const info = { supported: syncSupported(row), on: !row.sync_paused, last_at: null, problem: '' };
  if (!info.supported) return info;
  const times = [];
  if (hasTable(db, 'analytics_channel_snapshots')) {
    times.push(db.prepare('SELECT MAX(synced_at) AS at FROM analytics_channel_snapshots WHERE workspace_id = ? AND connection_id = ?').get(row.workspace_id, row.id).at);
  }
  // Written by the automatic post results (one line per account, key "a:<connection>").
  if (hasTable(db, 'analytics_reads')) {
    const read = db.prepare('SELECT status, reason, read_at FROM analytics_reads WHERE workspace_id = ? AND read_key = ?').get(row.workspace_id, `a:${row.id}`);
    if (read) {
      times.push(read.read_at);
      if (PROBLEMS.has(read.status)) info.problem = String(read.reason || '').slice(0, 200);
    }
  }
  const last = times.filter((t) => t && Number.isFinite(Date.parse(t))).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  if (last) info.last_at = new Date(Date.parse(last)).toISOString();
  return info;
}

module.exports = { syncSupported, syncInfo };
