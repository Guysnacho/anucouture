CREATE TABLE return_requests (
  id              TEXT PRIMARY KEY,
  order_id        TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  order_item_id   TEXT REFERENCES order_items (id) ON DELETE SET NULL,  -- NULL = whole order
  email           TEXT NOT NULL,
  kind            TEXT NOT NULL DEFAULT 'return' CHECK (kind IN ('return','refund','exchange')),
  reason          TEXT NOT NULL,
  details         TEXT,
  status          TEXT NOT NULL DEFAULT 'requested'
                  CHECK (status IN ('requested','approved','rejected','received','refunded','closed')),
  admin_note      TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_return_requests_order ON return_requests (order_id);
CREATE INDEX idx_return_requests_status ON return_requests (status, created_at DESC);
