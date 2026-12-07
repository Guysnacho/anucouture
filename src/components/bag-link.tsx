"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";

export function BagLink() {
  const cart = useCart();
  const count = cart?.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  return (
    <Link href="/cart" className="link-underline hover:text-gold-soft">
      Bag{count > 0 && <span className="ml-1 text-gold">({count})</span>}
    </Link>
  );
}
