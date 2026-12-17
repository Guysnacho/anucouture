"use client";

import { useEffect, useRef, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Input, Select, Textarea } from "@/components/fields";
import type { FormState } from "@/lib/forms";
import { MAILBOXES, SENDER_NAME } from "@/lib/mail/mailboxes";

interface Props {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  from: string;
  to?: string;
  subject?: string;
  reply?: boolean;
}

export function MailComposer({ action, from, to = "", subject = "", reply = false }: Props) {
  return (
    <ActionForm action={action} submit={reply ? "Send reply" : "Send email"} className="space-y-4" resetOnSuccess>
      <DraftId />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="From" name="from" defaultValue={MAILBOXES.includes(from) ? from : MAILBOXES[0]}>
          {MAILBOXES.map((address) => (
            <option key={address} value={address}>{address}</option>
          ))}
        </Select>
        <Input label="Sender name" name="fromName" defaultValue={SENDER_NAME} maxLength={100} />
        <Input label="To" name="to" defaultValue={to} required />
        <Input label="Cc (optional)" name="cc" />
      </div>
      <Input label="Subject" name="subject" defaultValue={subject} required maxLength={998} />
      <Textarea label="Message" name="message" rows={8} />
      <Input label="Attachments (4 MB in total)" name="attachments" type="file" multiple />
    </ActionForm>
  );
}

/**
 * One id per draft, so a double click sends once. Any edit makes a new one,
 * otherwise Resend would refuse a corrected message as a reused key.
 */
function DraftId() {
  const input = useRef<HTMLInputElement>(null);
  const [first, setFirst] = useState("");
  useEffect(() => {
    const form = input.current?.form;
    const renew = () => {
      if (input.current) input.current.value = crypto.randomUUID();
    };
    const fresh = () => setFirst(crypto.randomUUID());
    fresh();
    const onReset = () => setTimeout(renew); // after a successful send clears the form
    form?.addEventListener("input", renew);
    form?.addEventListener("reset", onReset);
    return () => {
      form?.removeEventListener("input", renew);
      form?.removeEventListener("reset", onReset);
    };
  }, []);
  return <input ref={input} type="hidden" name="requestId" defaultValue={first} key={first} />;
}
