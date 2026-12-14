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
const allowedMessage = (row, id) => row && typeof row.id === 'string' && row.id.length > 0 &&
  row.conversationId === id && ['inbound', 'outbound'].includes(row.direction);

function registerWhatsAppInbox(app, db, { requireAuth, env, fetchImpl = fetch }) {
  const binding = config(env);
  async function read(req, res) {
    res.set('Cache-Control', 'no-store');
    const { id, conversationId } = req.params;
    const reject = (status, code, error) => res.status(status).json({ code, error });
    const canRead = () => READ_ROLES.has(memberRole(db, Number(id), req.userId));
    const forbidden = () => reject(403, 'whatsapp_forbidden', 'Your workspace role cannot open this inbox.');
    const unavailable = () => reject(503, 'whatsapp_unavailable', 'WhatsApp inbox is not configured for this workspace.');
    const missing = () => reject(404, 'whatsapp_not_found', 'WhatsApp conversation not found.');
    const unreachable = () => reject(502, 'whatsapp_unreachable', 'The WhatsApp service did not return the inbox. Try again.');
    if (!/^[1-9]\d{0,14}$/.test(id) || !canRead()) return forbidden();
    if (!binding || binding.workspace !== id) return unavailable();
    if (conversationId !== undefined && !ID.test(conversationId)) return missing();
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
      if (upstream.status === 404 && conversationId) return canRead() ? missing() : forbidden();
      if (!upstream.ok) return canRead() ? unreachable() : forbidden();
      const payload = await readJson(upstream);
      const field = conversationId ? 'messages' : 'conversations';
      if (!Array.isArray(payload?.[field])) return canRead() ? unreachable() : forbidden();
      if (!canRead()) return forbidden();
      const rows = payload[field].map((row) => {
        if (conversationId) {
          if (!allowedMessage(row, conversationId)) throw new Error('Invalid message');
          return select(row, ['id', 'conversationId', 'direction', 'kind', 'body', 'status', 'timestamp']);
        }
        if (!row || typeof row.id !== 'string' || !ID.test(row.id)) throw new Error('Invalid conversation');
        return select(row, ['id', 'displayName', 'state', 'lastMessageAt'], ['botMuted'], ['unreadCount']);
      });
      return res.json({ [field]: rows });
    } catch {
      return canRead() ? unreachable() : forbidden();
    }
  }
  const root = '/api/workspaces/:id/whatsapp/inbox';
  app.get(root, requireAuth, read);
  app.get(root + '/:conversationId', requireAuth, read);
}
module.exports = { registerWhatsAppInbox };
