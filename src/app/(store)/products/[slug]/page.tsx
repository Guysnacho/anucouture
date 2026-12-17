import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductImage } from "@/components/product-image";
import { VariantPicker } from "@/components/variant-picker";
import { getProduct, label } from "@/lib/catalog";
import { siteUrl } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  await connection();
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Not found" };
  const image = product.images[0]?.url;
  return {
    title: product.name,
    description: product.description.slice(0, 160) || `${product.name} by Anu Couture.`,
    openGraph: {
      title: product.name,
      type: "website",
      images: image ? [image.startsWith("/") ? `${siteUrl()}${image}` : image] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  await connection();
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const prices = product.variants.map((v) => v.priceMinor);
  const from = prices.length ? Math.min(...prices) : product.priceMinor;
  const varies = prices.some((p) => p !== from);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <nav aria-label="Breadcrumb" className="mb-8 text-xs tracking-widest text-muted uppercase">
        <Link href="/shop" className="hover:text-gold-soft">Shop</Link>
        <span className="mx-2">/</span>
        <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-gold-soft">
          {label(product.category)}
        </Link>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <div className="space-y-4">
          {product.images.length === 0 ? (
            <ProductImage src={null} alt={product.name} />
          ) : (
            product.images.map((image, i) => (
              <ProductImage key={image.url} src={image.url} alt={image.alt} priority={i === 0} />
            ))
          )}
        </div>

        <div className="md:sticky md:top-8 md:self-start">
          <h1 className="font-serif text-4xl font-light text-gold-soft sm:text-5xl">{product.name}</h1>
          <p className="mt-3 text-xl text-foreground">
            {varies ? "From " : ""}
            {formatMoney(from, product.currency)}
          </p>
          <p className="mt-1 text-xs text-muted">Shipping calculated at checkout. We ship to the US, Nigeria and the UK.</p>

          {product.description && (
            <p className="mt-6 leading-relaxed whitespace-pre-line text-foreground/80">{product.description}</p>
          )}

          <div className="mt-8">
            <VariantPicker
              variants={product.variants.map(({ id, size, color, stock }) => ({ id, size, color, stock }))}
              soldOut={product.soldOut}
            />
          </div>

          <details className="mt-8 border-t border-white/10 pt-4">
            <summary className="cursor-pointer text-sm tracking-widest text-foreground/90 uppercase">Size guide</summary>
            <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted">
              {product.sizeGuide ??
                "Measurements for this piece are coming soon. Message us on Instagram and we will happily help you find your fit."}
            </p>
          </details>
        </div>
      </div>
    </main>
  );
}
