/* The admin's side of the mail: reading, sending and deleting. */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "../db";
import { composeBody, type Quoted } from "./compose";
import type { DmarcReport } from "./dmarc/types";
import { messageIds, type MailEnv } from "./ingest";
import { bareAddress } from "./mailboxes";
import { call, MailError, resendClient } from "./resend";

export function mailEnv(): MailEnv {
  return getCloudflareContext().env as unknown as MailEnv;
}

export function adminResend() {
  const key = mailEnv().RESEND_API_KEY;
  if (!key) throw new MailError("Email is not configured: RESEND_API_KEY is not set.", 503);
  return resendClient(key);
}

export interface Email extends Quoted {
  id: string;
  direction: "in" | "out";
  mailbox: string;
  thread_id: string;
  message_id: string | null;
  refs: string | null;
  from_name: string;
  to_json: string;
  cc_json: string;
  reply_to_json: string;
  subject: string;
  truncated: number;
  suspicious: number;
  status: string | null;
  read_at: string | null;
}

export interface Attachment {
  id: string;
  email_id: string;
  filename: string;
  content_type: string;
  size: number;
  content_id: string | null;
  r2_key: string;
}

export const PAGE_SIZE = 50;

export async function listEmails(direction: "in" | "out", mailbox: string, page: number, exclude: string) {
  const { results } = await getDb()
    .prepare(
      `SELECT e.*, (SELECT COUNT(*) FROM email_attachments a WHERE a.email_id = e.id) AS files
       FROM emails e
       WHERE direction = ?1 AND (?2 = '' AND mailbox != ?3 OR mailbox = ?2)
       ORDER BY created_at DESC LIMIT ?4 OFFSET ?5`,
    )
    .bind(direction, mailbox, exclude, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE)
    .all<Email & { files: number }>();
  return results;
}

export async function getEmail(id: string): Promise<Email | null> {
  return getDb().prepare("SELECT * FROM emails WHERE id = ?1").bind(id).first<Email>();
}

export async function getThread(threadId: string) {
  const db = getDb();
  const [emails, files] = await db.batch([
    db.prepare("SELECT * FROM emails WHERE thread_id = ?1 ORDER BY created_at").bind(threadId),
    db.prepare("SELECT a.* FROM email_attachments a JOIN emails e ON e.id = a.email_id WHERE e.thread_id = ?1").bind(threadId),
  ]);
  return { emails: emails.results as unknown as Email[], files: files.results as unknown as Attachment[] };
}

export async function markRead(threadId: string): Promise<void> {
  await getDb()
    .prepare("UPDATE emails SET read_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE thread_id = ?1 AND read_at IS NULL")
    .bind(threadId)
    .run();
}

export async function getAttachment(id: string): Promise<Attachment | null> {
  return getDb().prepare("SELECT * FROM email_attachments WHERE id = ?1").bind(id).first<Attachment>();
}

/** The email's HTML with its inline images embedded, since the sandboxed frame cannot sign in to fetch them. */
export async function inlineImages(html: string, files: Attachment[]): Promise<string> {
  let out = html;
  let budget = 3 * 1024 * 1024;
  for (const file of files) {
    if (!file.content_id || !/^image\/(png|jpeg|gif|webp)$/.test(file.content_type)) continue;
    if (file.size > budget || !out.includes(`cid:${file.content_id}`)) continue;
    const object = await mailEnv().MAIL.get(file.r2_key);
    if (!object) continue;
    budget -= file.size;
    const data = Buffer.from(await object.arrayBuffer()).toString("base64");
    out = out.replaceAll(`cid:${file.content_id}`, `data:${file.content_type};base64,${data}`);
  }
  return out;
}

export interface Outgoing {
  requestId: string;
  mailbox: string;
  fromName: string;
  to: string[];
  cc: string[];
  subject: string;
  message: string;
  files: File[];
  replyTo?: Email;
}

/**
 * Sends and records one email. The row is written first under the draft's id, and
 * Resend gets the same id as its idempotency key, so a double click or a retry
 * sends once.
 */
export async function sendEmail(mail: Outgoing): Promise<void> {
  const resend = adminResend();
  const { DB, MAIL } = mailEnv();
  const id = mail.requestId;
  const existing = await DB.prepare("SELECT resend_id FROM emails WHERE id = ?1").bind(id).first<{ resend_id: string | null }>();
  if (existing?.resend_id) return;

  const files = await Promise.all(
    mail.files.map(async (file, i) => ({
      id: `${id}-${i}`,
      filename: file.name.replace(/[\u0000-\u001f\u007f/\\]+/g, "_").slice(-200) || "attachment",
      type: file.type || "application/octet-stream",
      bytes: Buffer.from(await file.arrayBuffer()),
      key: `out/${id}/${i}`,
    })),
  );
  for (const file of files) await MAIL.put(file.key, file.bytes);

  const parent = mail.replyTo;
  const references = parent ? [...new Set([...messageIds(parent.refs), ...messageIds(parent.message_id)])] : [];
  const body = composeBody(mail.message, mail.mailbox, mail.fromName, parent);

  await DB.batch([
    DB.prepare(
      `INSERT OR REPLACE INTO emails (id, direction, mailbox, thread_id, refs, from_address, from_name, to_json, cc_json,
         subject, text_body, html_body, status, read_at, created_at)
       VALUES (?1, 'out', ?2, ?3, ?4, ?2, ?5, ?6, ?7, ?8, ?9, ?10, 'sending', ?11, ?11)`,
    ).bind(id, mail.mailbox, parent?.thread_id ?? id, references.join(" ") || null, mail.fromName,
      JSON.stringify(mail.to), JSON.stringify(mail.cc), mail.subject, body.text, body.html, new Date().toISOString()),
    ...files.map((f) =>
      DB.prepare(
        "INSERT OR REPLACE INTO email_attachments (id, email_id, filename, content_type, size, r2_key) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
      ).bind(f.id, id, f.filename, f.type, f.bytes.byteLength, f.key),
    ),
  ]);

  let resendId: string;
  try {
    const sent = await call(() =>
      resend.emails.send(
        {
          from: `"${mail.fromName}" <${mail.mailbox}>`,
          to: mail.to,
          ...(mail.cc.length ? { cc: mail.cc } : {}),
          subject: mail.subject,
          text: body.text,
          html: body.html,
          ...(references.length
            ? { headers: { "In-Reply-To": references[references.length - 1], References: references.join(" ") } }
            : {}),
          ...(files.length
            ? { attachments: files.map((f) => ({ filename: f.filename, content: f.bytes, contentType: f.type })) }
            : {}),
        },
        { idempotencyKey: `admin/${id}` },
      ),
    );
    resendId = sent.id;
  } catch (error) {
    await DB.prepare("DELETE FROM emails WHERE id = ?1 AND resend_id IS NULL").bind(id).run();
    await Promise.all(files.map((f) => MAIL.delete(f.key)));
    throw error;
  }

  await DB.prepare("UPDATE emails SET resend_id = ?2, status = 'sent' WHERE id = ?1").bind(id, resendId).run();
  // Its Message-ID lets the answer to this email join the same conversation.
  try {
    const sent = await call(() => resend.emails.get(resendId));
    const messageId = messageIds(sent.message_id)[0] ?? (sent.message_id ? `<${bareAddress(sent.message_id)}>` : null);
    await DB.prepare("UPDATE emails SET message_id = ?2 WHERE id = ?1").bind(id, messageId).run();
  } catch (error) {
    console.warn("[mail] sent, but could not read its Message-ID:", error);
  }
}

/** Removes a whole conversation, including its files. */
export async function deleteThread(threadId: string): Promise<void> {
  const { DB, MAIL } = mailEnv();
  const { emails, files } = await getThread(threadId);
  const raw = await DB.prepare("SELECT raw_key, resend_id FROM emails WHERE thread_id = ?1")
    .bind(threadId)
    .all<{ raw_key: string | null; resend_id: string | null }>();
  if (!emails.length) return;
  await DB.batch([
    ...raw.results.flatMap((r) =>
      r.resend_id ? [DB.prepare("INSERT OR IGNORE INTO deleted_emails (resend_id) VALUES (?1)").bind(r.resend_id)] : [],
    ),
    DB.prepare("DELETE FROM emails WHERE thread_id = ?1").bind(threadId),
  ]);
  const keys = [...files.map((f) => f.r2_key), ...raw.results.flatMap((r) => (r.raw_key ? [r.raw_key] : []))];
  if (keys.length) await MAIL.delete(keys);
}

export async function dmarcReports(days: number): Promise<DmarcReport[]> {
  const { results } = await getDb()
    .prepare("SELECT report_json FROM dmarc_reports WHERE end_ms >= ?1 ORDER BY end_ms DESC LIMIT 500")
    .bind(Date.now() - days * 86_400_000)
    .all<{ report_json: string }>();
  return results.map((r) => JSON.parse(r.report_json) as DmarcReport);
}
