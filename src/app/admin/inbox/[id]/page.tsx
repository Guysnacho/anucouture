import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { EmailFrame } from "@/components/admin/email-frame";
import { MailComposer } from "@/components/admin/mail-composer";
import { requireAdmin } from "@/lib/access";
import { replySubject } from "@/lib/mail/compose";
import { getEmail, getThread, inlineImages, markRead } from "@/lib/mail/store";
import { removeConversation, send } from "../actions";

export const metadata: Metadata = { title: "Message" };

const list = (json: string) => (JSON.parse(json) as string[]).join(", ");

export default async function MessagePage({ params }: PageProps<"/admin/inbox/[id]">) {
  await requireAdmin();
  const opened = await getEmail((await params).id);
  if (!opened) notFound();
  const { emails, files } = await getThread(opened.thread_id);
  await markRead(opened.thread_id);
  const messages = await Promise.all(
    emails.map(async (e) => ({
      ...e,
      files: files.filter((f) => f.email_id === e.id),
      html: e.direction === "in" && e.html_body ? await inlineImages(e.html_body, files.filter((f) => f.email_id === e.id)) : null,
    })),
  );
  // Answer the latest message from them; failing that, follow up on our own.
  const last = messages.findLast((m) => m.direction === "in") ?? messages[messages.length - 1];
  const answerTo = last.direction === "in" ? list(last.reply_to_json) || last.from_address : list(last.to_json);

  return (
    <div className="max-w-3xl space-y-8">
      <Link href="/admin/inbox" className="text-sm text-gold underline underline-offset-4">Back to inbox</Link>
      <h1 className="font-serif text-3xl break-words text-gold-soft">{opened.subject || "(no subject)"}</h1>

      {messages.map((m) => (
        <article key={m.id} className="space-y-3 border border-white/10 p-5">
          <div className="text-sm break-words">
            <p>{m.from_name ? `${m.from_name} <${m.from_address}>` : m.from_address}</p>
            <p className="text-muted">To {list(m.to_json)}{list(m.cc_json) && ` · Cc ${list(m.cc_json)}`}</p>
            <p className="text-muted">{m.created_at.slice(0, 16).replace("T", " ")} UTC{m.status && ` · ${m.status.replace(/_/g, " ")}`}</p>
          </div>
          {m.suspicious === 1 && (
            <p role="alert" className="border border-red-400/40 px-3 py-2 text-sm text-red-300">
              This sender failed verification (DMARC), so the From address may be forged. Be careful with links and files.
            </p>
          )}
          {m.files.length > 0 && (
            <ul className="flex flex-wrap gap-3 text-sm">
              {m.files.map((f) => (
                <li key={f.id}>
                  <a href={`/admin/inbox/attachments/${f.id}`} className="text-gold underline underline-offset-4">
                    {f.filename} ({Math.ceil(f.size / 1024)} KB)
                  </a>
                </li>
              ))}
            </ul>
          )}
          {m.html ? <EmailFrame html={m.html} /> : <p className="text-sm break-words whitespace-pre-wrap">{m.text_body || "(no content)"}</p>}
          {m.truncated === 1 && <p className="text-xs text-muted">This message was too long to show in full. The original is stored in the mail bucket.</p>}
        </article>
      ))}

      <section>
        <h2 className="mb-4 font-serif text-2xl text-gold-soft">Reply</h2>
        <MailComposer key={last.id} action={send.bind(null, last.id)} from={last.mailbox} to={answerTo} subject={replySubject(last.subject)} reply />
        <p className="mt-2 text-xs text-muted">The message you are answering is quoted beneath your reply.</p>
      </section>

      <section className="border-t border-white/10 pt-6">
        <ActionForm
          action={removeConversation.bind(null, opened.thread_id)}
          submit="Delete conversation"
          variant="danger"
          confirm="Delete this conversation and its attachments permanently?"
        />
      </section>
    </div>
  );
}
