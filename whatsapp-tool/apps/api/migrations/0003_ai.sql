-- WhatsApp Automation Tool — AI layer schema (Phase 4).
-- The assistant grounds every reply in knowledge entries (store FAQs and
-- policies) plus catalogue/order data. Drafts hold prepared replies until
-- the owner approves them (draft mode). Payment verifications hold the AI's
-- proposed verdict on a customer payment screenshot; only an owner decision
-- (status approved/rejected) can mark an order paid or create one — the
-- human confirmation gate is enforced by the service layer on top of this
-- awaiting_owner default. Structured payloads are JSON text so the same DDL
-- runs identically on real PostgreSQL and the test emulator.

CREATE TABLE IF NOT EXISTS knowledge_entries (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_drafts (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  wa_id TEXT NOT NULL,
  in_reply_to_message_id TEXT,
  kind TEXT NOT NULL,
  text TEXT NOT NULL DEFAULT '',
  transcript TEXT,
  grounding_flags_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  edited BOOLEAN NOT NULL DEFAULT false,
  sent_message_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_drafts_conversation ON ai_drafts (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_drafts_status ON ai_drafts (status, created_at);

CREATE TABLE IF NOT EXISTS payment_verifications (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  wa_id TEXT NOT NULL,
  message_id TEXT,
  media_id TEXT NOT NULL,
  amount_detected NUMERIC,
  transaction_time_detected TIMESTAMPTZ,
  sender_hint TEXT,
  receiver_hint TEXT,
  fresh BOOLEAN NOT NULL DEFAULT false,
  expected_amount NUMERIC,
  matched_order_id TEXT,
  created_order_id TEXT,
  verdict TEXT NOT NULL,
  verdict_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'awaiting_owner',
  decision_note TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_verifications_status ON payment_verifications (status, created_at);
CREATE INDEX IF NOT EXISTS idx_payment_verifications_wa_id ON payment_verifications (wa_id, created_at);

-- Key/value AI behaviour settings: draft_mode, autosend:<conversationId>.
CREATE TABLE IF NOT EXISTS ai_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_audit_log (
  id TEXT PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_ai_audit_entity ON ai_audit_log (entity_type, entity_id, at);
