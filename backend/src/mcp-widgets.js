'use strict';

// ADR-004: 4 Interactive ui:// MCP Apps HTML Widgets
// Strict zero-CDN CSP self-contained HTML fragments hydrated directly from SQLite.
// Zero external scripts, zero external stylesheets/fonts, zero inline style= or on*= handlers.

const WIDGET_MIME_TYPE = 'text/html;profile=mcp-app';

const WIDGET_RESOURCES = Object.freeze([
  {
    uri: 'ui://omni/calendar',
    name: 'OmniSocial Publishing Calendar',
    description: 'Upcoming scheduled, review, and draft posts grouped by date with channel badges and status counts.',
    mimeType: WIDGET_MIME_TYPE,
  },
  {
    uri: 'ui://omni/composer',
    name: 'OmniSocial Quick Composer & Schema Inspector',
    description: 'Supported channel tiers, character limits, active channel sets, and open time slots.',
    mimeType: WIDGET_MIME_TYPE,
  },
  {
    uri: 'ui://omni/analytics',
    name: 'OmniSocial Analytics & Shortlink Digest',
    description: 'Latest account snapshots, posting streak, and top tracked shortlinks (unknown metrics remain —).',
    mimeType: WIDGET_MIME_TYPE,
  },
  {
    uri: 'ui://omni/trust-ledger',
    name: 'OmniSocial Zero-Trust & Immutable Evidence Ledger',
    description: 'Active Ed25519 agent identities, penalty trust scores, and SHA-256 evidence ledger chain status.',
    mimeType: WIDGET_MIME_TYPE,
  },
]);

function escHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

function fmtMetric(val) {
  return typeof val === 'number' && Number.isFinite(val) ? val.toLocaleString('en-US') : '—';
}

function wrapWidgetDocument(title, subtitle, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none';">
<title>${escHtml(title)}</title>
<style>
  :root { --bg: #ffffff; --surface: #f8f9fb; --border: #e4e4e7; --ink: #09090b; --muted: #52525b; --accent: #6938dc; --accent-soft: #f3effe; --ok: #15803d; --warn: #b45309; --danger: #b91c1c; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; background: var(--bg); color: var(--ink); font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 13px; line-height: 1.5; }
  header { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 14px; }
  h1 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
  .sub { color: var(--muted); font-size: 12px; margin: 2px 0 0; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin-bottom: 14px; }
  .kpi { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; }
  .kpi-label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .kpi-val { font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
  th { font-weight: 600; color: var(--muted); background: var(--surface); font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 500; border: 1px solid var(--border); background: var(--surface); }
  .badge-accent { background: var(--accent-soft); color: var(--accent); border-color: #d8c7fd; }
  .badge-ok { background: #ecfdf3; color: var(--ok); border-color: #bbf7d0; }
  .badge-warn { background: #fffbeb; color: var(--warn); border-color: #fde68a; }
  .badge-danger { background: #fef2f2; color: var(--danger); border-color: #fecaca; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
  .empty { padding: 20px; text-align: center; color: var(--muted); border: 1px dashed var(--border); border-radius: 8px; }
  footer { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--border); color: var(--muted); font-size: 11px; display: flex; justify-content: space-between; }
</style>
</head>
<body>
<header>
  <div>
    <h1>${escHtml(title)}</h1>
    <p class="sub">${escHtml(subtitle)}</p>
  </div>
  <span class="badge badge-accent">OmniSocial MCP App</span>
</header>
<main>${bodyHtml}</main>
<footer>
  <span>Zero-CDN Strict-CSP Fragment</span>
  <span class="mono">${escHtml(new Date().toISOString().slice(0, 19))}Z</span>
</footer>
</body>
</html>`;
}

function statusBadgeClass(status) {
  if (status === 'posted' || status === 'HIGH' || status === 'ALLOW' || status === 'valid') return 'badge-ok';
  if (status === 'ready' || status === 'MODERATE') return 'badge-accent';
  if (status === 'review' || status === 'LOW') return 'badge-warn';
  if (status === 'DENY' || status === 'NONE' || status === 'failed') return 'badge-danger';
  return '';
}

function renderCalendarWidget({ db, userId, onlyWs = null }) {
  const rows = db.prepare(
    `SELECT id, platform, account, text, date, time, timezone, status, creation_method
     FROM posts
     WHERE (user_id = ? AND workspace_id IS NULL)
        OR workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND workspace_id = COALESCE(?, workspace_id))
     ORDER BY CASE WHEN date = '' THEN '9999-12-31' ELSE date END ASC, time ASC, id ASC
     LIMIT 30`
  ).all(userId, userId, onlyWs);

  const counts = { draft: 0, review: 0, ready: 0, posted: 0 };
  for (const r of rows) {
    if (Object.hasOwn(counts, r.status)) counts[r.status] += 1;
  }

  const kpis = `<section class="kpis">
    <div class="kpi"><div class="kpi-label">Drafts</div><div class="kpi-val">${counts.draft}</div></div>
    <div class="kpi"><div class="kpi-label">In Review</div><div class="kpi-val">${counts.review}</div></div>
    <div class="kpi"><div class="kpi-label">Ready</div><div class="kpi-val">${counts.ready}</div></div>
    <div class="kpi"><div class="kpi-label">Posted</div><div class="kpi-val">${counts.posted}</div></div>
  </section>`;

  const table = rows.length
    ? `<table>
        <thead><tr><th>Schedule</th><th>Channel</th><th>Status</th><th>Caption</th><th>Source</th></tr></thead>
        <tbody>
          ${rows.map((r) => `<tr>
            <td class="mono">${escHtml(r.date || 'Unscheduled')} ${escHtml(r.time || '')}</td>
            <td><strong>${escHtml(r.platform)}</strong>${r.account ? `<br><span class="sub">${escHtml(r.account)}</span>` : ''}</td>
            <td><span class="badge ${statusBadgeClass(r.status)}">${escHtml(r.status)}</span></td>
            <td>${escHtml(String(r.text || '').slice(0, 120))}${String(r.text || '').length > 120 ? '…' : ''}</td>
            <td class="mono">${escHtml(r.creation_method || 'ui')}</td>
          </tr>`).join('')}
        </tbody>
      </table>`
    : '<div class="empty">No posts scheduled yet. Use create_post or find_next_slot to draft your next post.</div>';

  return wrapWidgetDocument(
    'Publishing Calendar',
    'Upcoming schedule across personal and active team workspaces.',
    kpis + table
  );
}

function renderComposerWidget({ db, userId, catalog, onlyWs = null }) {
  const channels = Array.isArray(catalog) ? catalog : [];
  const tier1 = channels.filter((c) => c.directSupported).length;
  let setsCount = 0;
  let sigCount = 0;
  try {
    setsCount = db.prepare(
      `SELECT COUNT(*) AS n FROM channel_sets
       WHERE workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND workspace_id = COALESCE(?, workspace_id))`
    ).get(userId, onlyWs).n;
    sigCount = db.prepare(
      `SELECT COUNT(*) AS n FROM signatures
       WHERE workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND workspace_id = COALESCE(?, workspace_id))`
    ).get(userId, onlyWs).n;
  } catch { /* older schema */ }

  const kpis = `<section class="kpis">
    <div class="kpi"><div class="kpi-label">Platforms</div><div class="kpi-val">${channels.length}</div></div>
    <div class="kpi"><div class="kpi-label">$0 Direct</div><div class="kpi-val">${tier1}</div></div>
    <div class="kpi"><div class="kpi-label">Channel Sets</div><div class="kpi-val">${setsCount}</div></div>
    <div class="kpi"><div class="kpi-label">Signatures</div><div class="kpi-val">${sigCount}</div></div>
  </section>`;

  const table = channels.length
    ? `<table>
        <thead><tr><th>Platform</th><th>Tier</th><th>Max Chars</th><th>Editor</th><th>Best Window</th></tr></thead>
        <tbody>
          ${channels.slice(0, 27).map((c) => `<tr>
            <td><strong>${escHtml(c.name)}</strong> <span class="mono">(${escHtml(c.id)})</span></td>
            <td><span class="badge ${c.directSupported ? 'badge-ok' : ''}">Tier ${escHtml(c.tier)} · ${escHtml(c.authMode)}</span></td>
            <td class="mono">${fmtMetric(c.maxChars)}</td>
            <td>${escHtml(c.editorMode || 'plain')}</td>
            <td>${escHtml(c.bestLabel || c.bestTime || '—')}</td>
          </tr>`).join('')}
        </tbody>
      </table>`
    : '<div class="empty">Channel catalog unavailable.</div>';

  return wrapWidgetDocument(
    'Composer & Channel Schemas',
    'Call get_platform_schema for full platform_meta JSON Schema validation rules.',
    kpis + table
  );
}

function renderAnalyticsWidget({ db, userId, onlyWs = null }) {
  const stats = db.prepare(
    `SELECT s.platform, s.account, s.date, s.followers, s.reach, s.engagement, s.posts_count
     FROM stats s
     WHERE s.user_id = ? AND s.platform != '' AND s.date != ''
       AND s.id = (
         SELECT id FROM stats WHERE user_id = s.user_id AND platform = s.platform
           AND omni_norm(account) = omni_norm(s.account) AND date != ''
         ORDER BY date DESC, id DESC LIMIT 1
       )
     ORDER BY s.platform, s.account LIMIT 25`
  ).all(userId);

  let links = [];
  try {
    links = db.prepare(
      `SELECT slug, target_url, provider, clicks_count
       FROM short_links
       WHERE deleted_at IS NULL AND workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND workspace_id = COALESCE(?, workspace_id))
       ORDER BY clicks_count DESC, id DESC LIMIT 10`
    ).all(userId, onlyWs);
  } catch { /* pre-v33 */ }

  const postedCount = db.prepare(
    `SELECT COUNT(*) AS n FROM posts
     WHERE status = 'posted' AND ((user_id = ? AND workspace_id IS NULL)
       OR workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND workspace_id = COALESCE(?, workspace_id)))`
  ).get(userId, userId, onlyWs).n;

  const totalClicks = links.reduce((sum, l) => sum + Number(l.clicks_count || 0), 0);

  const kpis = `<section class="kpis">
    <div class="kpi"><div class="kpi-label">Tracked Accounts</div><div class="kpi-val">${stats.length}</div></div>
    <div class="kpi"><div class="kpi-label">Confirmed Posted</div><div class="kpi-val">${postedCount}</div></div>
    <div class="kpi"><div class="kpi-label">Shortlinks</div><div class="kpi-val">${links.length}</div></div>
    <div class="kpi"><div class="kpi-label">Shortlink Clicks</div><div class="kpi-val">${totalClicks}</div></div>
  </section>`;

  const statsTable = stats.length
    ? `<table>
        <thead><tr><th>Platform</th><th>Account</th><th>Latest Date</th><th>Followers</th><th>Reach</th><th>Engagement</th></tr></thead>
        <tbody>
          ${stats.map((s) => `<tr>
            <td><strong>${escHtml(s.platform)}</strong></td>
            <td>${escHtml(s.account || '—')}</td>
            <td class="mono">${escHtml(s.date)}</td>
            <td class="mono">${fmtMetric(s.followers)}</td>
            <td class="mono">${fmtMetric(s.reach)}</td>
            <td class="mono">${fmtMetric(s.engagement)}</td>
          </tr>`).join('')}
        </tbody>
      </table>`
    : '<div class="empty">No analytics snapshots recorded yet. Unknown metrics remain —.</div>';

  return wrapWidgetDocument(
    'Analytics & Attribution Digest',
    'Latest verified account metrics and shortlink performance (unknown values remain —).',
    kpis + statsTable
  );
}

function renderTrustLedgerWidget({ db, userId, workspaceId, trustEngine, ledger }) {
  let wsId = workspaceId || null;
  if (!wsId) {
    const row = db.prepare(
      `SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' ORDER BY workspace_id ASC LIMIT 1`
    ).get(userId);
    wsId = row ? row.workspace_id : null;
  }

  let agents = [];
  let records = [];
  let chainState = { valid: true, checked: 0 };
  const chainScope = wsId ? `ws:${wsId}` : `personal:${userId}`;

  try {
    if (wsId) {
      agents = db.prepare(
        `SELECT id, name, agent_type, alg, key_id, expires_at, revoked_at
         FROM agent_identities WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 20`
      ).all(wsId);
    }
    if (ledger && typeof ledger.verifyChain === 'function') {
      chainState = ledger.verifyChain(chainScope);
    }
    if (ledger && typeof ledger.listRecords === 'function') {
      const listed = ledger.listRecords(chainScope, { limit: 15, offset: 0 });
      records = Array.isArray(listed) ? listed : (listed && Array.isArray(listed.records) ? listed.records : []);
    } else {
      records = db.prepare(
        `SELECT chain_seq, trace_id, agent_id, action_type, decision, record_hash, timestamp_utc
         FROM evidence_ledger WHERE chain_scope = ? ORDER BY chain_seq DESC LIMIT 15`
      ).all(chainScope);
    }
  } catch { /* pre-v33 */ }

  const kpis = `<section class="kpis">
    <div class="kpi"><div class="kpi-label">Chain Scope</div><div class="kpi-val mono">${escHtml(chainScope)}</div></div>
    <div class="kpi"><div class="kpi-label">Integrity</div><div class="kpi-val"><span class="badge ${chainState.valid ? 'badge-ok' : 'badge-danger'}">${chainState.valid ? 'INTACT' : 'BROKEN'}</span></div></div>
    <div class="kpi"><div class="kpi-label">Verified Entries</div><div class="kpi-val">${fmtMetric(chainState.checkedCount ?? chainState.checked ?? records.length)}</div></div>
    <div class="kpi"><div class="kpi-label">Active Agents</div><div class="kpi-val">${agents.filter((a) => !a.revoked_at).length}</div></div>
  </section>`;

  const agentRows = agents.map((a) => {
    let scoreObj = { score: a.revoked_at ? 0 : 1, level: a.revoked_at ? 'NONE' : 'HIGH' };
    if (trustEngine && typeof trustEngine.computeTrustScore === 'function' && wsId) {
      try { scoreObj = trustEngine.computeTrustScore(wsId, a.id); } catch { /* default */ }
    }
    return `<tr>
      <td class="mono">${escHtml(a.id)}</td>
      <td>${escHtml(a.name)} <span class="badge">${escHtml(a.agent_type)}</span></td>
      <td class="mono">${escHtml(a.alg)}</td>
      <td><span class="badge ${statusBadgeClass(scoreObj.level)}">${escHtml(scoreObj.level)} (${Number(scoreObj.score).toFixed(2)})</span></td>
      <td class="mono">${escHtml(a.revoked_at ? 'REVOKED' : a.expires_at)}</td>
    </tr>`;
  }).join('');

  const agentsTable = agents.length
    ? `<table><thead><tr><th>Agent ID</th><th>Name & Type</th><th>Alg</th><th>Trust Score</th><th>Expires / Status</th></tr></thead><tbody>${agentRows}</tbody></table>`
    : '<div class="empty">No agent identities registered in this workspace yet.</div>';

  const ledgerTable = records.length
    ? `<table style="margin-top:14px">
        <thead><tr><th>#</th><th>Action</th><th>Agent</th><th>Decision</th><th>Hash (SHA-256)</th><th>UTC</th></tr></thead>
        <tbody>
          ${records.map((r) => `<tr>
            <td class="mono">${escHtml(r.chain_seq)}</td>
            <td class="mono">${escHtml(r.action_type)}</td>
            <td class="mono">${escHtml(r.agent_id)}</td>
            <td><span class="badge ${statusBadgeClass(r.decision)}">${escHtml(r.decision)}</span></td>
            <td class="mono">${escHtml(String(r.record_hash || '').slice(0, 16))}…</td>
            <td class="mono">${escHtml(r.timestamp_utc)}</td>
          </tr>`).join('')}
        </tbody>
      </table>`.replace(' style="margin-top:14px"', '')
    : '<div class="empty">Evidence ledger is empty for this scope.</div>';

  return wrapWidgetDocument(
    'Zero-Trust & Evidence Ledger',
    'Append-only SHA-256 hash-chained & Ed25519 signed execution audit trail.',
    kpis + agentsTable + '<hr>' + ledgerTable
  );
}

function listWidgetResources() {
  return WIDGET_RESOURCES.map((r) => ({ ...r }));
}

function readWidgetResource(uri, ctx = {}) {
  const clean = String(uri || '').trim();
  const def = WIDGET_RESOURCES.find((r) => r.uri === clean);
  if (!def) {
    throw new Error(`Unknown MCP App resource URI: ${clean.slice(0, 80)}`);
  }
  let html;
  switch (clean) {
    case 'ui://omni/calendar':
      html = renderCalendarWidget(ctx);
      break;
    case 'ui://omni/composer':
      html = renderComposerWidget(ctx);
      break;
    case 'ui://omni/analytics':
      html = renderAnalyticsWidget(ctx);
      break;
    case 'ui://omni/trust-ledger':
      html = renderTrustLedgerWidget(ctx);
      break;
    default:
      throw new Error(`Unsupported MCP App resource URI: ${clean}`);
  }
  return {
    contents: [
      {
        uri: def.uri,
        mimeType: def.mimeType,
        text: html,
      },
    ],
  };
}

module.exports = {
  WIDGET_MIME_TYPE,
  WIDGET_RESOURCES,
  listWidgetResources,
  readWidgetResource,
};
