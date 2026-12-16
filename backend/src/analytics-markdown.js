const {METRICS, reportMetrics, reportScopeLabels} = require('./analytics-report');

// Punctuation from handles/search text must not create an image, link, HTML,
// new row or heading in a Markdown reader. Preserve non-Latin names.
function asText(s) {
  return String(s).replace(/[\p{Cc}\p{Zl}\p{Zp}\u202A-\u202E\u2066-\u2069]/gu, ' ')
    .replace(/[^\p{L}\p{M}\p{N} @-]/gu, ch => '&#' + ch.codePointAt(0) + ';');
}

function markdownReport(rows, scope) {
  const {accounts,q,sort,from,to}=scope;
  const {platformLabel,accountLabel}=reportScopeLabels(rows,scope);
  const rollup = reportMetrics(rows);
  const lines = [
    '# OmniSocial performance report', '',
    'Platform: ' + asText(platformLabel), '',
    'Account: ' + asText(accountLabel), '',
    ...(accounts ? ['Selected pairs:', ...accounts.map(([platform,account])=>'- '+asText(platform)+' / '+asText(account)), ''] : []),
    'Dates: ' + (from ? from + ' to ' : 'Through ') + to + ' (Karachi time)', '',
    ...(q ? ['Search: ' + asText(q), ''] : []),
    'Order: ' + ({new:'Newest',followers:'Followers',reach:'Reach'})[sort] +
      ' · ' + rows.length + (rows.length === 1 ? ' observation' : ' observations'), '',
    '## Latest recorded metrics', '',
    '| Metric | Total | Groups reporting |',
    '| --- | ---: | ---: |',
  ];
  for (const metric of rollup.metrics) {
    lines.push('| ' + metric.label + ' | ' + (metric.total ?? '—') + ' | ' + metric.reporting + ' of ' + metric.groups + ' |');
  }
  lines.push('', 'Each group contributes its latest matching observation. Reach, engagement and posts are 7-day snapshots, not period totals.', '');
  if (rollup.excludedTotals) {
    lines.push('Platform totals overlapping named accounts appear below but are excluded from the summary.', '');
  }
  lines.push('## Observations and sources', '',
    'Personal server records only. No provider was refreshed or verified. A dash means not recorded; 0 is a recorded zero.', '',
    '| Date | Platform | Account | Followers | Reach | Engagement | Posts | Source |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | --- |');
  for (const row of rows) {
    const fields = [row.date, row.platform, row.account || 'Platform total',
      ...METRICS.map(([key]) => row[key] ?? '—'), row.source];
    lines.push('| ' + fields.map(v => v === '—' ? v : asText(v)).join(' | ') + ' |');
  }
  return lines.join('\n') + '\n';
}

module.exports = {markdownReport};
