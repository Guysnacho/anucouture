import type { Metadata } from "next";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <Policy
      title="Terms"
      sections={[
        ["Orders", "An order is confirmed once payment succeeds. If we cannot fulfil it, for example because the last piece sold at the same moment, we will tell you and refund what you paid for it."],
        ["Prices", "Prices are shown in US dollars. Shipping is added at checkout."],
        ["Products", "Prints and hand-dyed fabrics vary from piece to piece, and colours can look different on different screens."],
        ["Shipping", "Delivery times are estimates. Customs duties or import taxes outside the United States are the buyer's responsibility."],
      ]}
    />
  );
}
