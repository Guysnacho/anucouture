import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { ReturnFlow } from "./return-flow";

export const metadata: Metadata = { title: "Request a return", robots: { index: false } };

export default function ReturnRequestPage() {
  return (
    <PageShell title="Request a return" intro="Find your order, then tell us what is wrong.">
      <ReturnFlow />
    </PageShell>
  );
}
