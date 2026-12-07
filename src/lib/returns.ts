import { getDb } from "./db";

export const RETURN_KINDS = ["return", "exchange", "refund"] as const;
export const RETURN_STATUSES = ["requested", "approved", "rejected", "received", "refunded", "closed"] as const;

export interface ReturnRequest {
  id: string;
  order_id: string;
  order_item_id: string | null;
  email: string;
  kind: (typeof RETURN_KINDS)[number];
  reason: string;
  details: string | null;
  status: (typeof RETURN_STATUSES)[number];
  admin_note: string | null;
  created_at: string;
  order_number: string;
  item_label: string | null;
}

/** False when an open request already covers this order or item. */
export async function createReturnRequest(input: {
  orderId: string;
  itemId: string | null;
  email: string;
  kind: string;
  reason: string;
  details: string;
}): Promise<boolean> {
  const { meta } = await getDb()
    .prepare(
      `INSERT INTO return_requests (id, order_id, order_item_id, email, kind, reason, details)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
       WHERE NOT EXISTS (
         SELECT 1 FROM return_requests WHERE order_id = ?2 AND status IN ('requested', 'approved', 'received')
           AND (order_item_id IS NULL OR ?3 IS NULL OR order_item_id = ?3))`,
    )
    .bind(crypto.randomUUID(), input.orderId, input.itemId, input.email, input.kind, input.reason, input.details || null)
    .run();
  return meta.changes > 0;
}

export async function listReturnRequests(status?: string): Promise<ReturnRequest[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT r.*, o.order_number,
         (SELECT product_name || ' (' || size || ') x' || quantity FROM order_items i WHERE i.id = r.order_item_id) AS item_label
       FROM return_requests r JOIN orders o ON o.id = r.order_id
       WHERE (?1 IS NULL OR r.status = ?1)
       ORDER BY r.created_at DESC LIMIT 200`,
    )
    .bind(status || null)
    .all<ReturnRequest>();
  return results;
}

export async function updateReturnRequest(id: string, status: string, note: string): Promise<boolean> {
  const { meta } = await getDb()
    .prepare(
      `UPDATE return_requests SET status = ?2, admin_note = ?3, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?1`,
    )
    .bind(id, status, note || null)
    .run();
  return meta.changes > 0;
}
