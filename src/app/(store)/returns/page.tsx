import { ButtonLink } from "@/components/button-link";
import { Policy } from "@/components/policy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Returns and exchanges",
  description:
    "Anu Couture returns and exchanges: 14 days from delivery, how to send a piece back, and when you are refunded.",
  path: "/returns",
});

export default function ReturnsPage() {
  return (
    <Policy
      title="Returns"
      sections={[
        ["Return window", "You have 14 days from the day your order is delivered to ask for a return. Send the request with your order number and the email you used at checkout. We will reply with next steps, so please wait for our reply before posting anything. Once we approve it, send the item within 14 days."],
        ["Condition", "Items must be unworn, unwashed and as you received them. For hygiene reasons, bonnets that have been opened or tried on cannot be returned unless faulty."],
        ["Return postage", "You pay to send an item back, and we recommend a tracked service. Any customs charges on the parcel are not refunded by us."],
        ["Faulty or wrong items", "If something arrives damaged, faulty or different from what you ordered, tell us. We will cover the return postage and replace it or refund you."],
        ["Refunds", "We refund within 14 days of receiving the item back, to the card or method you paid with. The shipping you originally paid is refunded if the item was faulty or wrong, or where the law requires it, for example when a customer in the United Kingdom cancels a whole order."],
        ["Exchanges", "You can ask for an exchange instead. It depends on what is in stock."],
        ["Your legal rights", "Nothing here limits the rights you have under the consumer law where you live."],
      ]}
    >
      <ButtonLink href="/returns/request" className="mt-8">Request a return</ButtonLink>
    </Policy>
  );
}
