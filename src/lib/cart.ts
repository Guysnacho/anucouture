import { getDb, imageUrl } from "./db";
import { MAX_LINES, MAX_QUANTITY, type CartLine } from "./cart-limits";

export interface PricedLine {
  variantId: string;
  quantity: number;
  name: string;
  slug: string;
  sku: string;
  size: string;
  color: string;
  image: string | null;
  currency: string;
  unitMinor: number;
  stock: number;
  /** Why this line cannot be bought as it stands, if it cannot. */
  problem: string | null;
}

export interface PricedCart {
  lines: PricedLine[];
  subtotalMinor: number;
  currency: string;
  ready: boolean;
}

/**
 * Prices and stock always come from the database. The browser only ever says which
 * variant and how many, and is not trusted about either.
 */
export async function priceCart(input: CartLine[]): Promise<PricedCart> {
  const wanted = new Map<string, number>();
  for (const line of Array.isArray(input) ? input.slice(0, MAX_LINES) : []) {
    if (typeof line?.variantId !== "string" || !Number.isInteger(line.quantity) || line.quantity < 1) continue;
    wanted.set(line.variantId, Math.min(MAX_QUANTITY, (wanted.get(line.variantId) ?? 0) + line.quantity));
  }
  if (wanted.size === 0) return { lines: [], subtotalMinor: 0, currency: "USD", ready: false };

  const ids = [...wanted.keys()];
  const marks = ids.map((_, i) => `?${i + 1}`).join(",");
  const { results } = await getDb()
    .prepare(
      `SELECT v.id, v.sku, v.size, v.color, v.stock, COALESCE(v.price_override_minor, p.price_minor) AS unit,
         p.name, p.slug, p.currency,
         (SELECT r2_key FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1) AS image_key
       FROM variants v JOIN products p ON p.id = v.product_id
       WHERE v.id IN (${marks}) AND v.active = 1 AND p.published = 1`,
    )
    .bind(...ids)
    .all<{
      id: string; sku: string; size: string; color: string; stock: number; unit: number;
      name: string; slug: string; currency: string; image_key: string | null;
    }>();
  const found = new Map(results.map((r) => [r.id, r]));

  const lines: PricedLine[] = ids.map((variantId) => {
    const quantity = wanted.get(variantId)!;
    const row = found.get(variantId);
    if (!row) {
      return {
        variantId, quantity, name: "Unavailable item", slug: "", sku: "", size: "", color: "", image: null,
        currency: "USD", unitMinor: 0, stock: 0, problem: "This piece is no longer available.",
      };
    }
    return {
      variantId,
      quantity,
      name: row.name,
      slug: row.slug,
      sku: row.sku,
      size: row.size,
      color: row.color,
      image: row.image_key ? imageUrl(row.image_key) : null,
      currency: row.currency,
      unitMinor: row.unit,
      stock: row.stock,
      problem: row.stock <= 0 ? "Sold out." : row.stock < quantity ? `Only ${row.stock} left.` : null,
    };
  });

  const currencies = new Set(lines.filter((l) => l.slug).map((l) => l.currency));
  return {
    lines,
    subtotalMinor: lines.reduce((sum, l) => sum + l.unitMinor * l.quantity, 0),
    currency: [...currencies][0] ?? "USD",
    ready: currencies.size === 1 && lines.every((l) => !l.problem),
  };
}
