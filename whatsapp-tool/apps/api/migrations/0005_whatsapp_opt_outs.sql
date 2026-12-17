-- This append-only suppression state is not an automation schedule.
-- Keep the existing inbound provider ID as evidence; do not clone inbox messages.
CREATE TABLE IF NOT EXISTS whatsapp_opt_outs (
  workspace_id TEXT NOT NULL,
  installation_id TEXT NOT NULL,
  business_account_id TEXT NOT NULL,
  phone_number_id TEXT NOT NULL,
  sender_wa_id TEXT NOT NULL,
  source_message_id TEXT NOT NULL,
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, installation_id, business_account_id, phone_number_id, sender_wa_id)
);
