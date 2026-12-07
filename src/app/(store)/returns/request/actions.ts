"use server";

import { fail, field, ok, type FormState } from "@/lib/forms";
import { findOrder } from "@/lib/orders";
import { createReturnRequest, RETURN_KINDS } from "@/lib/returns";

export async function submitReturn(_: FormState, data: FormData): Promise<FormState> {
  const email = field(data, "email").toLowerCase();
  // Checked again here: hidden fields can be edited.
  const order = await findOrder(field(data, "orderNumber", 40), email);
  if (!order) return fail("We could not match that order.");
  if (order.status === "cancelled" || order.status === "refunded") return fail(`This order is already ${order.status}.`);

  const itemId = field(data, "itemId", 60) || null;
  const kind = field(data, "kind", 20);
  const reason = field(data, "reason", 200);
  if (itemId && !order.items.some((i) => i.id === itemId)) return fail("That item is not on this order.");
  if (!(RETURN_KINDS as readonly string[]).includes(kind) || !reason) return fail("Choose a type and give a reason.");

  const created = await createReturnRequest({
    orderId: order.id, itemId, email, kind, reason, details: field(data, "details", 2000),
  });
  return created
    ? ok("Request received. We will be in touch by email.")
    : fail("There is already an open request for this. We will be in touch.");
}
