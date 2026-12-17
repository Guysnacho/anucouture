import type { Metadata } from "next";
import { connection } from "next/server";
import { ProductGrid } from "@/components/product-grid";
import { ShopFilters } from "@/components/shop-filters";
import { label, listFacets, listProducts } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || undefined;

export async function generateMetadata({ searchParams }: PageProps<"/shop">): Promise<Metadata> {
  await connection();
  const category = one((await searchParams).category);
  // A real category is its own page in search results. Size filters point back to it.
  if (category && (await listFacets()).categories.includes(category)) {
    return pageMetadata({
      title: `${label(category)} in modern Ankara`,
      description: `Shop ${label(category).toLowerCase()} from Anu Couture: ready-to-wear modern Ankara, shipped to the US, Nigeria and the UK.`,
      path: `/shop?category=${encodeURIComponent(category)}`,
    });
  }
  return pageMetadata({
    title: "Shop modern Ankara",
    description: "Shop Anu Couture: ready-to-wear modern Ankara, bubas, bonnets and adire, shipped to the US, Nigeria and the UK.",
    path: "/shop",
  });
}

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  await connection();
  const query = await searchParams;
  const category = one(query.category);
  const size = one(query.size);

  const [facets, products] = await Promise.all([listFacets(), listProducts({ category, size })]);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14">
      <h1 className="font-serif text-5xl font-light text-gold-soft">Shop</h1>
      <p className="mt-3 max-w-xl text-muted">Modern Ankara, ready to wear.</p>

      <div className="my-10 border-y border-white/10 py-6">
        <ShopFilters basePath="/shop" categories={facets.categories} sizes={facets.sizes} active={{ category, size }} />
      </div>

      <ProductGrid products={products} emptyHref={category || size ? "/shop" : undefined} />
    </main>
  );
}
