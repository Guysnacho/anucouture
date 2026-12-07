import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { testOrdersEnabled } from "@/lib/checkout";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Your bag" };

export default function CartPage() {
  return (
    <PageShell title="Your bag">
      <CartView testOrders={testOrdersEnabled} />
    </PageShell>
  );
}
