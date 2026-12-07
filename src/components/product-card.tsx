import Link from "next/link";
import { label, type ProductCardData } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { ProductImage } from "./product-image";

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative">
        <ProductImage
          src={product.image}
          alt={product.name}
          className="transition-opacity duration-300 group-hover:opacity-90"
        />
        {product.soldOut && (
          <span className="absolute top-3 left-3 bg-background/90 px-3 py-1 text-xs tracking-widest text-gold-soft uppercase">
            Sold out
          </span>
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <div>
          <h3 className="font-serif text-xl text-foreground group-hover:text-gold-soft">{product.name}</h3>
          <p className="mt-1 text-xs tracking-widest text-muted uppercase">{label(product.category)}</p>
        </div>
        <p className="text-sm text-foreground/90">{formatMoney(product.priceMinor, product.currency)}</p>
      </div>
    </Link>
  );
}
