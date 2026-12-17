import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listFacets, listSitemapProducts } from "@/lib/catalog";
import { imageUrl } from "@/lib/db";
import { absolute } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // the catalog changes without a deploy
  const [products, facets] = await Promise.all([listSitemapProducts(), listFacets()]);
  const pages = ["/", "/shop", "/collections", "/about", "/returns", "/terms", "/privacy"];
  return [
    ...pages.map((path) => ({ url: absolute(path) })),
    ...facets.categories.map((c) => ({ url: absolute(`/shop?category=${encodeURIComponent(c)}`) })),
    ...facets.collections.map((c) => ({ url: absolute(`/collections/${encodeURIComponent(c)}`) })),
    ...products.map((p) => ({
      url: absolute(`/products/${p.slug}`),
      lastModified: p.updatedAt,
      images: p.imageKey ? [absolute(imageUrl(p.imageKey))] : undefined,
    })),
  ];
}
