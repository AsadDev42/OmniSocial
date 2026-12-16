const {createHash} = require('node:crypto');
const {normalizeHandle} = require('./db');

// Punctuation from handles/search text must not create an image, link, HTML,
// new row or heading in a Markdown reader. Preserve non-Latin names.
function asText(s) {
  return String(s).replace(/[\p{Cc}\p{Zl}\p{Zp}\u202A-\u202E\u2066-\u2069]/gu, ' ')
    .replace(/[^\p{L}\p{M}\p{N} @-]/gu, ch => '&#' + ch.codePointAt(0) + ';');
}

function snapshotDigest(rows) {
  const tuples = rows.map(r => [r.date,r.platform,r.account || '',r.followers,r.reach,
    r.engagement,r.posts_count,r.source]);
  return createHash('sha256').update(JSON.stringify(tuples)).digest('hex');
}

function markdownReport(rows, {platform, account, q, sort, from, to}) {
  // Match Preview report: latest per series, not a sum of time snapshots.
  const latest = new Map(), named = new Set();
  for (const row of rows) {
    const key = row.platform + '\n' + normalizeHandle(row.account);
    if (row.account) named.add(row.platform);
    if (!latest.has(key) || latest.get(key).date < row.date) latest.set(key,row);
  }
  const included = [...latest.values()].filter(r => r.account || !named.has(r.platform));
  const metrics = [['followers','Followers'],['reach','Reach'],['engagement','Engagement'],['posts_count','Posts']];
  const lines = [
    '# OmniSocial performance report', '',
    'Platform: ' + asText(platform || 'All platforms'), '',
    'Account: ' + (account === undefined ? 'All accounts and platform totals' :
      asText(rows[0].account || 'Platform total')), '',
    'Dates: ' + (from ? from + ' to ' : 'Through ') + to + ' (Karachi time)', '',
    ...(q ? ['Search: ' + asText(q), ''] : []),
    'Order: ' + ({new:'Newest',followers:'Followers',reach:'Reach'})[sort] +
      ' · ' + rows.length + (rows.length === 1 ? ' observation' : ' observations'), '',
    '## Latest recorded metrics', '',
    '| Metric | Total | Groups reporting |',
    '| --- | ---: | ---: |',
  ];
  for (const [key,label] of metrics) {
    const recorded = included.filter(r => r[key] != null);
    const total = recorded.length ? recorded.reduce((n,r) => n + r[key], 0) : '—';
    lines.push('| ' + label + ' | ' + total + ' | ' + recorded.length + ' of ' + included.length + ' |');
  }
  lines.push('', 'Each group contributes its latest matching observation. Reach, engagement and posts are 7-day snapshots, not period totals.', '');
  if (included.length !== latest.size) {
    lines.push('Platform totals overlapping named accounts appear below but are excluded from the summary.', '');
  }
  lines.push('## Observations and sources', '',
    'Personal server records only. No provider was refreshed or verified. A dash means not recorded; 0 is a recorded zero.', '',
    '| Date | Platform | Account | Followers | Reach | Engagement | Posts | Source |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | --- |');
  for (const row of rows) {
    const fields = [row.date, row.platform, row.account || 'Platform total',
      ...metrics.map(([key]) => row[key] ?? '—'), row.source];
    lines.push('| ' + fields.map(v => v === '—' ? v : asText(v)).join(' | ') + ' |');
  }
  return lines.join('\n') + '\n';
}

module.exports = {markdownReport, snapshotDigest};
