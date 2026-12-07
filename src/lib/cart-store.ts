"use client";

import { useSyncExternalStore } from "react";

import { MAX_LINES, MAX_QUANTITY, type CartLine } from "./cart-limits";

/** The bag lives in localStorage: variant ids and quantities only, no database. */

const KEY = "ac-bag";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY };

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache.lines; // storage blocked: the bag lasts for this visit only
  }
  if (raw !== cache.raw) {
    let lines = EMPTY;
    try {
      const parsed: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(parsed)) {
        lines = parsed.filter((l) => typeof l?.variantId === "string" && Number.isInteger(l?.quantity) && l.quantity > 0);
      }
    } catch {
      // A damaged value is treated as an empty bag.
    }
    cache = { raw, lines };
  }
  return cache.lines;
}

function write(lines: CartLine[]) {
  const raw = JSON.stringify(lines);
  cache = { raw, lines };
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // See read().
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify); // another tab changed the bag
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/** Null while rendering on the server, where the bag is unknown. */
export function useCart(): CartLine[] | null {
  return useSyncExternalStore<CartLine[] | null>(subscribe, read, () => null);
}

export function addToCart(variantId: string, max: number) {
  const lines = read();
  const current = lines.find((l) => l.variantId === variantId)?.quantity ?? 0;
  if (!current && lines.length >= MAX_LINES) return;
  setQuantity(variantId, Math.min(current + 1, max, MAX_QUANTITY));
}

export function setQuantity(variantId: string, quantity: number) {
  const lines = read();
  if (quantity < 1) write(lines.filter((l) => l.variantId !== variantId));
  else if (lines.some((l) => l.variantId === variantId)) {
    write(lines.map((l) => (l.variantId === variantId ? { variantId, quantity } : l)));
  } else write([...lines, { variantId, quantity }]);
}

export const clearCart = () => write(EMPTY);
