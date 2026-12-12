-- WhatsApp Automation Tool — hardening schema (Phase 5).
-- 1) conversations.bot_muted: the human-takeover hard stop. The Phase 4
--    handover only changed the conversation state; automation kept answering
--    later messages. This persisted flag is checked by the inbound pipeline:
--    while it is set, inbound messages are stored for the owner but no
--    automation (checkout flow or AI assistant) runs on the chat.
-- 2) audit_log: append-only record of sensitive actions across the whole
--    tool (logins, settings changes, order transitions, payment decisions),
--    complementing the AI-only ai_audit_log from Phase 4.

ALTER TABLE conversations
  ADD COLUMN IF NOT EXISTS bot_muted BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT '',
  entity_id TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_audit_log_at ON audit_log (at DESC);
