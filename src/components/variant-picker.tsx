"use client";

import Link from "next/link";
import { useState } from "react";
import { MAX_QUANTITY } from "@/lib/cart-limits";
import { addToCart, useCart } from "@/lib/cart-store";

interface Variant {
  id: string;
  size: string;
  color: string;
  stock: number;
}

/** Colour and size selection with live stock messaging, and "Add to bag". */
export function VariantPicker({ variants, soldOut }: { variants: Variant[]; soldOut: boolean }) {
  const colors = [...new Set(variants.map((v) => v.color))];
  const [color, setColor] = useState(colors[0] ?? "");
  const [variantId, setVariantId] = useState<string | null>(null);

  const sizes = variants.filter((v) => v.color === color);
  const selected = sizes.find((v) => v.id === variantId) ?? null;
  const cart = useCart();
  const inBag = cart?.find((l) => l.variantId === selected?.id)?.quantity ?? 0;
  const atLimit = !!selected && inBag >= Math.min(selected.stock, MAX_QUANTITY);

  return (
    <div className="space-y-6">
      {colors.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-xs tracking-widest text-muted uppercase">
            Colour{color ? `: ${color}` : ""}
          </legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setVariantId(null);
                }}
                aria-pressed={c === color}
                className={`border px-4 py-2 text-sm ${c === color ? "border-gold text-gold-soft" : "border-white/20 text-foreground/80 hover:border-gold"}`}
              >
                {c || "Standard"}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-2 text-xs tracking-widest text-muted uppercase">Size</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((v) => {
            const out = v.stock <= 0;
            return (
              <button
                key={v.id}
                type="button"
                disabled={out}
                onClick={() => setVariantId(v.id)}
                aria-pressed={v.id === variantId}
                className={`min-w-14 border px-4 py-2 text-sm ${
                  out
                    ? "cursor-not-allowed border-white/10 text-muted line-through"
                    : v.id === variantId
                      ? "border-gold bg-gold text-background"
                      : "border-white/20 text-foreground/90 hover:border-gold"
                }`}
              >
                {v.size}
                {out && <span className="sr-only"> (sold out)</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 min-h-5 text-sm text-muted" aria-live="polite">
          {soldOut
            ? "This piece is sold out."
            : !selected
              ? "Select a size"
              : selected.stock <= 3
                ? `Only ${selected.stock} left`
                : "In stock"}
        </p>
      </fieldset>

      <button
        type="button"
        disabled={!selected || atLimit || cart === null}
        onClick={() => selected && addToCart(selected.id, selected.stock)}
        className="w-full bg-gold px-6 py-4 text-sm tracking-widest text-background uppercase transition-colors enabled:hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-40"
      >
        {soldOut ? "Sold out" : atLimit ? "All available are in your bag" : "Add to bag"}
      </button>
      <p className="min-h-5 text-center text-sm text-muted" aria-live="polite">
        {inBag > 0 && (
          <>
            {inBag} in your bag.{" "}
            <Link href="/cart" className="text-gold underline underline-offset-4">View bag</Link>
          </>
        )}
      </p>
    </div>
  );
}
