import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Returns" };

export default function ReturnsPage() {
  return (
    <Policy
      title="Returns"
      sections={[
        ["Asking for a return", "Send a request with your order number and the email you used at checkout. We review every request and reply with next steps. Please wait for our reply before posting anything back."],
        ["Condition", "Items should be unworn, unwashed and as you received them. Some items, such as bonnets, may not be returnable for hygiene reasons unless faulty."],
        ["Refunds", "Approved refunds go back to the card or method you paid with."],
        ["Faulty or wrong items", "If something arrives damaged or is not what you ordered, tell us and we will put it right."],
      ]}
    >
      <ButtonLink href="/returns/request" className="mt-8">Request a return</ButtonLink>
    </Policy>
  );
}
