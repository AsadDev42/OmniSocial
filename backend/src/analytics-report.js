const {createHash} = require('node:crypto');
const {normalizeHandle} = require('./db');

const METRICS = Object.freeze([
  ['followers','Followers'], ['reach','Reach'], ['engagement','Engagement'], ['posts_count','Posts'],
]);

function snapshotDigest(rows) {
  const tuples = rows.map(r => [r.date,r.platform,r.account || '',r.followers,r.reach,
    r.engagement,r.posts_count,r.source]);
  return createHash('sha256').update(JSON.stringify(tuples)).digest('hex');
}

function reportMetrics(rows) {
  // Use each series' newest observation regardless of report sort. When two
  // observations share a date, prefer the highest numeric id (falling back to
  // first-seen order when id is absent). Normalize handles before excluding
  // overlapping platform totals so whitespace or bare "@" never double-counts.
  const latest = new Map(), named = new Set();
  for (const row of rows) {
    const handle = normalizeHandle(row.account);
    const key = row.platform + '\n' + handle;
    if (handle) named.add(row.platform);
    const prev = latest.get(key);
    const newerDate = !prev || prev.date < row.date;
    const sameDateNewerId = prev && prev.date === row.date
      && Number.isFinite(row.id) && Number.isFinite(prev.id) && row.id > prev.id;
    if (newerDate || sameDateNewerId) latest.set(key, row);
  }
  const included = [...latest.values()].filter(r => normalizeHandle(r.account) || !named.has(r.platform));
  return {
    metrics: METRICS.map(([key,label]) => {
      const recorded = included.filter(r => r[key] != null);
      return {label, total:recorded.length ? recorded.reduce((n,r) => n + r[key], 0) : null,
        reporting:recorded.length, groups:included.length};
    }),
    excludedTotals:included.length !== latest.size,
  };
}

function reportScopeLabels(rows,{platform,account,accounts}) {
  const networks=accounts?new Set(accounts.map(([network])=>network)):null;
  return {
    platformLabel:platform || (networks ? (networks.size===1 ? [...networks][0] : 'Selected networks') : 'All platforms'),
    accountLabel:accounts ? accounts.length+' selected accounts'
      : account===undefined ? 'All accounts and platform totals' : rows[0].account||'Platform total',
  };
}

module.exports = {METRICS, reportMetrics, snapshotDigest, reportScopeLabels};
