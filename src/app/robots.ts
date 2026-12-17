import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteUrl } from "@/lib/db";
import { ORIGIN } from "@/lib/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection(); // SITE_URL differs between production and previews
  if (siteUrl() !== ORIGIN) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    // Pages that must stay out of results say so themselves (noindex); crawlers have
    // to be able to read them to see that.
    rules: { userAgent: "*", allow: "/", disallow: "/admin" },
    sitemap: `${ORIGIN}/sitemap.xml`,
  };
}
