"use client";

import { useState } from "react";

interface Variant {
  id: string;
  size: string;
  color: string;
  stock: number;
}

/**
 * Colour and size selection with live stock messaging. The "Add to bag" button is
 * wired to the cart in the next build step (selected.id is the variant to add).
 */
export function VariantPicker({ variants, soldOut }: { variants: Variant[]; soldOut: boolean }) {
  const colors = [...new Set(variants.map((v) => v.color))];
  const [color, setColor] = useState(colors[0] ?? "");
  const [variantId, setVariantId] = useState<string | null>(null);

  const sizes = variants.filter((v) => v.color === color);
  const selected = sizes.find((v) => v.id === variantId) ?? null;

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
        disabled
        data-variant-id={selected?.id ?? ""}
        className="w-full bg-gold px-6 py-4 text-sm tracking-widest text-background uppercase disabled:cursor-not-allowed disabled:opacity-40"
      >
        {soldOut ? "Sold out" : "Add to bag"}
      </button>
      {!soldOut && <p className="text-center text-xs text-muted">Checkout opens soon.</p>}
    </div>
  );
}
