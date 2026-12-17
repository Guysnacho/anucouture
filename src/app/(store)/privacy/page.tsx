import { Policy } from "@/components/policy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy",
  description:
    "What Anu Couture collects when you shop or write to us, why, and how to ask us to change or delete it.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <Policy
      title="Privacy"
      sections={[
        ["What we keep", "To fulfil an order we keep your name, email, phone number, shipping address and what you bought. If you ask for a return we also keep what you tell us in that request."],
        ["Why we keep it", "To deliver your order, handle returns and refunds, answer your questions, and keep the business records the law requires. We do not sell your information or use it for advertising."],
        ["Payment details", "Payments are handled by Stripe on its own pages. We never see or store your card number."],
        ["Your bag", "The contents of your bag are saved in your own browser."],
        ["Who sees it", "We share only what is needed with the providers that run the shop: Stripe for payments, Cloudflare for hosting, and USPS or DHL for delivery. They may process it in the United States and other countries."],
        ["How long", "We keep order records for as long as we need them for returns, accounting and tax, and then delete them."],
        ["Your choices", "You can ask to see, correct or delete your information by emailing us. We will reply within 30 days. We may need to keep some order records where the law requires it. You can also complain to the data protection authority where you live."],
      ]}
    />
  );
}
