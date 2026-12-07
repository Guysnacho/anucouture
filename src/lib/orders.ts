import { getDb } from "./db";
import type { Order, OrderItem, OrderWithItems } from "./order-types";

export * from "./order-types";

// Order numbers skip look-alike characters (0/O, 1/I/L). Same format as the webhook Worker.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function newOrderNumber(): string {
  const random = crypto.getRandomValues(new Uint8Array(6));
  return "AC-" + Array.from(random, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

async function withItems(order: Order | null): Promise<OrderWithItems | null> {
  if (!order) return null;
  const { results } = await getDb()
    .prepare("SELECT * FROM order_items WHERE order_id = ?1 ORDER BY product_name, size")
    .bind(order.id)
    .all<OrderItem>();
  return { ...order, items: results };
}

/** The customer's proof that an order is theirs: its number AND the email used. */
export async function findOrder(orderNumber: string, email: string): Promise<OrderWithItems | null> {
  if (!orderNumber || !email) return null;
  const number = orderNumber.toUpperCase().replace(/\s+/g, "").replace(/^(AC)?-?/, "AC-");
  const order = await getDb()
    .prepare("SELECT * FROM orders WHERE order_number = ?1 AND email = ?2")
    .bind(number, email.toLowerCase())
    .first<Order>();
  return withItems(order);
}

export async function getOrderBySession(sessionId: string): Promise<OrderWithItems | null> {
  const order = await getDb()
    .prepare("SELECT * FROM orders WHERE stripe_checkout_session_id = ?1")
    .bind(sessionId)
    .first<Order>();
  return withItems(order);
}

export async function getOrder(id: string): Promise<OrderWithItems | null> {
  return withItems(await getDb().prepare("SELECT * FROM orders WHERE id = ?1").bind(id).first<Order>());
}

export async function listOrders(status?: string, search?: string): Promise<(Order & { item_count: number })[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT o.*, (SELECT COALESCE(SUM(quantity), 0) FROM order_items i WHERE i.order_id = o.id) AS item_count
       FROM orders o
       WHERE (?1 IS NULL OR o.status = ?1)
         AND (?2 IS NULL OR instr(lower(o.order_number), ?2) OR instr(o.email, ?2)
              OR instr(lower(COALESCE(o.customer_name, '')), ?2))
       ORDER BY o.paid_at DESC LIMIT 200`,
    )
    .bind(status || null, search?.toLowerCase() || null)
    .all<Order & { item_count: number }>();
  return results;
}

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

/* Each change names the statuses it is allowed from, so a stale page cannot move an
   order backwards. All return false when the order was not in one of those. */

export async function markPacked(id: string): Promise<boolean> {
  const { meta } = await getDb()
    .prepare(`UPDATE orders SET status = 'packed', packed_at = ${NOW}, updated_at = ${NOW} WHERE id = ?1 AND status = 'paid'`)
    .bind(id)
    .run();
  return meta.changes > 0;
}

/** Marks an order shipped, or corrects the tracking details of a shipped one. */
export async function saveShipment(id: string, carrier: string, number: string, url: string): Promise<boolean> {
  const { meta } = await getDb()
    .prepare(
      `UPDATE orders SET status = 'shipped', carrier = ?2, tracking_number = ?3, tracking_url = ?4,
         shipped_at = COALESCE(shipped_at, ${NOW}), updated_at = ${NOW}
       WHERE id = ?1 AND status IN ('paid', 'packed', 'shipped')`,
    )
    .bind(id, carrier || null, number || null, url || null)
    .run();
  return meta.changes > 0;
}

export async function markDelivered(id: string): Promise<boolean> {
  const { meta } = await getDb()
    .prepare(`UPDATE orders SET status = 'delivered', delivered_at = ${NOW}, updated_at = ${NOW} WHERE id = ?1 AND status = 'shipped'`)
    .bind(id)
    .run();
  return meta.changes > 0;
}

/** Cancels an unshipped order and puts back the stock it took, in one transaction. Does not refund. */
export async function cancelOrder(id: string): Promise<boolean> {
  const db = getDb();
  const open = "EXISTS (SELECT 1 FROM orders WHERE id = ?1 AND status IN ('paid', 'packed'))";
  const [, , cancelled] = await db.batch([
    db
      .prepare(
        `UPDATE variants SET stock = stock + (
           SELECT SUM(quantity) FROM order_items WHERE order_id = ?1 AND variant_id = variants.id AND stock_decremented = 1)
         WHERE id IN (SELECT variant_id FROM order_items WHERE order_id = ?1 AND stock_decremented = 1) AND ${open}`,
      )
      .bind(id),
    db.prepare(`UPDATE order_items SET stock_decremented = 0 WHERE order_id = ?1 AND ${open}`).bind(id),
    db
      .prepare(`UPDATE orders SET status = 'cancelled', updated_at = ${NOW} WHERE id = ?1 AND status IN ('paid', 'packed')`)
      .bind(id),
  ]);
  return cancelled.meta.changes > 0;
}

export async function clearAttention(id: string): Promise<void> {
  await getDb().prepare(`UPDATE orders SET attention_note = NULL, updated_at = ${NOW} WHERE id = ?1`).bind(id).run();
}

