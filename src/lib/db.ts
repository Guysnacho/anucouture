import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The D1 database. The binding only exists per request, so call this inside a request. */
export function getDb(): D1Database {
  return getCloudflareContext().env.DB;
}

/**
 * Public URL of a product photo. In production PRODUCT_IMAGE_BASE_URL is the public
 * R2 domain; locally it is "/images", served from the local bucket by
 * src/app/images/[...key]/route.ts.
 */
export function imageUrl(key: string): string {
  const base = getCloudflareContext().env.PRODUCT_IMAGE_BASE_URL.replace(/\/+$/, "");
  return `${base}/${key}`;
}

export function siteUrl(): string {
  return getCloudflareContext().env.SITE_URL.replace(/\/+$/, "");
}
