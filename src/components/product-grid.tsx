import Link from "next/link";
import type { ProductCardData } from "@/lib/catalog";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, emptyHref }: { products: ProductCardData[]; emptyHref?: string }) {
  if (products.length === 0) {
    return (
      <div className="border border-white/10 px-6 py-16 text-center">
        <p className="font-serif text-2xl text-gold-soft">Nothing here just yet</p>
        <p className="mt-2 text-sm text-muted">Try a different filter, or come back soon: new pieces are on the way.</p>
        {emptyHref && (
          <Link href={emptyHref} className="mt-6 inline-block text-sm text-gold underline underline-offset-4">
            See everything
          </Link>
        )}
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
