import type Stripe from "stripe";
import type { WebhookEnv } from "./env";
import { PermanentError, SkipError } from "./stripe";

// Order numbers skip look-alike characters (0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function orderNumber(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "AC-" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

const DUPLICATE_EVENT = "processed_webhook_events.event_id";

/** Record an event as handled without doing anything else (a harmless repeat). */
async function markHandled(env: WebhookEnv, event: Stripe.Event): Promise<void> {
  await env.DB.prepare(
    "INSERT OR IGNORE INTO processed_webhook_events (event_id, event_type) VALUES (?1, ?2)",
  )
    .bind(event.id, event.type)
    .run();
}

export async function alreadyProcessed(env: WebhookEnv, event: Stripe.Event): Promise<boolean> {
  const row = await env.DB.prepare("SELECT 1 AS seen FROM processed_webhook_events WHERE event_id = ?1")
    .bind(event.id)
    .first();
  return !!row;
}

async function promoCode(stripe: Stripe, session: Stripe.Checkout.Session): Promise<string | null> {
  const promotion = session.discounts?.[0]?.promotion_code;
  if (!promotion) return null;
  if (typeof promotion !== "string") return promotion.code;
  try {
    return (await stripe.promotionCodes.retrieve(promotion)).code;
  } catch {
    return null; // The code is only a label on the order; never fail an order over it.
  }
}

interface Line {
  itemId: string;
  variantId: string | null;
  name: string;
  quantity: number;
  unitMinor: number;
  totalMinor: number;
}

/**
 * Record a paid Checkout Session as an order and take its stock, all in one D1
 * batch (a transaction), so it either fully happens or not at all:
 *   1. the event id (a repeat of the same event fails the batch: idempotent)
 *   2. the order (a second event for the same session inserts nothing)
 *   3. each item, then a guarded decrement:
 *        UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?
 *      which never goes negative; an item that could not be covered is left
 *      with stock_decremented = 0 and flagged on the order for a human.
 */
export async function recordPaidSession(
  env: WebhookEnv,
  stripe: Stripe,
  event: Stripe.Event,
  stub: Stripe.Checkout.Session,
): Promise<"recorded" | "duplicate"> {
  const existing = await env.DB.prepare("SELECT id FROM orders WHERE stripe_checkout_session_id = ?1")
    .bind(stub.id)
    .first();
  if (existing) {
    await markHandled(env, event);
    return "duplicate";
  }

  const session = await stripe.checkout.sessions.retrieve(stub.id, {
    expand: ["shipping_cost.shipping_rate"],
  });
  const items = await stripe.checkout.sessions
    .listLineItems(session.id, { limit: 100, expand: ["data.price.product"] })
    .autoPagingToArray({ limit: 500 });

  const email = (session.customer_details?.email ?? session.customer_email ?? "").trim().toLowerCase();
  if (!email) throw new PermanentError(`Session ${session.id} has no customer email`);
  if (!session.currency) throw new PermanentError(`Session ${session.id} has no currency`);
  if (items.length === 0) throw new PermanentError(`Session ${session.id} has no line items`);

  const lines: Line[] = items.map((li) => {
    const product = li.price?.product;
    const metadata = typeof product === "object" && product && !("deleted" in product) ? product.metadata : {};
    const quantity = li.quantity ?? 1;
    return {
      itemId: crypto.randomUUID(),
      variantId: metadata?.variant_id || null,
      name: li.description ?? "Item",
      quantity,
      unitMinor: li.price?.unit_amount ?? Math.round(li.amount_subtotal / quantity),
      totalMinor: li.amount_subtotal,
    };
  });

  // Snapshot sku/size/colour/name from the catalog so later edits never change the order.
  const wanted = [...new Set(lines.flatMap((l) => (l.variantId ? [l.variantId] : [])))];
  const known = new Map<string, { sku: string; size: string; color: string; name: string }>();
  if (wanted.length) {
    const marks = wanted.map((_, i) => `?${i + 1}`).join(",");
    const { results } = await env.DB.prepare(
      `SELECT v.id, v.sku, v.size, v.color, p.name FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id IN (${marks})`,
    )
      .bind(...wanted)
      .all<{ id: string; sku: string; size: string; color: string; name: string }>();
    for (const r of results) known.set(r.id, r);
  }

  const orderId = crypto.randomUUID();
  const ship = session.collected_information?.shipping_details;
  const rate = session.shipping_cost?.shipping_rate;
  const subtotal = session.amount_subtotal ?? lines.reduce((sum, l) => sum + l.totalMinor, 0);
  const shipping = session.total_details?.amount_shipping ?? session.shipping_cost?.amount_total ?? 0;
  const discount = session.total_details?.amount_discount ?? 0;
  const total = session.amount_total ?? subtotal + shipping - discount;
  const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;

  const db = env.DB;
  const statements = [
    db.prepare("INSERT INTO processed_webhook_events (event_id, event_type) VALUES (?1, ?2)").bind(event.id, event.type),
    db
      .prepare(
        `INSERT INTO orders (id, order_number, stripe_checkout_session_id, stripe_payment_intent_id, status, email,
           customer_name, phone, shipping_name, shipping_line1, shipping_line2, shipping_city, shipping_state,
           shipping_postal_code, shipping_country, shipping_method, currency, subtotal_minor, shipping_minor,
           discount_minor, total_minor, promo_code, livemode, paid_at)
         VALUES (?1, ?2, ?3, ?4, 'paid', ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23)
         ON CONFLICT (stripe_checkout_session_id) DO NOTHING`,
      )
      .bind(
        orderId,
        orderNumber(),
        session.id,
        intent,
        email,
        session.customer_details?.name ?? null,
        session.customer_details?.phone ?? null,
        ship?.name ?? null,
        ship?.address?.line1 ?? null,
        ship?.address?.line2 ?? null,
        ship?.address?.city ?? null,
        ship?.address?.state ?? null,
        ship?.address?.postal_code ?? null,
        ship?.address?.country ?? null,
        rate && typeof rate === "object" ? rate.display_name : null,
        session.currency.toUpperCase(),
        subtotal,
        shipping,
        discount,
        total,
        await promoCode(stripe, session),
        session.livemode ? 1 : 0,
        new Date(session.created * 1000).toISOString(), // from the session, so a retry is identical
      ),
  ];

  for (const line of lines) {
    const v = line.variantId ? known.get(line.variantId) : undefined;
    // Items are only inserted if THIS batch created the order (the id exists).
    statements.push(
      db
        .prepare(
          `INSERT INTO order_items (id, order_id, variant_id, product_name, sku, size, color,
             unit_price_minor, quantity, line_total_minor)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10
           WHERE EXISTS (SELECT 1 FROM orders WHERE id = ?2)`,
        )
        .bind(
          line.itemId,
          orderId,
          v ? line.variantId : null,
          v?.name ?? line.name,
          v?.sku ?? "",
          v?.size ?? "",
          v?.color ?? "",
          line.unitMinor,
          line.quantity,
          line.totalMinor,
        ),
    );
    if (v) {
      statements.push(
        db
          .prepare(
            `UPDATE variants SET stock = stock - ?2
             WHERE id = ?1 AND stock >= ?2 AND EXISTS (SELECT 1 FROM order_items WHERE id = ?3)`,
          )
          .bind(line.variantId, line.quantity, line.itemId),
        // changes() is the row count of the UPDATE just above: 1 only if stock covered it.
        db.prepare("UPDATE order_items SET stock_decremented = 1 WHERE id = ?1 AND changes() = 1").bind(line.itemId),
      );
    }
  }

  statements.push(
    db
      .prepare(
        `UPDATE orders SET attention_note = (
           SELECT 'Check before shipping, stock not taken for: ' ||
                  group_concat(CASE WHEN sku = '' THEN product_name ELSE sku END || ' x' || quantity, ', ')
           FROM order_items WHERE order_id = ?1 AND stock_decremented = 0)
         WHERE id = ?1 AND EXISTS (SELECT 1 FROM order_items WHERE order_id = ?1 AND stock_decremented = 0)`,
      )
      .bind(orderId),
  );

  try {
    await db.batch(statements);
  } catch (error) {
    // Another delivery of this same event won the race: the batch rolled back, nothing to redo.
    if (error instanceof Error && error.message.includes(DUPLICATE_EVENT)) return "duplicate";
    throw error;
  }
  return "recorded";
}

/** A refund in the Stripe dashboard: record the amount; a full refund also sets the status. */
export async function recordRefund(env: WebhookEnv, event: Stripe.Event, charge: Stripe.Charge): Promise<void> {
  const intent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!intent) throw new SkipError(`Charge ${charge.id} has no payment intent`);

  try {
    const [, update] = await env.DB.batch([
      env.DB.prepare("INSERT INTO processed_webhook_events (event_id, event_type) VALUES (?1, ?2)").bind(
        event.id,
        event.type,
      ),
      env.DB
        .prepare(
          `UPDATE orders SET refunded_minor = ?1,
             status = CASE WHEN ?2 = 1 THEN 'refunded' ELSE status END,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE stripe_payment_intent_id = ?3`,
        )
        .bind(charge.amount_refunded, charge.refunded ? 1 : 0, intent),
    ]);
    if (!update.meta.changes) console.log(`Refund ${charge.id}: no order for payment ${intent} (not a shop payment)`);
  } catch (error) {
    if (error instanceof Error && error.message.includes(DUPLICATE_EVENT)) return;
    throw error;
  }
}
