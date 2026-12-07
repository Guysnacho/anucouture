import { getDb, imageUrl } from "./db";

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collection: string | null;
  price_minor: number;
  currency: string;
  size_guide: string | null;
  published: number;
}

export interface AdminVariant {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  price_override_minor: number | null;
  active: number;
}

export async function listAllProducts() {
  const { results } = await getDb()
    .prepare(
      `SELECT p.*,
         (SELECT COALESCE(SUM(stock), 0) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS stock,
         (SELECT r2_key FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1) AS image_key
       FROM products p ORDER BY p.created_at DESC, p.name`,
    )
    .all<AdminProduct & { stock: number; image_key: string | null }>();
  return results.map((p) => ({ ...p, image: p.image_key ? imageUrl(p.image_key) : null }));
}

export async function getAdminProduct(id: string) {
  const db = getDb();
  const product = await db.prepare("SELECT * FROM products WHERE id = ?1").bind(id).first<AdminProduct>();
  if (!product) return null;
  const [variants, images] = await Promise.all([
    db.prepare("SELECT * FROM variants WHERE product_id = ?1 ORDER BY position, size").bind(id).all<AdminVariant>(),
    db
      .prepare("SELECT id, r2_key, alt FROM product_images WHERE product_id = ?1 ORDER BY position, id")
      .bind(id)
      .all<{ id: string; r2_key: string; alt: string }>(),
  ]);
  return {
    ...product,
    variants: variants.results,
    images: images.results.map((i) => ({ id: i.id, alt: i.alt, url: imageUrl(i.r2_key) })),
  };
}

export async function dashboard() {
  const db = getDb();
  const [counts, lowStock, attention] = await Promise.all([
    db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM orders WHERE status = 'paid') AS to_pack,
           (SELECT COUNT(*) FROM orders WHERE status = 'packed') AS to_ship,
           (SELECT COUNT(*) FROM return_requests WHERE status = 'requested') AS returns,
           (SELECT COUNT(*) FROM products WHERE published = 1) AS published`,
      )
      .first<{ to_pack: number; to_ship: number; returns: number; published: number }>(),
    db
      .prepare(
        `SELECT p.id, p.name, v.size, v.color, v.stock FROM variants v JOIN products p ON p.id = v.product_id
         WHERE p.published = 1 AND v.active = 1 AND v.stock <= 2 ORDER BY v.stock, p.name LIMIT 20`,
      )
      .all<{ id: string; name: string; size: string; color: string; stock: number }>(),
    db
      .prepare("SELECT id, order_number, attention_note FROM orders WHERE attention_note IS NOT NULL ORDER BY paid_at DESC LIMIT 20")
      .all<{ id: string; order_number: string; attention_note: string }>(),
  ]);
  return { counts: counts!, lowStock: lowStock.results, attention: attention.results };
}
