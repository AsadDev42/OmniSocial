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
  // Use each series' newest observation regardless of report sort. For equal
  // dates the query supplied the newest id first. Don't sum overlapping totals.
  const latest = new Map(), named = new Set();
  for (const row of rows) {
    const key = row.platform + '\n' + normalizeHandle(row.account);
    if (row.account) named.add(row.platform);
    if (!latest.has(key) || latest.get(key).date < row.date) latest.set(key,row);
  }
  const included = [...latest.values()].filter(r => r.account || !named.has(r.platform));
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
