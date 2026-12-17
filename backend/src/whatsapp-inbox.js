'use strict';
const { createHmac } = require('node:crypto');
const { rollbackIfActive } = require('./sqlite-transactions');
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const cancelBody = async (res) => { if (res?.body && typeof res.body.cancel === 'function') await res.body.cancel().catch(() => {}); };

const { memberRole, audit } = require('./connect-team');
const READ_ROLES = new Set(['owner', 'admin', 'editor']);
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const KEY = /^[A-Za-z0-9._~+/=-]{32,256}$/;
const MAX_BODY = 2 * 1024 * 1024;
const PAGE_SIZE = 100;
const pageCursor = value => typeof value === 'string' && value.length <= 1413 &&
  /^v1\.[A-Za-z0-9_-]{2,1366}\.[A-Za-z0-9_-]{43}$/.test(value);
const NOTE_LIMIT = 50;
const THREAD_META_LIMIT = 5000;
const NOTE_REQUEST = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const REPLY_IDEM = /^[A-Za-z0-9._:-]{8,128}$/;
const NOTE_CONTROLS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
const NOTE_ROLES = new Set(['owner', 'admin']);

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

function registerWhatsAppInbox(app, db, { requireAuth, env, fetchImpl = fetch }) {
  const binding = config(env);
  const guard = (req, res, { needConversation = false, managerOnly = false } = {}) => {
    res.set('Cache-Control', 'no-store');
    const { id, conversationId } = req.params;
    const reject = (status, code, error) => { res.status(status).json({ code, error }); return null; };
    const role = () => memberRole(db, Number(id), req.userId);
    const canRead = () => READ_ROLES.has(role());
    if (!/^[1-9]\d{0,14}$/.test(id) || !canRead()) return reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
    if (managerOnly && !NOTE_ROLES.has(role())) return reject(403, 'whatsapp_forbidden', 'Only workspace owners and admins can manage rule drafts.');
    if (!binding || binding.workspace !== id) return reject(503, 'whatsapp_unavailable', 'WhatsApp inbox is not configured for this workspace.');
    if ((needConversation || conversationId !== undefined) && !ID.test(conversationId || '')) {
      return reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.');
    }
    return { id, wsNum: Number(id), conversationId, canRead, role, reject };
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

  const stillSignedIn = (req, res) => {
    let allowed = false;
    requireAuth(req, res, () => { allowed = true; });
    return allowed;
  };
  const readCompanion = (conversationId, before) => fetchImpl(binding.origin + '/internal/omni-inbox/conversations'
    + (conversationId ? '/' + conversationId + '/messages' : '')
    + (before ? '?' + new URLSearchParams({ before }) : ''), {
    method: 'GET', redirect: 'error', signal: AbortSignal.timeout(7000),
    headers: {
      Accept: 'application/json',
      Authorization: 'Bearer ' + binding.key,
      'X-Omni-Workspace-Id': binding.workspace,
      'X-Omni-Installation-Id': binding.installation,
    }
  });
  const scopedNote = 'workspace_id=? AND origin=? AND installation=? AND conversation_id=?';
  const noteArgs = ctx => [ctx.wsNum, binding.origin, binding.installation, ctx.conversationId];
  const mayRemove = (ctx, userId, authorId) => userId === authorId || NOTE_ROLES.has(ctx.role());
  function teamNotes(ctx, userId) {
    return db.prepare(`SELECT n.id, n.author_id, n.text, n.created_at,
        CASE WHEN m.status='active' AND m.role IN('owner','admin','editor')
          THEN COALESCE(NULLIF(TRIM(u.name),''), 'Teammate') ELSE 'Former teammate' END AS author
        FROM whatsapp_team_notes n
        LEFT JOIN users u ON u.id=n.author_id
        LEFT JOIN workspace_members m ON m.workspace_id=n.workspace_id AND m.user_id=n.author_id AND m.status='active'
        WHERE n.workspace_id=? AND n.origin=? AND n.installation=? AND n.conversation_id=? AND n.removed_at IS NULL
        ORDER BY n.id LIMIT ${NOTE_LIMIT}`)
      .all(...noteArgs(ctx)).map(row => ({ id: row.id, text: row.text, author: row.author, createdAt: row.created_at,
        canRemove: mayRemove(ctx, userId, row.author_id) }));
  }

  async function read(req, res) {
    const ctx = guard(req, res);
    if (!ctx) return;
    const { wsNum, conversationId, canRead, reject } = ctx;
    const before = req.query.before;
    const cursorError = () => conversationId ?
      reject(400, 'whatsapp_history_cursor', 'Invalid message history cursor. Open this conversation again.') :
      reject(400, 'whatsapp_list_cursor', 'Invalid conversation list cursor. Refresh the inbox.');
    if (before !== undefined && !pageCursor(before)) return cursorError();
    try {
      const upstream = await readCompanion(conversationId, before);
      if (before && upstream.status === 400) {
        await cancelBody(upstream);
        if (!stillSignedIn(req, res)) return;
        return canRead() ? cursorError() : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      }
      if (upstream.status === 404 && conversationId) {
        await cancelBody(upstream);
        return canRead() ? reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      }
      if (!upstream.ok) {
        await cancelBody(upstream);
        return canRead() ? reject(502, 'whatsapp_unreachable', 'The WhatsApp service did not return the inbox. Try again.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      }
      const payload = await readJson(upstream);
      const field = conversationId ? 'messages' : 'conversations';
      if (!Array.isArray(payload?.[field])) return canRead() ? reject(502, 'whatsapp_unreachable', 'The WhatsApp service did not return the inbox. Try again.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      if (!canRead()) return reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
      if (!stillSignedIn(req, res)) return;
      const page = payload[field];
      const hasCursor = Object.hasOwn(payload, 'nextCursor');
      const nextCursor = payload.nextCursor;
      // Never mistake a response from an older companion for an older page.
      if (page.length > PAGE_SIZE || (before && !hasCursor) ||
        (hasCursor && nextCursor !== null && (!pageCursor(nextCursor) || nextCursor === before || !page.length))) {
        throw new Error('Invalid WhatsApp inbox page');
      }
      const pageInfo = hasCursor ? { nextCursor } : {};
      const assignees = roster(wsNum, req.userId);
      const metaMap = new Map();
      if (!conversationId && page.length) {
        const ids = page.map(row => row?.id);
        if (ids.some(id => typeof id !== 'string' || !ID.test(id)) || new Set(ids).size !== ids.length) {
          throw new Error('Invalid conversation page identities');
        }
        const marks = ids.map(() => '?').join(',');
        const metaRows = db.prepare(
          'SELECT conversation_id, assignee, assignee_member_id, human_takeover FROM whatsapp_thread_meta ' +
          'WHERE workspace_id=? AND conversation_id IN (' + marks + ')'
        ).all(wsNum, ...ids);
        for (const m of metaRows) metaMap.set(m.conversation_id, m);
      }
      const rows = page.map((row) => {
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
        const includeNotes = req.query.include === 'team-notes';
        const notes = includeNotes ? { teamNotes: teamNotes(ctx, req.userId), noteLimit: NOTE_LIMIT } : {};
        if (saved && (saved.assignee || saved.human_takeover)) {
          return res.json({ messages: rows, ...pageInfo, ...notes,
            meta: { assignee: '', ...assignmentView(saved, assignees), humanTakeover: Boolean(saved.human_takeover) } });
        }
        return res.json({ messages: rows, ...pageInfo, ...notes });
      }
      return res.json({ conversations: rows, assignees, ...pageInfo });
    } catch {
      return canRead() ? reject(502, 'whatsapp_unreachable', 'The WhatsApp service did not return the inbox. Try again.') : reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
    }
  }

  async function assign(req, res) {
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
    const initialMembers = roster(ctx.wsNum, req.userId);
    if (memberId !== null && !initialMembers.find(m => m.id === memberId)) {
      return ctx.reject(409, 'unavailable_assignee', 'This teammate is no longer available. Refresh the inbox and choose someone else.');
    }
    try {
      const upstream = await readCompanion(ctx.conversationId);
      if (!ctx.canRead()) {
        if (upstream?.body) await upstream.body.cancel().catch(() => {});
        return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot assign threads in this inbox.');
      }
      if (upstream.status === 404) { await cancelBody(upstream); return ctx.reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.'); }
      if (!upstream.ok) {
        await cancelBody(upstream);
        return ctx.reject(502, 'whatsapp_unreachable', 'Could not verify the WhatsApp conversation. Assignment was not saved.');
      }
      const payload = await readJson(upstream);
      if (!Array.isArray(payload?.messages) || !payload.messages.every(row => allowedMessage(row, ctx.conversationId))) {
        return ctx.reject(502, 'whatsapp_unreachable', 'Could not verify the WhatsApp conversation. Assignment was not saved.');
      }
    } catch {
      return ctx.canRead()
        ? ctx.reject(502, 'whatsapp_unreachable', 'Could not verify the WhatsApp conversation. Assignment was not saved.')
        : ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot assign threads in this inbox.');
    }
    if (!stillSignedIn(req, res)) return;
    if (!ctx.canRead()) return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot assign threads in this inbox.');
    const members = roster(ctx.wsNum, req.userId);
    const member = memberId === null ? null : members.find(m => m.id === memberId);
    if (memberId !== null && !member) return ctx.reject(409, 'unavailable_assignee', 'This teammate is no longer available. Refresh the inbox and choose someone else.');
    const label = member?.label || '';
    const now = new Date().toISOString();
    let paused = 0;
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!stillSignedIn(req, res)) { rollbackIfActive(db); return; }
      if (!ctx.canRead()) {
        rollbackIfActive(db);
        return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot assign threads in this inbox.');
      }
      const existing = db.prepare('SELECT human_takeover FROM whatsapp_thread_meta WHERE workspace_id=? AND conversation_id=?').get(ctx.wsNum, ctx.conversationId);
      if (!existing) {
        const count = db.prepare('SELECT COUNT(*) AS n FROM whatsapp_thread_meta WHERE workspace_id=?').get(ctx.wsNum).n;
        if (count >= THREAD_META_LIMIT) {
          rollbackIfActive(db);
          return ctx.reject(409, 'whatsapp_meta_limit', 'WhatsApp thread metadata limit reached for this workspace.');
        }
      }
      paused = existing ? existing.human_takeover : 0;
      db.prepare(`
        INSERT INTO whatsapp_thread_meta (workspace_id, conversation_id, assignee, assignee_member_id, human_takeover, updated_by, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(workspace_id, conversation_id) DO UPDATE SET assignee=excluded.assignee, assignee_member_id=excluded.assignee_member_id,
          updated_by=excluded.updated_by, updated_at=excluded.updated_at
      `).run(ctx.wsNum, ctx.conversationId, label, memberId, paused, req.userId, now);
      audit(db, ctx.wsNum, req.userId, 'whatsapp.assigned', ctx.conversationId, label || 'unassigned');
      db.exec('COMMIT');
    } catch (error) { rollbackIfActive(db); throw error; }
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
    const preExisting = db.prepare('SELECT assignee FROM whatsapp_thread_meta WHERE workspace_id=? AND conversation_id=?').get(ctx.wsNum, ctx.conversationId);
    if (!preExisting) {
      const count = db.prepare('SELECT COUNT(*) AS n FROM whatsapp_thread_meta WHERE workspace_id=?').get(ctx.wsNum).n;
      if (count >= THREAD_META_LIMIT) {
        return ctx.reject(409, 'whatsapp_meta_limit', 'WhatsApp thread metadata limit reached for this workspace.');
      }
    }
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
          await cancelBody(upstream);
          return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot update takeover in this inbox.');
        }
        if (upstream && upstream.ok) {
          const payload = await readJson(upstream);
          companionSynced = payload?.ok === true
            && payload.conversationId === ctx.conversationId
            && payload.botMuted === humanTakeover;
        } else {
          await cancelBody(upstream);
        }
      } catch {
        if (!ctx.canRead()) {
          return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot update takeover in this inbox.');
        }
        companionSynced = false;
      }
    }
    if (!stillSignedIn(req, res)) return;
    if (!ctx.canRead()) return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot update takeover in this inbox.');
    if (!companionSynced) return ctx.reject(502, 'whatsapp_takeover_unconfirmed',
      'The companion did not confirm the automation change. Refresh the inbox before trying again.');
    const now = new Date().toISOString();
    let assignee = '';
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!stillSignedIn(req, res)) { rollbackIfActive(db); return; }
      if (!ctx.canRead()) {
        rollbackIfActive(db);
        return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot update takeover in this inbox.');
      }
      const existing = db.prepare('SELECT assignee FROM whatsapp_thread_meta WHERE workspace_id=? AND conversation_id=?').get(ctx.wsNum, ctx.conversationId);
      if (!existing) {
        const count = db.prepare('SELECT COUNT(*) AS n FROM whatsapp_thread_meta WHERE workspace_id=?').get(ctx.wsNum).n;
        if (count >= THREAD_META_LIMIT) {
          rollbackIfActive(db);
          return ctx.reject(409, 'whatsapp_meta_limit', 'WhatsApp thread metadata limit reached for this workspace.');
        }
      }
      assignee = existing ? existing.assignee : '';
      db.prepare(`
        INSERT INTO whatsapp_thread_meta (workspace_id, conversation_id, assignee, human_takeover, updated_by, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(workspace_id, conversation_id) DO UPDATE SET human_takeover=excluded.human_takeover, updated_by=excluded.updated_by, updated_at=excluded.updated_at
      `).run(ctx.wsNum, ctx.conversationId, assignee, paused, req.userId, now);
      audit(db, ctx.wsNum, req.userId, 'whatsapp.takeover', ctx.conversationId, reason);
      db.exec('COMMIT');
    } catch (error) { rollbackIfActive(db); throw error; }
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
    const languageCode = req.body && typeof req.body.languageCode === 'string' ? req.body.languageCode.trim().slice(0, 24) : '';
    const parameters = mode === 'template' && Array.isArray(req.body?.parameters)
      && req.body.parameters.every((p) => typeof p === 'string' && p.length <= 512)
      ? req.body.parameters.slice(0, 20) : undefined;
    if (req.body?.requestId !== undefined && typeof req.body.requestId !== 'string') {
      return ctx.reject(400, 'invalid_idempotency_key', 'Use a valid reply request ID.');
    }
    if (req.body?.idempotencyKey !== undefined && typeof req.body.idempotencyKey !== 'string') {
      return ctx.reject(400, 'invalid_idempotency_key', 'Use a valid reply request ID.');
    }
    const headerIdem = typeof req.headers?.['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
    const bodyRequestId = typeof req.body?.requestId === 'string' ? req.body.requestId.trim() : '';
    const bodyIdemKey = typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey.trim() : '';
    if (bodyRequestId && bodyIdemKey && bodyRequestId !== bodyIdemKey) {
      return ctx.reject(400, 'invalid_idempotency_key', 'Reply request IDs do not match.');
    }
    const bodyIdem = bodyIdemKey || bodyRequestId;
    if (headerIdem && bodyIdem && headerIdem !== bodyIdem) {
      return ctx.reject(400, 'invalid_idempotency_key', 'Reply request ID header and body do not match.');
    }
    const idempotencyKey = headerIdem || bodyIdem;
    if (idempotencyKey && !REPLY_IDEM.test(idempotencyKey)) {
      return ctx.reject(400, 'invalid_idempotency_key', 'Use a valid reply request ID.');
    }
    if (!body || body.length > 4096) {
      return ctx.reject(400, 'invalid_reply', 'Enter a reply between 1 and 4,096 characters.');
    }
    if (mode === 'template' && !templateName) {
      return ctx.reject(400, 'invalid_reply', 'Choose an approved template name before sending a template reply.');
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
          ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        },
        body: JSON.stringify({
          body,
          mode,
          ...(templateName ? { templateName } : {}),
          ...(mode === 'template' && languageCode ? { languageCode } : {}),
          ...(parameters ? { parameters } : {}),
        }),
      });
      if (!ctx.canRead()) { await cancelBody(upstream); return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot reply in this inbox.'); }
      if (upstream.status === 404) { await cancelBody(upstream); return ctx.reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.'); }
      if (upstream.status === 409) {
        await cancelBody(upstream);
        return ctx.reject(409, 'whatsapp_reply_conflict', 'This reply request ID was already used for a different message.');
      }
      if (!upstream.ok) { await cancelBody(upstream); return ctx.reject(502, 'whatsapp_reply_failed', 'WhatsApp companion rejected or could not send this reply.'); }
      const payload = await readJson(upstream);
      if (!stillSignedIn(req, res)) return;
      if (!ctx.canRead()) return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot reply in this inbox.');
      const valid = payload?.ok === true && payload.conversationId === ctx.conversationId
        && payload.mode === mode && typeof payload.id === 'string' && payload.id.trim().length > 0
        && typeof payload.timestamp === 'string' && Number.isFinite(Date.parse(payload.timestamp))
        && typeof payload.dryRun === 'boolean' && typeof payload.engine === 'string'
        && payload.engine.length > 0 && payload.dryRun === (payload.engine !== 'cloud-api')
        && (payload.dryRun || (!dryRunId(payload.id) && outboundStatus.has(payload.status)));
      if (!valid) return ctx.reject(502, 'whatsapp_reply_unconfirmed',
        'The companion did not confirm what happened to the reply. Refresh the conversation before trying again.');
      const replay = payload.idempotentReplay === true;
      if (!replay) {
        try { audit(db, ctx.wsNum, req.userId, 'whatsapp.replied', ctx.conversationId, mode); } catch { /* non-blocking audit */ }
      }
      return res.status(replay ? 200 : 201).json({
        conversationId: ctx.conversationId, mode, body, dryRun: payload.dryRun,
        status: payload.dryRun ? 'dry_run' : normalizeStatus(payload.status),
        id: payload.id, timestamp: payload.timestamp,
        ...(replay ? { idempotentReplay: true } : {}),
      });
    } catch {
      return ctx.canRead()
        ? ctx.reject(502, 'whatsapp_reply_failed', 'Reply outcome unconfirmed. Refresh the conversation before trying again.')
        : ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot reply in this inbox.');
    }
  }

  async function addTeamNote(req, res) {
    const ctx = guard(req, res, { needConversation: true });
    if (!ctx) return;
    const { body } = req;
    const text = typeof body?.text === 'string' ? body.text.replace(/\r\n?/g, '\n').trim() : '';
    const requestId = typeof body?.requestId === 'string' ? body.requestId.toLowerCase() : '';
    if (!body || Object.keys(body).length !== 2 || Object.keys(req.query).length
        || !NOTE_REQUEST.test(requestId) || !text || text.length > 1000 || NOTE_CONTROLS.test(text)) {
      return ctx.reject(400, 'invalid_team_note', 'Write a note using no more than 1,000 characters.');
    }
    // A conversation label or an arbitrary ID isn't proof of a bound thread. This read
    // sends no note text, user record, or reply to the companion.
    try {
      const existing = await readCompanion(ctx.conversationId);
      if (!ctx.canRead()) { await cancelBody(existing); return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot add notes here.'); }
      if (existing.status === 404) { await cancelBody(existing); return ctx.reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.'); }
      if (!existing.ok) { await cancelBody(existing); throw new Error('Thread is unavailable'); }
      const payload = await readJson(existing);
      if (!Array.isArray(payload?.messages) || !payload.messages.every(row => allowedMessage(row, ctx.conversationId))) {
        throw new Error('Thread response could not be verified');
      }
    } catch {
      return ctx.canRead()
        ? ctx.reject(502, 'team_note_unverified', 'Could not check the conversation. Your note was not saved.')
        : ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot add notes here.');
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!stillSignedIn(req, res)) { rollbackIfActive(db); return; }
      if (!ctx.canRead()) {
        rollbackIfActive(db);
        return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot add notes here.');
      }
      const key = noteArgs(ctx);
      const previously = db.prepare(`SELECT id, text, removed_at FROM whatsapp_team_notes WHERE ${scopedNote}
        AND author_id=? AND request_id=?`).get(...key, req.userId, requestId);
      if (previously && (previously.removed_at || previously.text !== text)) {
        rollbackIfActive(db);
        return ctx.reject(409, 'team_note_conflict', 'This note changed or was removed. Refresh the conversation.');
      }
      let noteId = previously?.id;
      if (!previously) {
        const count = db.prepare(`SELECT COUNT(*) AS n FROM whatsapp_team_notes WHERE ${scopedNote}
          AND removed_at IS NULL`).get(...key).n;
        if (count >= NOTE_LIMIT) {
          rollbackIfActive(db);
          return ctx.reject(409, 'team_notes_full', 'This conversation has 50 internal notes. Remove one before adding another.');
        }
        noteId = Number(db.prepare(`INSERT INTO whatsapp_team_notes
          (workspace_id, origin, installation, conversation_id, author_id, request_id, text, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(...key, req.userId, requestId, text, new Date().toISOString()).lastInsertRowid);
        audit(db, ctx.wsNum, req.userId, 'whatsapp.note_added', 'WhatsApp internal note');
      }
      const notes = teamNotes(ctx, req.userId);
      db.exec('COMMIT');
      return res.status(previously ? 200 : 201).json({ conversationId: ctx.conversationId, noteId, teamNotes: notes, noteLimit: NOTE_LIMIT });
    } catch (error) {
      rollbackIfActive(db);
      throw error;
    }
  }

  function removeTeamNote(req, res) {
    const ctx = guard(req, res, { needConversation: true });
    if (!ctx) return;
    const id = req.params.noteId;
    if (!/^[1-9]\d{0,14}$/.test(id || '') || Object.keys(req.query).length || Object.keys(req.body || {}).length) {
      return ctx.reject(400, 'invalid_note_id', 'Choose a valid internal note.');
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!ctx.canRead()) {
        rollbackIfActive(db);
        return ctx.reject(403, 'whatsapp_forbidden', 'Your workspace role cannot remove notes here.');
      }
      const key = noteArgs(ctx);
      const note = db.prepare(`SELECT author_id, removed_at FROM whatsapp_team_notes
        WHERE id=? AND ${scopedNote}`).get(Number(id), ...key);
      if (!note || note.removed_at) {
        rollbackIfActive(db);
        return ctx.reject(404, 'team_note_not_found', 'That internal note is no longer available.');
      }
      if (!mayRemove(ctx, req.userId, note.author_id)) {
        rollbackIfActive(db);
        return ctx.reject(403, 'team_note_forbidden', 'Only the note’s author or a workspace manager can remove it.');
      }
      db.prepare(`UPDATE whatsapp_team_notes SET text=NULL, removed_at=? WHERE id=? AND ${scopedNote}`)
        .run(new Date().toISOString(), Number(id), ...key);
      audit(db, ctx.wsNum, req.userId, 'whatsapp.note_removed', 'WhatsApp internal note');
      db.exec('COMMIT');
      return res.json({ ok: true, conversationId: ctx.conversationId, noteId: Number(id) });
    } catch (error) {
      rollbackIfActive(db);
      throw error;
    }
  }

  // Draft-only persistence. These rows are deliberately not read by any
  // automation engine, and neither route calls the companion.
  const ruleKinds = new Set(['welcome', 'keyword', 'away', 'followup']);
  const ruleScope = ctx => [ctx.wsNum, binding.origin, binding.installation];
  const ruleStamp = ctx => createHmac('sha256', binding.key).update(JSON.stringify(ruleScope(ctx))).digest('hex');
  const ruleWhere = 'workspace_id=? AND origin=? AND installation=?';
  const ruleHandlers = (req, res) => {
    const ctx = guard(req, res, { managerOnly: true });
    if (!ctx) return;
    const stamp = ruleStamp(ctx);
    const keys = ruleScope(ctx);
    const projection = 'SELECT kind, reply, keyword, paused, revision FROM whatsapp_rule_drafts';
    const ruleView = row => ({ ...row, paused: Boolean(row.paused) });
    if (Object.keys(req.query).length > 0) return ctx.reject(400, 'whatsapp_invalid_rule_draft', 'Invalid rule draft request.');
    if (req.method === 'GET') {
      const drafts = db.prepare(projection + ' WHERE ' + ruleWhere).all(...keys).map(ruleView);
      return res.json({ workspaceId: ctx.wsNum, stamp, draftOnly: true, drafts });
    }
    const kind = req.params.kind;
    const body = req.body;
    if (!ruleKinds.has(kind) || !body || typeof body !== 'object' || Array.isArray(body) ||
        Object.keys(body).length !== 5 || !Number.isSafeInteger(body.revision) || body.revision < 0 ||
        typeof body.stamp !== 'string' || !/^[\da-f]{64}$/.test(body.stamp) ||
        typeof body.reply !== 'string' || body.reply.length > 1000 || NOTE_CONTROLS.test(body.reply) ||
        typeof body.keyword !== 'string' || body.keyword.length > 60 || NOTE_CONTROLS.test(body.keyword) ||
        (kind !== 'keyword' && body.keyword !== '') || typeof body.paused !== 'boolean') {
      return ctx.reject(400, 'whatsapp_invalid_rule_draft', 'Invalid rule draft or revision.');
    }
    if (stamp !== body.stamp) return ctx.reject(409, 'whatsapp_rule_draft_changed', 'The workspace binding changed. Reload before saving.');
    db.exec('BEGIN IMMEDIATE');
    try {
      const current = db.prepare(projection + ' WHERE ' + ruleWhere + ' AND kind=?').get(...keys, kind);
      if ((current?.revision || 0) !== body.revision) {
        db.exec('ROLLBACK');
        return ctx.reject(409, 'whatsapp_rule_draft_changed', 'Someone saved a newer draft. Reload before saving.');
      }
      const revision = body.revision + 1;
      const values = { kind, reply: body.reply, keyword: body.keyword, paused: body.paused, revision };
      db.prepare(`INSERT INTO whatsapp_rule_drafts(workspace_id, origin, installation, kind, reply, keyword, paused, revision)
        VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(workspace_id, origin, installation, kind)
        DO UPDATE SET reply=excluded.reply, keyword=excluded.keyword, paused=excluded.paused, revision=excluded.revision`)
        .run(...keys, kind, body.reply, body.keyword, body.paused ? 1 : 0, revision);
      audit(db, ctx.wsNum, req.userId, 'whatsapp.rule_draft_saved', kind);
      db.exec('COMMIT');
      return res.json({ workspaceId: ctx.wsNum, stamp, draftOnly: true, draft: values });
    } catch (error) {
      rollbackIfActive(db);
      throw error;
    }
  };

  const root = '/api/workspaces/:id/whatsapp/inbox';
  const draftsRoot = '/api/workspaces/:id/whatsapp/rule-drafts';
  app.get(draftsRoot, requireAuth, asyncRoute(ruleHandlers));
  app.put(draftsRoot + '/:kind', requireAuth, asyncRoute(ruleHandlers));
  app.get(root, requireAuth, asyncRoute(read));
  app.get(root + '/:conversationId', requireAuth, asyncRoute(read));
  app.post(root + '/:conversationId/notes', requireAuth, asyncRoute(addTeamNote));
  app.delete(root + '/:conversationId/notes/:noteId', requireAuth, removeTeamNote);
  app.post(root + '/:conversationId/assign', requireAuth, asyncRoute(assign));
  app.post(root + '/:conversationId/takeover', requireAuth, asyncRoute(takeover));
  app.post(root + '/:conversationId/reply', requireAuth, asyncRoute(reply));
}
module.exports = { registerWhatsAppInbox };
