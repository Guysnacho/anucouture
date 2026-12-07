"use server";

import { redirect } from "next/navigation";
import { priceCart } from "@/lib/cart";
import type { CartLine } from "@/lib/cart-limits";
import { createTestOrder, testOrdersEnabled } from "@/lib/checkout";
import { fail, field, type FormState } from "@/lib/forms";

export async function getPricedCart(lines: CartLine[]) {
  return priceCart(lines);
}

/** `next dev` only. Stock is rechecked here, exactly as real checkout must do. */
export async function placeTestOrder(_: FormState, data: FormData): Promise<FormState> {
  if (!testOrdersEnabled) return fail("Online checkout is not open yet.");
  const email = field(data, "email").toLowerCase();
  const name = field(data, "name");
  if (!/^\S+@\S+\.\S+$/.test(email) || !name) return fail("Enter a name and a valid email.");

  let lines: CartLine[] = [];
  try {
    lines = JSON.parse(field(data, "lines", 5000));
  } catch {
    return fail("Your bag could not be read.");
  }
  const cart = await priceCart(lines);
  if (!cart.ready) return fail("Something in your bag changed. Check it and try again.");
  redirect(`/checkout/success?session_id=${await createTestOrder(cart, email, name)}`);
}
