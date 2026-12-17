import { getCloudflareContext } from "@opennextjs/cloudflare";
import Stripe from "stripe";
import type { PricedCart } from "./cart";
import { getDb, siteUrl } from "./db";
import { newOrderNumber } from "./orders";
import { DESTINATIONS, SHIPPING_PRICES_CONFIRMED, type CountryCode } from "./shipping";

/**
 * The secret key, if checkout may open. Without a key the shop says it is not open
 * yet. While shipping prices are placeholders, only a test key is accepted, so
 * nobody can be charged a made-up price.
 */
function stripeKey(): string | null {
  const key = getCloudflareContext().env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return SHIPPING_PRICES_CONFIRMED || /^(sk|rk)_test_/.test(key) ? key : null;
}

export const checkoutOpen = () => stripeKey() !== null;

/**
 * Creates a Stripe Checkout Session and returns its URL. Orders are written later by
 * the webhook Worker, which takes stock using each line's metadata.variant_id.
 *
 * Stripe's hosted page cannot change shipping options to suit the address typed in,
 * so the country is chosen first and the session allows only that one.
 */
export async function createCheckoutUrl(cart: PricedCart, country: CountryCode): Promise<string> {
  const key = stripeKey();
  if (!key) throw new Error("Checkout is not configured");
  const stripe = new Stripe(key, { apiVersion: "2026-11-18.endive", httpClient: Stripe.createFetchHttpClient() });
  const { shipping } = DESTINATIONS[country];
  const currency = cart.currency.toLowerCase();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: cart.lines.map((line) => {
      const variant = [line.size, line.color].filter(Boolean).join(", ");
      return {
        quantity: line.quantity,
        price_data: {
          currency,
          unit_amount: line.unitMinor,
          product_data: {
            name: variant ? `${line.name} (${variant})` : line.name,
            metadata: { variant_id: line.variantId },
            // Stripe fetches the photo itself, so only a public URL is any use.
            ...(line.image?.startsWith("https://") ? { images: [line.image] } : {}),
          },
        },
      };
    }),
    allow_promotion_codes: true,
    shipping_address_collection: { allowed_countries: [country] },
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: shipping.label,
          fixed_amount: { amount: shipping.amountMinor, currency },
        },
      },
    ],
    phone_number_collection: { enabled: true }, // couriers need one
    adaptive_pricing: { enabled: false }, // charge in the shop's currency only
    success_url: `${siteUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/cart`,
  });
  if (!session.url) throw new Error(`Session ${session.id} has no URL`);
  return session.url;
}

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
