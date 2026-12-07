import Link from "next/link";
import { label, type ProductCardData } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { ProductImage } from "./product-image";

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative overflow-hidden">
        <ProductImage src={product.image} hoverSrc={product.hoverImage} alt={product.name} />
        {product.soldOut ? (
          <span className="absolute top-3 left-3 bg-background/90 px-3 py-1 text-xs tracking-widest text-gold-soft uppercase">
            Sold out
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 translate-y-full bg-background/90 py-3 text-center text-xs tracking-[0.3em] text-gold-soft uppercase transition-transform duration-300 group-hover:translate-y-0 motion-reduce:transform-none"
          >
            View piece
          </span>
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <div>
          <h3 className="link-underline font-serif text-xl text-foreground group-hover:text-gold-soft group-hover:[background-size:100%_1px]">
            {product.name}
          </h3>
          <p className="mt-1 text-xs tracking-widest text-muted uppercase">{label(product.category)}</p>
        </div>
        <p className="text-sm text-foreground/90 transition-colors group-hover:text-gold-soft">
          {formatMoney(product.priceMinor, product.currency)}
        </p>
      </div>
    </Link>
  );
}
