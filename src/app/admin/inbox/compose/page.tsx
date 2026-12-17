import type { Metadata } from "next";
import Link from "next/link";
import { MailComposer } from "@/components/admin/mail-composer";
import { requireAdmin } from "@/lib/access";
import { DEFAULT_MAILBOX } from "@/lib/mail/mailboxes";
import { send } from "../actions";

export const metadata: Metadata = { title: "New email" };

export default async function ComposePage() {
  await requireAdmin();
  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/inbox" className="text-sm text-gold underline underline-offset-4">Back to inbox</Link>
      <h1 className="font-serif text-4xl text-gold-soft">New email</h1>
      <MailComposer action={send.bind(null, null)} from={DEFAULT_MAILBOX} />
    </div>
  );
}
