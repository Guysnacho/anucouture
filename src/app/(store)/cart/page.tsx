import type { Metadata } from "next";
import { connection } from "next/server";
import { PageShell } from "@/components/page-shell";
import { checkoutOpen, testOrdersEnabled } from "@/lib/checkout";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage() {
  await connection(); // the Stripe key is only readable per request
  return (
    <PageShell title="Your bag">
      <CartView checkout={checkoutOpen()} testOrders={testOrdersEnabled} />
    </PageShell>
  );
}
