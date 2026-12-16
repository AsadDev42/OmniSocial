'use strict';

const { memberRole } = require('./connect-team');
const READ_ROLES = new Set(['owner', 'admin', 'editor']);
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const KEY = /^[!-~]{32,512}$/;
const MAX_BODY = 2 * 1024 * 1024;

function config(source = process.env) {
  const workspace = source.OMNI_WHATSAPP_WORKSPACE_ID;
  const installation = source.OMNI_WHATSAPP_INSTALLATION_ID;
  const key = source.OMNI_WHATSAPP_SERVICE_KEY;
  const url = source.OMNI_WHATSAPP_SERVICE_URL;
  if (!/^[1-9]\d{0,14}$/.test(workspace || '') || !ID.test(installation || '') || !KEY.test(key || '')) return null;
  try {
    const base = new URL(url);
    if (base.username || base.password || base.search || base.hash || base.pathname !== '/') return null;
    if (base.protocol !== 'https:' && !(base.protocol === 'http:' && ['127.0.0.1', '[::1]', 'localhost'].includes(base.hostname))) return null;
    return { workspace, installation, key, origin: base.origin };
  } catch { return null; }
}

async function readJson(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Missing response');
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) {
        await reader.cancel();
        throw new Error('Response above limit');
      }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const select = (row, text, bool = [], numbers = []) => {
  const projected = {};
  for (const key of text) if (typeof row[key] === 'string') projected[key] = row[key];
  for (const key of bool) if (typeof row[key] === 'boolean') projected[key] = row[key];
  for (const key of numbers) if (Number.isSafeInteger(row[key]) && row[key] >= 0) projected[key] = row[key];
  return projected;
};
const dryRunId = id => /^(stub-msg-|dryrun-)/.test(id);
const outboundStatus = new Set(['queued','accepted','sent','delivered','read','failed']);
const normalizeStatus = status => status === 'sent' ? 'accepted' : status;
const allowedMessage = (row, id) => row && typeof row.id === 'string' && row.id.length > 0 &&
  row.conversationId === id && ['inbound', 'outbound'].includes(row.direction);

function ensureMetaTable(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS whatsapp_thread_meta (
      workspace_id INTEGER NOT NULL,
      conversation_id TEXT NOT NULL,
      assignee TEXT NOT NULL DEFAULT '',
      assignee_member_id INTEGER,
      human_takeover INTEGER NOT NULL DEFAULT 0,
      updated_by INTEGER,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (workspace_id, conversation_id)
    )
  `);
  if (!db.prepare('PRAGMA table_info(whatsapp_thread_meta)').all().some(col => col.name === 'assignee_member_id')) {
    db.exec('ALTER TABLE whatsapp_thread_meta ADD COLUMN assignee_member_id INTEGER');
  }
}

function registerWhatsAppInbox(app, db, { requireAuth, env, fetchImpl = fetch }) {
  ensureMetaTable(db);
  const binding = config(env);
  const guard = (req, res, { needConversation = false } = {}) => {
    res.set('Cache-Control', 'no-store');
    const { id, conversationId } = req.params;
    const reject = (status, code, error) => { res.status(status).json({ code, error }); return null; };
    const canRead = () => READ_ROLES.has(memberRole(db, Number(id), req.userId));
    if (!/^[1-9]\d{0,14}$/.test(id) || !canRead()) return reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
    if (!binding || binding.workspace !== id) return reject(503, 'whatsapp_unavailable', 'WhatsApp inbox is not configured for this workspace.');
    if ((needConversation || conversationId !== undefined) && !ID.test(conversationId || '')) {
      return reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.');
    }
    return { id, wsNum: Number(id), conversationId, canRead, reject };
  };

  const teammates = db.prepare(`SELECT m.id, m.user_id, m.role,
    COALESCE(NULLIF(TRIM(u.name), ''), 'Teammate #' || m.id) AS name
    FROM workspace_members m JOIN users u ON u.id=m.user_id
    WHERE m.workspace_id=? AND m.status='active' AND m.role IN ('owner','admin','editor')
    ORDER BY name COLLATE NOCASE, m.id`);
  const roster = (ws, userId) => {
    const members = teammates.all(ws);
    const counts = new Map();
    for (const m of members) {
      const key = m.name.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return members.map(m => ({
      id: m.id, isMe: m.user_id === userId,
      label: counts.get(m.name.toLowerCase()) > 1 ? `${m.name} (${m.role} #${m.id})` : m.name,
    }));
  };
  const assignmentView = (saved, members) => {
    if (!saved?.assignee) return {};
    if (saved.assignee_member_id == null) return { assignee: saved.assignee, assigneeState: 'legacy' };
    const member = members.find(m => m.id === saved.assignee_member_id);
    return { assignee: member?.label || saved.assignee, assigneeMemberId: saved.assignee_member_id,
      assigneeState: member ? 'active' : 'inactive' };
  };

  async function read(req, res) {
    const ctx = guard(req, res);
    if (!ctx) return;
    const { wsNum, conversationId, canRead, reject } = ctx;
    const path = '/internal/omni-inbox/conversations' + (conversationId ? '/' + conversationId + '/messages' : '');
    try {
      const upstream = await fetchImpl(binding.origin + path, {
        method: 'GET', redirect: 'error', signal: AbortSignal.timeout(7000),
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer ' + binding.key,
          'X-Omni-Workspace-Id': binding.workspace,
          'X-Omni-Installation-Id': binding.installation,
        },
      });
      if (upstream.status === 404 && conversationId) return canRead() ? reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      if (!upstream.ok) return canRead() ? reject(502, 'whatsapp_unreachable', 'The WhatsApp service did not return the inbox. Try again.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      const payload = await readJson(upstream);
      const field = conversationId ? 'messages' : 'conversations';
      if (!Array.isArray(payload?.[field])) return canRead() ? reject(502, 'whatsapp_unreachable', 'The WhatsApp service did not return the inbox. Try again.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      if (!canRead()) return reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      const assignees = roster(wsNum, req.userId);
      const metaMap = new Map();
      if (!conversationId) {
        const metaRows = db.prepare('SELECT conversation_id, assignee, assignee_member_id, human_takeover FROM whatsapp_thread_meta WHERE workspace_id=?').all(wsNum);
        for (const m of metaRows) metaMap.set(m.conversation_id, m);
      }
      const rows = payload[field].map((row) => {
        if (conversationId) {
          if (!allowedMessage(row, conversationId)) throw new Error('Invalid message');
          const message = select(row, ['id', 'conversationId', 'direction', 'kind', 'body', 'status', 'timestamp']);
          if (row.direction === 'outbound') message.status = dryRunId(row.id) || row.status === 'dry_run'
            ? 'dry_run' : outboundStatus.has(row.status) ? normalizeStatus(row.status) : 'unconfirmed';
          return message;
        }
        if (!row || typeof row.id !== 'string' || !ID.test(row.id)) throw new Error('Invalid conversation');
        const out = select(row, ['id', 'displayName', 'state', 'lastMessageAt'], ['botMuted'], ['unreadCount']);
        if (row.botMuted === true) out.humanTakeover = true;
        const saved = metaMap.get(row.id);
        if (saved) {
          Object.assign(out, assignmentView(saved, assignees));
        }
        return out;
      });
      if (conversationId) {
        const saved = db.prepare('SELECT assignee, assignee_member_id, human_takeover FROM whatsapp_thread_meta WHERE workspace_id=? AND conversation_id=?').get(wsNum, conversationId);
        if (saved && (saved.assignee || saved.human_takeover)) {
          return res.json({ messages: rows, meta: { assignee: '', ...assignmentView(saved, assignees), humanTakeover: Boolean(saved.human_takeover) } });
        }
        return res.json({ messages: rows });
      }
      return res.json({ conversations: rows, assignees });
    } catch {
      return canRead() ? reject(502, 'whatsapp_unreachable', 'The WhatsApp service did not return the inbox. Try again.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
    }
  }

  function assign(req, res) {
    const ctx = guard(req, res, { needConversation: true });
    if (!ctx) return;
    const body = req.body;
    if (!body || Object.keys(body).length !== 1 ||
        !(Object.hasOwn(body, 'memberId') || body.assignee === '')) {
      return ctx.reject(400, 'invalid_assignee', 'Choose a teammate from this workspace or select Unassigned.');
    }
    const memberId = body.assignee === '' ? null : body.memberId;
    if (memberId !== null && (!Number.isSafeInteger(memberId) || memberId < 1)) {
      return ctx.reject(400, 'invalid_assignee', 'Choose a teammate from this workspace.');
    }
    const members = roster(ctx.wsNum, req.userId);
    const member = memberId === null ? null : members.find(m => m.id === memberId);
    if (memberId !== null && !member) return ctx.reject(409, 'unavailable_assignee', 'This teammate is no longer available. Refresh the inbox and choose someone else.');
    const label = member?.label || '';
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT human_takeover FROM whatsapp_thread_meta WHERE workspace_id=? AND conversation_id=?').get(ctx.wsNum, ctx.conversationId);
    const paused = existing ? existing.human_takeover : 0;
    db.prepare(`
      INSERT INTO whatsapp_thread_meta (workspace_id, conversation_id, assignee, assignee_member_id, human_takeover, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(workspace_id, conversation_id) DO UPDATE SET assignee=excluded.assignee, assignee_member_id=excluded.assignee_member_id,
        updated_by=excluded.updated_by, updated_at=excluded.updated_at
    `).run(ctx.wsNum, ctx.conversationId, label, memberId, paused, req.userId, now);
    return res.json({ conversationId: ctx.conversationId, assignee: label, assigneeMemberId: memberId,
      assigneeState: member ? 'active' : null, humanTakeover: Boolean(paused), updatedAt: now });
  }

  async function takeover(req, res) {
    const ctx = guard(req, res, { needConversation: true });
    if (!ctx) return;
    if (!req.body || typeof req.body.paused !== 'boolean') {
      return ctx.reject(400, 'invalid_takeover', 'Specify paused as true (take over) or false (resume automation).');
    }
    const humanTakeover = req.body.paused;
    const paused = humanTakeover ? 1 : 0;
    const rawReason = typeof req.body.reason === 'string'
      ? req.body.reason.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 240)
      : '';
    const reason = rawReason || (humanTakeover ? 'human_takeover' : 'automation_resumed');
    let companionSynced = false;
    if (binding && binding.origin) {
      try {
        const upstream = await fetchImpl(binding.origin + '/internal/omni-inbox/conversations/' + ctx.conversationId + '/takeover', {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(7000),
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + binding.key,
            'X-Omni-Workspace-Id': binding.workspace,
            'X-Omni-Installation-Id': binding.installation,
          },
          body: JSON.stringify({
            botMuted: Boolean(humanTakeover),
            reason,
            updatedBy: req.userId,
          }),
        });
        if (!ctx.canRead()) {
          if (upstream?.body) await upstream.body.cancel().catch(() => {});
          return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot update takeover in this inbox.');
        }
        if (upstream && upstream.ok) {
          const payload = await readJson(upstream);
          companionSynced = payload?.ok === true
            && payload.conversationId === ctx.conversationId
            && payload.botMuted === humanTakeover;
        } else if (upstream?.body) {
          await upstream.body.cancel().catch(() => {});
        }
      } catch {
        if (!ctx.canRead()) {
          return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot update takeover in this inbox.');
        }
        companionSynced = false;
      }
    }
    if (!ctx.canRead()) return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot update takeover in this inbox.');
    if (!companionSynced) return ctx.reject(502, 'whatsapp_takeover_unconfirmed',
      'The companion did not confirm the automation change. Refresh the inbox before trying again.');
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT assignee FROM whatsapp_thread_meta WHERE workspace_id=? AND conversation_id=?').get(ctx.wsNum, ctx.conversationId);
    const assignee = existing ? existing.assignee : '';
    db.prepare(`
      INSERT INTO whatsapp_thread_meta (workspace_id, conversation_id, assignee, human_takeover, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(workspace_id, conversation_id) DO UPDATE SET human_takeover=excluded.human_takeover, updated_by=excluded.updated_by, updated_at=excluded.updated_at
    `).run(ctx.wsNum, ctx.conversationId, assignee, paused, req.userId, now);
    return res.json({
      conversationId: ctx.conversationId,
      assignee,
      humanTakeover: Boolean(paused),
      companionSynced,
      updatedAt: now,
    });
  }

  async function reply(req, res) {
    const ctx = guard(req, res, { needConversation: true });
    if (!ctx) return;
    const body = req.body && typeof req.body.body === 'string' ? req.body.body.trim() : '';
    const mode = req.body && req.body.mode === 'template' ? 'template' : 'text';
    const templateName = req.body && typeof req.body.templateName === 'string' ? req.body.templateName.trim().slice(0, 80) : '';
    if (!body || body.length > 4096) {
      return ctx.reject(400, 'invalid_reply', 'Enter a reply between 1 and 4,096 characters.');
    }
    try {
      const upstream = await fetchImpl(binding.origin + '/internal/omni-inbox/conversations/' + ctx.conversationId + '/reply', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(7000),
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + binding.key,
          'X-Omni-Workspace-Id': binding.workspace,
          'X-Omni-Installation-Id': binding.installation,
        },
        body: JSON.stringify({ body, mode, ...(templateName ? { templateName } : {}) }),
      });
      if (!ctx.canRead()) return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot reply in this inbox.');
      if (upstream.status === 404) return ctx.reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.');
      if (!upstream.ok) return ctx.reject(502, 'whatsapp_reply_failed', 'WhatsApp companion rejected or could not send this reply.');
      const payload = await readJson(upstream);
      if (!ctx.canRead()) return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot reply in this inbox.');
      const valid = payload?.ok === true && payload.conversationId === ctx.conversationId
        && payload.mode === mode && typeof payload.id === 'string' && payload.id.trim().length > 0
        && typeof payload.timestamp === 'string' && Number.isFinite(Date.parse(payload.timestamp))
        && typeof payload.dryRun === 'boolean' && typeof payload.engine === 'string'
        && payload.engine.length > 0 && payload.dryRun === (payload.engine !== 'cloud-api')
        && (payload.dryRun || (!dryRunId(payload.id) && outboundStatus.has(payload.status)));
      if (!valid) return ctx.reject(502, 'whatsapp_reply_unconfirmed',
        'The companion did not confirm what happened to the reply. Refresh the conversation before trying again.');
      return res.status(201).json({
        conversationId: ctx.conversationId, mode, body, dryRun: payload.dryRun,
        status: payload.dryRun ? 'dry_run' : normalizeStatus(payload.status),
        id: payload.id, timestamp: payload.timestamp,
      });
    } catch {
      return ctx.canRead()
        ? ctx.reject(502, 'whatsapp_reply_failed', 'Reply outcome unconfirmed. Refresh the conversation before trying again.')
        : ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot reply in this inbox.');
    }
  }

  const root = '/api/workspaces/:id/whatsapp/inbox';
  app.get(root, requireAuth, read);
  app.get(root + '/:conversationId', requireAuth, read);
  app.post(root + '/:conversationId/assign', requireAuth, assign);
  app.post(root + '/:conversationId/takeover', requireAuth, takeover);
  app.post(root + '/:conversationId/reply', requireAuth, reply);
}
module.exports = { registerWhatsAppInbox };
