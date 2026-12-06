-- Orders are written by the webhook Worker after Stripe confirms payment.
-- No card data is stored anywhere; Stripe holds it.

CREATE TABLE orders (
  id                          TEXT PRIMARY KEY,
  order_number                TEXT NOT NULL UNIQUE,       -- customer-facing, e.g. AC-100234
  stripe_checkout_session_id  TEXT NOT NULL UNIQUE,       -- also a second idempotency guard
  stripe_payment_intent_id    TEXT,
  status                      TEXT NOT NULL DEFAULT 'paid'
                              CHECK (status IN ('paid','packed','shipped','delivered','cancelled','refunded')),
  email                       TEXT NOT NULL,              -- stored lower-cased
  customer_name               TEXT,
  phone                       TEXT,
  shipping_name               TEXT,
  shipping_line1              TEXT,
  shipping_line2              TEXT,
  shipping_city               TEXT,
  shipping_state              TEXT,
  shipping_postal_code        TEXT,
  shipping_country            TEXT,                       -- ISO 3166-1 alpha-2
  shipping_method             TEXT,                       -- label of the Stripe shipping rate chosen
  currency                    TEXT NOT NULL,
  subtotal_minor              INTEGER NOT NULL,
  shipping_minor              INTEGER NOT NULL DEFAULT 0,
  discount_minor              INTEGER NOT NULL DEFAULT 0,
  total_minor                 INTEGER NOT NULL,
  promo_code                  TEXT,
  carrier                     TEXT,
  tracking_number             TEXT,
  tracking_url                TEXT,
  attention_note              TEXT,                       -- set if e.g. stock was short after payment
  paid_at                     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  packed_at                   TEXT,
  shipped_at                  TEXT,
  delivered_at                TEXT,
  created_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_orders_email ON orders (email);
CREATE INDEX idx_orders_status_created ON orders (status, created_at DESC);

CREATE TABLE order_items (
  id                  TEXT PRIMARY KEY,
  order_id            TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  variant_id          TEXT REFERENCES variants (id) ON DELETE SET NULL,
  -- Snapshots, so later product edits never change past orders.
  product_name        TEXT NOT NULL,
  sku                 TEXT NOT NULL,
  size                TEXT NOT NULL,
  color               TEXT NOT NULL DEFAULT '',
  unit_price_minor    INTEGER NOT NULL,
  quantity            INTEGER NOT NULL CHECK (quantity > 0),
  line_total_minor    INTEGER NOT NULL,
  stock_decremented   INTEGER NOT NULL DEFAULT 0 CHECK (stock_decremented IN (0, 1))
);
CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_order_items_variant ON order_items (variant_id);

-- Idempotency: one row per Stripe event id we have handled. The webhook inserts
-- this row in the same D1 batch (a transaction) as the order and stock writes,
-- so a retried event can never apply twice.
CREATE TABLE processed_webhook_events (
  event_id      TEXT PRIMARY KEY,                         -- Stripe evt_...
  event_type    TEXT NOT NULL,
  processed_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
