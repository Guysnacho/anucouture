import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { Lookup } from "./lookup";

export const metadata: Metadata = { title: "Order status", robots: { index: false } };

export default function OrderStatusPage() {
  return (
    <PageShell title="Order status" intro="Enter your order number and the email you checked out with.">
      <Lookup />
    </PageShell>
  );
}
