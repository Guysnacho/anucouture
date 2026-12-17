"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Input } from "@/components/fields";
import { ProductImage } from "@/components/product-image";
import type { PricedCart } from "@/lib/cart";
import { MAX_QUANTITY } from "@/lib/cart-limits";
import { setQuantity, useCart } from "@/lib/cart-store";
import { formatMoney } from "@/lib/money";
import { DESTINATIONS } from "@/lib/shipping";
import { getPricedCart, placeTestOrder, startCheckout } from "./actions";

export function CartView({ checkout, testOrders }: { checkout: boolean; testOrders: boolean }) {
  const cart = useCart();
  const [priced, setPriced] = useState<{ key: string; cart: PricedCart } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const key = cart ? JSON.stringify(cart) : null;

  // Every change to the bag rechecks price and stock on the server.
  useEffect(() => {
    if (!key) return;
    let current = true;
    getPricedCart(JSON.parse(key))
      .then((result) => current && setPriced({ key, cart: result }))
      .catch(() => current && setFailedKey(key));
    return () => {
      current = false;
    };
  }, [key]);

  if (cart && cart.length === 0) {
    return (
      <div className="border border-white/10 px-6 py-16 text-center">
        <p className="font-serif text-2xl text-gold-soft">Your bag is empty</p>
        <Link href="/shop" className="mt-6 inline-block text-sm text-gold underline underline-offset-4">
          Browse the shop
        </Link>
      </div>
    );
  }
  if (key && failedKey === key) return <p className="text-red-300">We could not load your bag. Refresh to try again.</p>;
  if (!priced) return <p className="text-muted">Loading your bag…</p>;

  const stale = priced.key !== key;
  const { lines, currency, subtotalMinor, ready } = priced.cart;

  return (
    <div className={stale ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={stale}>
      <ul className="divide-y divide-white/10 border-y border-white/10">
        {lines.map((line) => (
          <li key={line.variantId} className="flex gap-4 py-5">
            <div className="w-20 shrink-0">
              <ProductImage src={line.image} alt={line.name} />
            </div>
            <div className="flex-1">
              {line.slug ? (
                <Link href={`/products/${line.slug}`} className="font-serif text-xl hover:text-gold-soft">
                  {line.name}
                </Link>
              ) : (
                <p className="font-serif text-xl">{line.name}</p>
              )}
              <p className="text-xs tracking-widest text-muted uppercase">
                {[line.size, line.color].filter(Boolean).join(" · ")}
              </p>
              {line.problem && <p className="mt-1 text-sm text-red-300">{line.problem}</p>}
              <div className="mt-3 flex items-center gap-3 text-sm">
                <Step label={`One less ${line.name}`} onClick={() => setQuantity(line.variantId, line.quantity - 1)} off={line.quantity <= 1}>
                  −
                </Step>
                <span aria-live="polite">{line.quantity}</span>
                <Step
                  label={`One more ${line.name}`}
                  onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                  off={line.quantity >= Math.min(line.stock, MAX_QUANTITY)}
                >
                  +
                </Step>
                <button type="button" onClick={() => setQuantity(line.variantId, 0)} className="ml-2 text-muted underline underline-offset-4 hover:text-gold-soft">
                  Remove
                </button>
              </div>
            </div>
            <p className="text-sm">{formatMoney(line.unitMinor * line.quantity, line.currency)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex justify-between text-lg">
        <span>Subtotal</span>
        <span>{formatMoney(subtotalMinor, currency)}</span>
      </div>
      <p className="mt-1 text-xs text-muted">Shipping and discount codes are applied at checkout.</p>

      {checkout ? (
        <ActionForm action={startCheckout} submit="Checkout" className="mt-6 space-y-4">
          <input type="hidden" name="lines" value={key ?? "[]"} />
          <label className="block text-sm">
            <span className="mb-1 block text-muted">Ship to</span>
            <select name="country" required defaultValue="" className="w-full border border-white/20 bg-background px-3 py-2">
              <option value="" disabled>
                Choose a country
              </option>
              {Object.entries(DESTINATIONS).map(([code, { name, shipping }]) => (
                <option key={code} value={code}>
                  {name}: {shipping.label.split(" ")[0]} {formatMoney(shipping.amountMinor, currency)}
                </option>
              ))}
            </select>
          </label>
          {!ready && <p className="text-sm text-red-300">Fix the items above first.</p>}
        </ActionForm>
      ) : (
        <button type="button" disabled className="mt-6 w-full cursor-not-allowed bg-gold px-6 py-4 text-sm tracking-widest text-background uppercase opacity-40">
          Checkout opens soon
        </button>
      )}

      {testOrders && (
        <ActionForm action={placeTestOrder} submit="Place test order" variant="quiet" className="mt-10 space-y-4 border border-dashed border-gold/40 p-5">
          <p className="text-sm text-muted">
            Local development only. Records a fake paid order so you can try tracking, returns and the admin. No payment is taken.
          </p>
          <input type="hidden" name="lines" value={key ?? "[]"} />
          <Input label="Name" name="name" required />
          <Input label="Email" name="email" type="email" required />
          {!ready && <p className="text-sm text-red-300">Fix the items above first.</p>}
        </ActionForm>
      )}
    </div>
  );
}

function Step({ label, off, onClick, children }: { label: string; off: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={off} onClick={onClick} className="size-8 border border-white/20 hover:border-gold disabled:opacity-30">
      {children}
    </button>
  );
}
