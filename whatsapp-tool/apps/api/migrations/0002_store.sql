-- WhatsApp Automation Tool — store schema (Phase 3).
-- The local catalogue is a synced copy of the store backend (the single
-- source of truth). Carts and checkout sessions persist per conversation so
-- the guided flow survives restarts. Orders are the tool's own records,
-- mirrored into the store backend at creation time (backend_ref).
-- Structured payloads (variants, items, history) are stored as JSON text so
-- the same DDL runs identically on real PostgreSQL and the test emulator.

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL,
  image_url TEXT,
  variants_json TEXT NOT NULL DEFAULT '[]',
  in_stock BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT true,
  category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS carts (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL UNIQUE,
  wa_id TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS checkout_sessions (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL UNIQUE,
  wa_id TEXT NOT NULL,
  state TEXT NOT NULL,
  listing_json TEXT NOT NULL DEFAULT '[]',
  selected_product_id TEXT,
  selected_variant_sku TEXT,
  product_step TEXT,
  customer_name TEXT,
  delivery_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  wa_id TEXT NOT NULL,
  conversation_id TEXT,
  customer_name TEXT NOT NULL,
  delivery_address TEXT,
  items_json TEXT NOT NULL DEFAULT '[]',
  subtotal NUMERIC NOT NULL DEFAULT 0,
  delivery_fee NUMERIC NOT NULL DEFAULT 0,
  total NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  source TEXT NOT NULL DEFAULT 'api',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  backend_ref TEXT,
  backend_error TEXT,
  history_json TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (status, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_wa_id ON orders (wa_id, created_at);

CREATE TABLE IF NOT EXISTS sync_log (
  id TEXT PRIMARY KEY,
  started_at TIMESTAMPTZ NOT NULL,
  finished_at TIMESTAMPTZ NOT NULL,
  source TEXT NOT NULL,
  products_seen INTEGER NOT NULL DEFAULT 0,
  products_upserted INTEGER NOT NULL DEFAULT 0,
  errors_json TEXT NOT NULL DEFAULT '[]'
);
