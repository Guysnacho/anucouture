import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { OrderSummary } from "@/components/order-summary";
import { PageShell } from "@/components/page-shell";
import { getOrderBySession } from "@/lib/orders";
import { ClearBag } from "./clear-bag";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

export default async function SuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  await connection();
  const { session_id: sessionId } = await searchParams;
  const order = typeof sessionId === "string" ? await getOrderBySession(sessionId) : null;

  // The webhook writes the order, so it can arrive a moment after the customer does.
  if (!order) {
    return (
      <PageShell title="Confirming your order" intro="If you have just paid, your order can take a minute to appear. Refresh this page shortly.">
        <Link href="/order-status" className="text-sm text-gold underline underline-offset-4">
          Look up an order
        </Link>
      </PageShell>
    );
  }
  return (
    <PageShell title="Thank you" intro="Your order is in. Keep the order number below to check on it.">
      <ClearBag />
      <OrderSummary order={order} />
      <Link href="/order-status" className="mt-6 inline-block text-sm text-gold underline underline-offset-4">
        Check order status
      </Link>
    </PageShell>
  );
}
