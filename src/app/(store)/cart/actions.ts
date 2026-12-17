"use server";

import { redirect } from "next/navigation";
import { priceCart } from "@/lib/cart";
import type { CartLine } from "@/lib/cart-limits";
import { checkoutOpen, createCheckoutUrl, createTestOrder, testOrdersEnabled } from "@/lib/checkout";
import { fail, field, type FormState } from "@/lib/forms";
import { isCountryCode } from "@/lib/shipping";

export async function getPricedCart(lines: CartLine[]) {
  return priceCart(lines);
}

/** The bag as posted by a form, priced and stock-checked afresh. Null if unreadable. */
async function postedCart(data: FormData) {
  try {
    return await priceCart(JSON.parse(field(data, "lines", 5000)) as CartLine[]);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

const CHANGED = "Something in your bag changed. Check it and try again.";

export async function startCheckout(_: FormState, data: FormData): Promise<FormState> {
  if (!checkoutOpen()) return fail("Online checkout is not open yet.");
  const country = field(data, "country", 2);
  if (!isCountryCode(country)) return fail("Choose where we are shipping to.");
  const cart = await postedCart(data);
  if (!cart?.ready) return fail(CHANGED);

  let url: string;
  try {
    url = await createCheckoutUrl(cart, country);
  } catch (error) {
    console.error("[checkout] could not create a session:", error);
    return fail("We could not open checkout. Please try again in a moment.");
  }
  redirect(url);
}

/** `next dev` only. Stock is rechecked here, exactly as real checkout does. */
export async function placeTestOrder(_: FormState, data: FormData): Promise<FormState> {
  if (!testOrdersEnabled) return fail("Online checkout is not open yet.");
  const email = field(data, "email").toLowerCase();
  const name = field(data, "name");
  if (!/^\S+@\S+\.\S+$/.test(email) || !name) return fail("Enter a name and a valid email.");

  const cart = await postedCart(data);
  if (!cart?.ready) return fail(CHANGED);
  redirect(`/checkout/success?session_id=${await createTestOrder(cart, email, name)}`);
}
