"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { Input } from "@/components/fields";
import { OrderSummary } from "@/components/order-summary";
import { lookupOrder } from "./actions";

export function LookupForm({ pending, onSubmit, message }: { pending: boolean; onSubmit: (data: FormData) => void; message?: string }) {
  return (
    <form
      method="post"
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
    >
      <Input label="Order number" name="orderNumber" placeholder="AC-XXXXXX" autoComplete="off" required />
      <Input label="Email used at checkout" name="email" type="email" autoComplete="email" required />
      <button type="submit" disabled={pending} className="bg-gold px-6 py-3 text-xs tracking-widest text-background uppercase hover:bg-gold-soft disabled:opacity-50">
        {pending ? "Looking…" : "Find my order"}
      </button>
      <p role="status" className="text-sm text-red-300">{message}</p>
    </form>
  );
}

export function Lookup() {
  const [state, run, pending] = useActionState(lookupOrder, null);
  return (
    <div className="space-y-8">
      <LookupForm pending={pending} message={state?.message} onSubmit={(data) => startTransition(() => run(data))} />
      {state?.order && (
        <div>
          <OrderSummary order={state.order} />
          <Link href="/returns/request" className="mt-4 inline-block text-sm text-gold underline underline-offset-4">
            Request a return or exchange
          </Link>
        </div>
      )}
    </div>
  );
}
