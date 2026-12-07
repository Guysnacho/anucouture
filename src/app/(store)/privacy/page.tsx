import type { Metadata } from "next";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <Policy
      title="Privacy"
      sections={[
        ["What we keep", "To fulfil an order we keep your name, email, phone number if given, shipping address and what you bought. If you ask for a return we also keep what you tell us in that request."],
        ["Payment details", "Payments are handled by Stripe on its own pages. We never see or store your card number."],
        ["Your bag", "The contents of your bag are saved in your own browser."],
        ["Who sees it", "We share only what is needed to take payment and deliver your order, with providers such as our payment processor, hosting provider and shipping carriers. We do not sell your information."],
        ["Deleting your data", "You can ask us to delete your information. We may need to keep some order records where the law requires it."],
      ]}
    />
  );
}
