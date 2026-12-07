import type { PricedCart } from "./cart";
import { getDb } from "./db";
import { newOrderNumber } from "./orders";

/**
 * PAYMENTS ARE STUBBED until the Stripe account is ready. This is the one seam to
 * replace. The real version creates a Stripe Checkout Session from `cart` and returns
 * its URL, and must:
 *   - set price_data.product_data.metadata.variant_id on every line item (the webhook
 *     Worker uses it to take stock),
 *   - turn on promotion codes, collect the shipping address and set the shipping rates,
 *   - use success_url `${SITE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`.
 * Orders are then written by the webhook Worker, not here.
 */
export const paymentsLive = false;

/** `next dev` only: lets you try the order, tracking, returns and admin flows without paying. */
export const testOrdersEnabled = process.env.NODE_ENV === "development";

/** Writes a fake paid order (livemode = 0) and takes stock. Never runs in a deployed build. */
export async function createTestOrder(cart: PricedCart, email: string, name: string): Promise<string> {
  if (!testOrdersEnabled) throw new Error("Test orders are disabled");
  const db = getDb();
  const orderId = crypto.randomUUID();
  const sessionId = `stub_${crypto.randomUUID()}`;

  await db.batch([
    db
      .prepare(
        `INSERT INTO orders (id, order_number, stripe_checkout_session_id, email, customer_name, shipping_name,
           shipping_line1, shipping_city, shipping_country, currency, subtotal_minor, total_minor, livemode)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5, '1 Test Street', 'Columbus', 'US', ?6, ?7, ?7, 0)`,
      )
      .bind(orderId, newOrderNumber(), sessionId, email, name, cart.currency, cart.subtotalMinor),
    ...cart.lines.flatMap((line) => {
      const itemId = crypto.randomUUID();
      return [
        db
          .prepare(
            `INSERT INTO order_items (id, order_id, variant_id, product_name, sku, size, color,
               unit_price_minor, quantity, line_total_minor)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`,
          )
          .bind(itemId, orderId, line.variantId, line.name, line.sku, line.size, line.color, line.unitMinor,
            line.quantity, line.unitMinor * line.quantity),
        db.prepare("UPDATE variants SET stock = stock - ?2 WHERE id = ?1 AND stock >= ?2").bind(line.variantId, line.quantity),
        db.prepare("UPDATE order_items SET stock_decremented = 1 WHERE id = ?1 AND changes() = 1").bind(itemId),
      ];
    }),
  ]);
  return sessionId;
}
