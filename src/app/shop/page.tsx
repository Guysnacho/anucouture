import type { Metadata } from "next";
import { connection } from "next/server";
import { ProductGrid } from "@/components/product-grid";
import { ShopFilters } from "@/components/shop-filters";
import { listFacets, listProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop Anu Couture: ready-to-wear modern Ankara, bubas, bonnets and adire.",
};

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || undefined;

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
