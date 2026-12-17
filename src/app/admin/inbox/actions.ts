"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/access";
import { fail, field, ok, type FormState } from "@/lib/forms";
import { parseAddresses, replySubject } from "@/lib/mail/compose";
import { syncMissed } from "@/lib/mail/ingest";
import { MAILBOXES, SENDER_NAME } from "@/lib/mail/mailboxes";
import { MailError } from "@/lib/mail/resend";
import { adminResend, deleteThread, getEmail, mailEnv, sendEmail, type Email } from "@/lib/mail/store";

/* Every action starts with requireAdmin(), as in ../actions.ts. */

const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

const problem = (error: unknown) => {
  console.error("[mail]", error);
  return fail(error instanceof MailError ? error.message : "The email service had a problem. Try again.");
};

/** Sends a new email (replyId null) or a reply to one already stored. */
export async function send(replyId: string | null, _: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  let replyTo: Email | undefined;
  if (replyId) {
    replyTo = (await getEmail(replyId)) ?? undefined;
    if (!replyTo) return fail("That message no longer exists.");
  }
  const requestId = field(data, "requestId", 36);
  const mailbox = field(data, "from", 100);
  const fromName = field(data, "fromName", 100).replace(/["<>\\\r\n]/g, "") || SENDER_NAME;
  const to = parseAddresses(field(data, "to", 2000));
  const cc = parseAddresses(field(data, "cc", 2000));
  const subject = (field(data, "subject", 998) || (replyTo ? replySubject(replyTo.subject) : "")).replace(/[\r\n]+/g, " ");
  const message = field(data, "message", 50_000);
  const files = data.getAll("attachments").filter((f): f is File => f instanceof File && f.size > 0);

  if (!/^[0-9a-f-]{36}$/.test(requestId)) return fail("Reload the page and try again.");
  if (!MAILBOXES.includes(mailbox)) return fail("Choose an address to send from.");
  if (!to?.length || !cc) return fail("Check the email addresses.");
  if (!subject) return fail("Add a subject.");
  if (!message && !files.length) return fail("Write a message or attach a file.");
  if (files.length > 10 || files.reduce((sum, f) => sum + f.size, 0) > MAX_ATTACHMENT_BYTES) {
    return fail("Attachments are limited to 10 files and 4 MB in total.");
  }

  try {
    await sendEmail({ requestId, mailbox, fromName, to, cc, subject, message, files, replyTo });
  } catch (error) {
    return problem(error);
  }
  revalidatePath("/admin/inbox", "layout");
  if (!replyId) redirect("/admin/inbox?folder=sent");
  return ok("Sent.");
}

export async function checkForMissedMail(): Promise<FormState> {
  await requireAdmin();
  try {
    const { saved, more } = await syncMissed(mailEnv(), adminResend());
    revalidatePath("/admin/inbox", "layout");
    return ok(more ? `Recovered ${saved}. Run it again for the rest.` : saved ? `Recovered ${saved}.` : "Nothing was missing.");
  } catch (error) {
    return problem(error);
  }
}

export async function removeConversation(threadId: string): Promise<FormState> {
  await requireAdmin();
  await deleteThread(threadId);
  revalidatePath("/admin/inbox", "layout");
  redirect("/admin/inbox");
}
