"use server";

import { field } from "@/lib/forms";
import { findOrder, type OrderWithItems } from "@/lib/orders";

export type LookupState = { order: OrderWithItems | null; email: string; message: string } | null;

/** Used by order status and the return form. One message for every miss, so nothing leaks. */
export async function lookupOrder(_: LookupState, data: FormData): Promise<LookupState> {
  const email = field(data, "email").toLowerCase();
  const order = await findOrder(field(data, "orderNumber", 40), email);
  return { order, email, message: order ? "" : "We could not find an order with that number and email." };
}
