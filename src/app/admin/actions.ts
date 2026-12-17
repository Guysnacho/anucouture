"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/access";
import { getDb } from "@/lib/db";
import { fail, field, ok, type FormState } from "@/lib/forms";
import { parseMoney } from "@/lib/money";
import { cancelOrder, clearAttention, isWebUrl, markDelivered, markPacked, saveShipment } from "@/lib/orders";
import { RETURN_STATUSES, updateReturnRequest } from "@/lib/returns";

/*
 * Every action starts with requireAdmin(). Server Actions can be posted to any URL,
 * including ones Cloudflare Access does not cover.
 */

const done = (message: string) => {
  revalidatePath("/", "layout");
  return ok(message);
};
const STALE = "That order has already moved on. Refresh the page.";

// ---- Orders ----

export async function packOrder(id: string): Promise<FormState> {
  await requireAdmin();
  return (await markPacked(id)) ? done("Marked as packed.") : fail(STALE);
}

export async function shipOrder(id: string, _: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const url = field(data, "trackingUrl", 500);
  if (url && !isWebUrl(url)) return fail("The tracking link must start with https://");
  const saved = await saveShipment(id, field(data, "carrier", 60), field(data, "trackingNumber", 100), url);
  return saved ? done("Shipment saved.") : fail(STALE);
}

export async function deliverOrder(id: string): Promise<FormState> {
  await requireAdmin();
  return (await markDelivered(id)) ? done("Marked as delivered.") : fail(STALE);
}

export async function cancel(id: string): Promise<FormState> {
  await requireAdmin();
  return (await cancelOrder(id)) ? done("Cancelled and restocked.") : fail(STALE);
}

export async function dismissAttention(id: string): Promise<FormState> {
  await requireAdmin();
  await clearAttention(id);
  return done("Cleared.");
}

// ---- Returns ----

export async function reviewReturn(id: string, _: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const status = field(data, "status", 20);
  if (!(RETURN_STATUSES as readonly string[]).includes(status)) return fail("Unknown status.");
  return (await updateReturnRequest(id, status, field(data, "note", 1000))) ? done("Saved.") : fail("Request not found.");
}

// ---- Products ----

const slugify = (value: string) =>
  value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

const isUniqueError = (error: unknown) => error instanceof Error && error.message.includes("UNIQUE constraint");

function productFields(data: FormData) {
  const name = field(data, "name", 120);
  const slug = slugify(field(data, "slug", 120) || name);
  const category = slugify(field(data, "category", 60));
  const price = parseMoney(field(data, "price", 20), "USD");
  if (!name || !slug || !category) return "Name and category are required.";
  if (price === null) return "Enter a price like 85 or 85.00.";
  return {
    name,
    slug,
    category,
    price,
    collection: slugify(field(data, "collection", 60)) || null,
    description: field(data, "description", 4000),
    sizeGuide: field(data, "sizeGuide", 4000) || null,
  };
}

export async function createProduct(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const p = productFields(data);
  if (typeof p === "string") return fail(p);
  const id = crypto.randomUUID();
  try {
    await getDb()
      .prepare(
        `INSERT INTO products (id, slug, name, description, category, collection, price_minor, currency, size_guide)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'USD', ?8)`,
      )
      .bind(id, p.slug, p.name, p.description, p.category, p.collection, p.price, p.sizeGuide)
      .run();
  } catch (error) {
    if (isUniqueError(error)) return fail("Another product already uses that web address (slug).");
    throw error;
  }
  revalidatePath("/", "layout");
  redirect(`/admin/products/${id}`);
}

export async function updateProduct(id: string, _: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const p = productFields(data);
  if (typeof p === "string") return fail(p);
  try {
    await getDb()
      .prepare(
        `UPDATE products SET slug = ?2, name = ?3, description = ?4, category = ?5, collection = ?6, price_minor = ?7,
           size_guide = ?8, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?1`,
      )
      .bind(id, p.slug, p.name, p.description, p.category, p.collection, p.price, p.sizeGuide)
      .run();
  } catch (error) {
    if (isUniqueError(error)) return fail("Another product already uses that web address (slug).");
    throw error;
  }
  return done("Saved.");
}

export async function setPublished(id: string, published: boolean): Promise<FormState> {
  await requireAdmin();
  await getDb().prepare("UPDATE products SET published = ?2 WHERE id = ?1").bind(id, published ? 1 : 0).run();
  return done(published ? "Now visible in the shop." : "Hidden from the shop.");
}

/**
 * Removes a product with its sizes and photos (the database cascades). Past orders
 * keep their own copy of the name, size and price, so they are unaffected.
 */
export async function deleteProduct(id: string): Promise<FormState> {
  await requireAdmin();
  const db = getDb();
  // One transaction, so no photo can be added between reading the keys and deleting.
  const [photos] = await db.batch<{ r2_key: string }>([
    db.prepare("SELECT r2_key FROM product_images WHERE product_id = ?1").bind(id),
    db.prepare("DELETE FROM products WHERE id = ?1").bind(id),
  ]);
  const keys = photos.results.map((p) => p.r2_key);
  if (keys.length) await getCloudflareContext().env.PRODUCT_IMAGES.delete(keys);
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

/** Adds a size/colour (variantId null) or edits one. */
export async function saveVariant(productId: string, variantId: string | null, _: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const size = field(data, "size", 30);
  const color = field(data, "color", 40);
  const stockText = field(data, "stock", 6);
  const overrideText = field(data, "priceOverride", 20);
  const override = overrideText ? parseMoney(overrideText, "USD") : null;
  if (!size) return fail("Size is required.");
  if (!/^\d+$/.test(stockText)) return fail("Stock must be a whole number.");
  if (overrideText && override === null) return fail("Price must look like 85 or 85.00.");
  const stock = Number(stockText);
  const sku =
    field(data, "sku", 60) || `${slugify(size) || "os"}-${slugify(color) || "std"}-${crypto.randomUUID().slice(0, 6)}`.toUpperCase();
  const db = getDb();

  try {
    if (!variantId) {
      await db
        .prepare(
          `INSERT INTO variants (id, product_id, sku, size, color, stock, price_override_minor, position)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, (SELECT COALESCE(MAX(position) + 1, 0) FROM variants WHERE product_id = ?2))`,
        )
        .bind(crypto.randomUUID(), productId, sku, size, color, stock, override)
        .run();
      return done("Added.");
    }
    // Only save over the stock figure this form was opened with, so an order that
    // arrived in the meantime is never silently undone.
    const { meta } = await db
      .prepare(
        `UPDATE variants SET sku = ?3, size = ?4, color = ?5, stock = ?6, price_override_minor = ?7, active = ?8
         WHERE id = ?1 AND product_id = ?2 AND stock = ?9`,
      )
      .bind(variantId, productId, sku, size, color, stock, override, data.get("active") === "on" ? 1 : 0,
        Number(field(data, "previousStock", 6)))
      .run();
    if (!meta.changes) {
      revalidatePath("/", "layout");
      return fail("Stock changed while you were editing. Check the new number and save again.");
    }
  } catch (error) {
    if (isUniqueError(error)) return fail("That size and colour, or SKU, already exists.");
    throw error;
  }
  return done("Saved.");
}

// ---- Photos ----

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Decided from the file's first bytes, not from what the browser claims. */
function imageType(head: Uint8Array): { type: string; ext: string } | null {
  const text = String.fromCharCode(...head);
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (head[0] === 0x89 && text.slice(1, 4) === "PNG") return { type: "image/png", ext: "png" };
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}

export async function uploadPhoto(productId: string, data: FormData): Promise<FormState> {
  await requireAdmin();
  const file = data.get("photo");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a photo.");
  if (file.size > MAX_PHOTO_BYTES) return fail("That photo is over 5 MB.");
  const bytes = await file.arrayBuffer();
  const kind = imageType(new Uint8Array(bytes.slice(0, 12)));
  if (!kind) return fail("Use a JPEG, PNG or WebP photo.");

  const db = getDb();
  const product = await db.prepare("SELECT name FROM products WHERE id = ?1").bind(productId).first<{ name: string }>();
  if (!product) return fail("Product not found.");

  const key = `products/${productId}/${crypto.randomUUID()}.${kind.ext}`;
  await getCloudflareContext().env.PRODUCT_IMAGES.put(key, bytes, { httpMetadata: { contentType: kind.type } });
  await db
    .prepare(
      `INSERT INTO product_images (id, product_id, r2_key, alt, position)
       VALUES (?1, ?2, ?3, ?4, (SELECT COALESCE(MAX(position) + 1, 0) FROM product_images WHERE product_id = ?2))`,
    )
    .bind(crypto.randomUUID(), productId, key, product.name)
    .run();
  return done("Photo added.");
}

/** Moves a photo to the front: it becomes the one shown in the shop. */
export async function makeMainPhoto(productId: string, imageId: string): Promise<FormState> {
  await requireAdmin();
  await getDb()
    .prepare(
      `UPDATE product_images SET position = (SELECT MIN(position) - 1 FROM product_images WHERE product_id = ?1)
       WHERE id = ?2 AND product_id = ?1`,
    )
    .bind(productId, imageId)
    .run();
  return done("Main photo updated.");
}

export async function deletePhoto(productId: string, imageId: string): Promise<FormState> {
  await requireAdmin();
  const row = await getDb()
    .prepare("DELETE FROM product_images WHERE id = ?2 AND product_id = ?1 RETURNING r2_key")
    .bind(productId, imageId)
    .first<{ r2_key: string }>();
  if (row) await getCloudflareContext().env.PRODUCT_IMAGES.delete(row.r2_key);
  return done("Photo deleted.");
}
