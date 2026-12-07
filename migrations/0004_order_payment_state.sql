-- livemode: Stripe test-mode and live-mode orders can land in the same database,
-- so every order records which one it was. Filter test orders out of reports.
-- refunded_minor: money refunded so far (partial refunds are recorded here; the
-- status only becomes 'refunded' once the charge is fully refunded).
ALTER TABLE orders ADD COLUMN livemode INTEGER NOT NULL DEFAULT 1 CHECK (livemode IN (0, 1));
ALTER TABLE orders ADD COLUMN refunded_minor INTEGER NOT NULL DEFAULT 0 CHECK (refunded_minor >= 0);
