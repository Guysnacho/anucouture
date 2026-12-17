import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductGrid } from "@/components/product-grid";
import { ShopFilters } from "@/components/shop-filters";
import { label, listFacets, listProducts } from "@/lib/catalog";
import { breadcrumbs, JsonLd } from "@/components/json-ld";
import { absolute, ORIGIN, pageMetadata } from "@/lib/seo";

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || undefined;

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  await connection();
  const collection = decodeURIComponent((await params).slug);
  if (!(await listFacets()).collections.includes(collection)) return { title: "Not found" };
  return pageMetadata({
    title: `${label(collection)} collection`,
    description: `The ${label(collection)} collection by Anu Couture: ready-to-wear modern Ankara, shipped to the US, Nigeria and the UK.`,
    path: `/collections/${encodeURIComponent(collection)}`,
  });
}

export default async function CollectionPage({ params, searchParams }: PageProps<"/collections/[slug]">) {
  await connection();
  const collection = decodeURIComponent((await params).slug);
  const query = await searchParams;
  const category = one(query.category);
  const size = one(query.size);

  const [facets, products] = await Promise.all([listFacets(), listProducts({ collection, category, size })]);
  if (!facets.collections.includes(collection)) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14">
      <JsonLd
        data={breadcrumbs([
          ["Home", ORIGIN],
          ["Collections", absolute("/collections")],
          [label(collection), absolute(`/collections/${encodeURIComponent(collection)}`)],
        ])}
      />
      <p className="text-xs tracking-[0.3em] text-gold uppercase">Collection</p>
      <h1 className="mt-2 font-serif text-5xl font-light text-gold-soft">{label(collection)}</h1>

      <div className="my-10 border-y border-white/10 py-6">
        <ShopFilters
          basePath={`/collections/${encodeURIComponent(collection)}`}
          categories={facets.categories}
          sizes={facets.sizes}
          active={{ category, size }}
        />
      </div>

      <ProductGrid products={products} emptyHref={category || size ? `/collections/${encodeURIComponent(collection)}` : undefined} />
    </main>
  );
}
