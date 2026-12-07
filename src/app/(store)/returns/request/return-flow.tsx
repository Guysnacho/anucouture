"use client";

import { startTransition, useActionState } from "react";
import { ActionForm } from "@/components/action-form";
import { Input, Select, Textarea } from "@/components/fields";
import { lookupOrder } from "../../order-status/actions";
import { LookupForm } from "../../order-status/lookup";
import { submitReturn } from "./actions";

/** Step 1 finds the order, step 2 describes the problem. */
export function ReturnFlow() {
  const [state, run, pending] = useActionState(lookupOrder, null);
  const order = state?.order;

  if (!order) {
    return <LookupForm pending={pending} message={state?.message} onSubmit={(data) => startTransition(() => run(data))} />;
  }
  return (
    <ActionForm action={submitReturn} submit="Send request" className="space-y-4">
      <p className="font-serif text-2xl text-gold-soft">{order.order_number}</p>
      <input type="hidden" name="orderNumber" value={order.order_number} />
      <input type="hidden" name="email" value={state.email} />
      <Select label="Which item?" name="itemId">
        <option value="">The whole order</option>
        {order.items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.product_name} {i.size} × {i.quantity}
          </option>
        ))}
      </Select>
      <Select label="What would you like?" name="kind">
        <option value="return">Return</option>
        <option value="exchange">Exchange</option>
        <option value="refund">Refund</option>
      </Select>
      <Input label="Reason" name="reason" required maxLength={200} />
      <Textarea label="Anything else? (optional)" name="details" maxLength={2000} />
    </ActionForm>
  );
}
