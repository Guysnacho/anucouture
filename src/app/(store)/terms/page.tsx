import { Policy } from "@/components/policy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms",
  description:
    "The terms for ordering from Anu Couture: prices, payment, dispatch, shipping and returns.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <Policy
      title="Terms"
      sections={[
        ["Orders", "An order is confirmed once payment succeeds. If we cannot fulfil it, for example because the last piece sold at the same moment, we will tell you and refund what you paid for it."],
        ["Changing or cancelling", "To change or cancel an order, email us as soon as you can. Once it has been dispatched, our returns policy applies."],
        ["Prices and payment", "Prices are in US dollars. Shipping is added at checkout. Payment is taken by Stripe, and your bank may charge a fee for paying in another currency."],
        ["Shipping", "We ship to the United States by USPS, and to Nigeria and the United Kingdom by DHL. Orders are dispatched within 3 to 5 business days. Delivery times after that are estimates."],
        ["Customs and import taxes", "For deliveries outside the United States, any customs duties or import taxes are the buyer's responsibility."],
        ["Products", "Prints and hand-dyed fabrics vary from piece to piece, and colours can look different on different screens."],
      ]}
    />
  );
}
