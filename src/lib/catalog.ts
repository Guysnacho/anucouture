import { getDb, imageUrl } from "./db";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  category: string;
  collection: string | null;
  priceMinor: number;
  currency: string;
  image: string | null;
  /** The second photo, shown when the card is hovered. */
  hoverImage: string | null;
  soldOut: boolean;
}

export interface ProductFilters {
  category?: string;
  size?: string;
  collection?: string;
  limit?: number;
}

interface CardRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  collection: string | null;
  price_minor: number;
  currency: string;
  image_key: string | null;
  hover_key: string | null;
  stock: number;
}

/** Published products, newest first. A size filter keeps products with that size in stock. */
export async function listProducts(filters: ProductFilters = {}): Promise<ProductCardData[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT p.id, p.slug, p.name, p.category, p.collection, p.price_minor, p.currency,
         (SELECT r2_key FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1) AS image_key,
         (SELECT r2_key FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1 OFFSET 1) AS hover_key,
         (SELECT COALESCE(SUM(v.stock), 0) FROM variants v WHERE v.product_id = p.id AND v.active = 1) AS stock
       FROM products p
       WHERE p.published = 1
         AND (?1 IS NULL OR p.category = ?1)
         AND (?2 IS NULL OR p.collection = ?2)
         AND (?3 IS NULL OR EXISTS (
               SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.active = 1 AND v.size = ?3 AND v.stock > 0))
       ORDER BY p.created_at DESC, p.name
       LIMIT ?4`,
    )
    .bind(filters.category ?? null, filters.collection ?? null, filters.size ?? null, filters.limit ?? 100)
    .all<CardRow>();
  return results.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.category,
    collection: r.collection,
    priceMinor: r.price_minor,
    currency: r.currency,
    image: r.image_key ? imageUrl(r.image_key) : null,
    hoverImage: r.hover_key ? imageUrl(r.hover_key) : null,
    soldOut: r.stock <= 0,
  }));
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "One size"];
const bySize = (a: string, b: string) => {
  const ia = SIZE_ORDER.indexOf(a);
  const ib = SIZE_ORDER.indexOf(b);
  return ia === -1 && ib === -1 ? a.localeCompare(b, "en", { numeric: true }) : (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
};

/** Every published product, with what the sitemap needs. */
export async function listSitemapProducts(): Promise<{ slug: string; updatedAt: string; imageKey: string | null }[]> {
  const { results } = await getDb()
    .prepare(
      `SELECT p.slug, p.updated_at,
         (SELECT r2_key FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1) AS image_key
       FROM products p WHERE p.published = 1 ORDER BY p.created_at DESC`,
    )
    .all<{ slug: string; updated_at: string; image_key: string | null }>();
  return results.map((r) => ({ slug: r.slug, updatedAt: r.updated_at, imageKey: r.image_key }));
}

/** What the filter bars can offer: categories, collections and sizes of published products. */
export async function listFacets(): Promise<{ categories: string[]; collections: string[]; sizes: string[] }> {
  const db = getDb();
  const [cats, cols, sizes] = await Promise.all([
    db.prepare("SELECT DISTINCT category AS v FROM products WHERE published = 1 ORDER BY category").all<{ v: string }>(),
    db
      .prepare("SELECT DISTINCT collection AS v FROM products WHERE published = 1 AND collection IS NOT NULL ORDER BY collection")
      .all<{ v: string }>(),
    db
      .prepare(
        `SELECT DISTINCT v.size AS v FROM variants v JOIN products p ON p.id = v.product_id
         WHERE p.published = 1 AND v.active = 1`,
      )
      .all<{ v: string }>(),
  ]);
  return {
    categories: cats.results.map((r) => r.v),
    collections: cols.results.map((r) => r.v),
    sizes: sizes.results.map((r) => r.v).sort(bySize),
  };
}

export interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collection: string | null;
  priceMinor: number;
  currency: string;
  sizeGuide: string | null;
  images: { url: string; alt: string }[];
  variants: { id: string; size: string; color: string; stock: number; priceMinor: number }[];
  soldOut: boolean;
}

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  const db = getDb();
  const p = await db
    .prepare(
      `SELECT id, slug, name, description, category, collection, price_minor, currency, size_guide
       FROM products WHERE slug = ?1 AND published = 1`,
    )
    .bind(slug)
    .first<{
      id: string; slug: string; name: string; description: string; category: string;
      collection: string | null; price_minor: number; currency: string; size_guide: string | null;
    }>();
  if (!p) return null;

  const [images, variants] = await Promise.all([
    db
      .prepare("SELECT r2_key, alt FROM product_images WHERE product_id = ?1 ORDER BY position, id")
      .bind(p.id)
      .all<{ r2_key: string; alt: string }>(),
    db
      .prepare(
        `SELECT id, size, color, stock, price_override_minor FROM variants
         WHERE product_id = ?1 AND active = 1 ORDER BY position, size`,
      )
      .bind(p.id)
      .all<{ id: string; size: string; color: string; stock: number; price_override_minor: number | null }>(),
  ]);

  const list = variants.results.map((v) => ({
    id: v.id,
    size: v.size,
    color: v.color,
    stock: v.stock,
    priceMinor: v.price_override_minor ?? p.price_minor,
  }));
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    category: p.category,
    collection: p.collection,
    priceMinor: p.price_minor,
    currency: p.currency,
    sizeGuide: p.size_guide,
    images: images.results.map((i) => ({ url: imageUrl(i.r2_key), alt: i.alt || p.name })),
    variants: list,
    soldOut: list.every((v) => v.stock <= 0),
  };
}

/** "dresses" -> "Dresses", "heritage-edit" -> "Heritage Edit". */
export const label = (s: string) => s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
