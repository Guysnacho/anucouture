/*
 * Saves mail from Resend into D1 and the private bucket. Used by the webhook
 * Worker as mail arrives, and by the admin's "check for missed mail" button, so
 * only relative imports here.
 */
import type { Resend } from "resend";
import { parseDmarcXml, unpackReport, MAX_REPORT_ATTACHMENT_BYTES } from "./dmarc/report";
import { bareAddress, displayName, DMARC_MAILBOX, MAIL_DOMAIN, MAILBOXES } from "./mailboxes";
import { call, resendClient } from "./resend";

export interface MailEnv {
  DB: D1Database;
  MAIL: R2Bucket;
  RESEND_API_KEY?: string;
  RESEND_WEBHOOK_SECRET?: string;
}

// A D1 row holds at most 2 MB. Anything longer is cut; the original .eml keeps it all.
const MAX_TEXT = 150_000;
const MAX_HTML = 300_000;

type Authentication = { authentication?: { dmarc?: string } | null };

async function download(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`download failed (${response.status})`);
  return response.arrayBuffer();
}

const header = (headers: Record<string, string> | null, name: string) =>
  Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === name)?.[1] ?? null;

export const messageIds = (value: string | null | undefined): string[] => value?.match(/<[^<>\s]+>/g) ?? [];

/** The conversation a message belongs to, found through the ids it replies to. */
async function findThread(db: D1Database, ids: string[]): Promise<string | null> {
  if (!ids.length) return null;
  const wanted = ids.slice(-20);
  const row = await db
    .prepare(`SELECT thread_id FROM emails WHERE message_id IN (${wanted.map((_, i) => `?${i + 1}`).join(",")}) LIMIT 1`)
    .bind(...wanted)
    .first<{ thread_id: string }>();
  return row?.thread_id ?? null;
}

export type IngestResult = "saved" | "known" | "not-ours";

export async function ingestReceived(env: MailEnv, resend: Resend, resendId: string): Promise<IngestResult> {
  const known = await env.DB.prepare(
    "SELECT 1 FROM emails WHERE resend_id = ?1 UNION SELECT 1 FROM deleted_emails WHERE resend_id = ?1",
  )
    .bind(resendId)
    .first();
  if (known) return "known";

  const email = await call(() => resend.emails.receiving.get(resendId, { html_format: "cid" }));
  // The Resend account may carry other domains: keep only mail for ours.
  const ours = [...email.received_for, ...email.to, ...(email.cc ?? []), ...(email.bcc ?? [])]
    .map(bareAddress)
    .filter((address) => address.endsWith(`@${MAIL_DOMAIN}`));
  const mailbox = ours.find((address) => MAILBOXES.includes(address)) ?? ours[0];
  if (!mailbox) return "not-ours";

  // Files first: the row is only written once everything it points at is stored.
  const prefix = `in/${resendId}`;
  const files: { id: string; filename: string; type: string; size: number; contentId: string | null; key: string; bytes: ArrayBuffer }[] = [];
  if (email.attachments.length) {
    const list = await call(() => resend.emails.receiving.attachments.list({ emailId: resendId, limit: 100 }));
    for (const a of list.data) {
      const bytes = await download(a.download_url);
      const key = `${prefix}/${a.id}`;
      await env.MAIL.put(key, bytes);
      files.push({
        id: crypto.randomUUID(),
        filename: a.filename || "attachment",
        type: a.content_type,
        size: bytes.byteLength,
        contentId: a.content_id?.replace(/^<|>$/g, "") || null,
        key,
        bytes,
      });
    }
  }
  let rawKey: string | null = null;
  if (email.raw?.download_url) {
    rawKey = `${prefix}/original.eml`;
    await env.MAIL.put(rawKey, await download(email.raw.download_url));
  }

  const id = crypto.randomUUID();
  const refs = messageIds(header(email.headers, "references"));
  const replyTo = messageIds(header(email.headers, "in-reply-to"));
  const threadId = (await findThread(env.DB, [...refs, ...replyTo])) ?? id;
  const suspicious = (email as Authentication).authentication?.dmarc === "fail";
  const fromHeader = header(email.headers, "from") ?? email.from;
  const truncated = (email.text?.length ?? 0) > MAX_TEXT || (email.html?.length ?? 0) > MAX_HTML;

  const statements = [
    env.DB.prepare(
      `INSERT INTO emails (id, resend_id, direction, mailbox, thread_id, message_id, refs, from_address, from_name,
         to_json, cc_json, reply_to_json, subject, text_body, html_body, truncated, suspicious, raw_key, created_at)
       VALUES (?1, ?2, 'in', ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)`,
    ).bind(
      id, resendId, mailbox, threadId, messageIds(email.message_id)[0] ?? email.message_id ?? null,
      refs.join(" ") || null, bareAddress(email.from), displayName(fromHeader),
      JSON.stringify(email.to), JSON.stringify(email.cc ?? []), JSON.stringify(email.reply_to ?? []),
      email.subject ?? "", email.text?.slice(0, MAX_TEXT) ?? null, email.html?.slice(0, MAX_HTML) ?? null,
      truncated ? 1 : 0, suspicious ? 1 : 0, rawKey, new Date(email.created_at).toISOString(),
    ),
    ...files.map((f) =>
      env.DB.prepare(
        `INSERT INTO email_attachments (id, email_id, filename, content_type, size, content_id, r2_key)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
      ).bind(f.id, id, f.filename, f.type, f.size, f.contentId, f.key),
    ),
  ];

  // DMARC reports are read once, here. Anyone can email that address, so bad files are only logged.
  if (mailbox === DMARC_MAILBOX && !suspicious) {
    for (const file of files) {
      if (file.size > MAX_REPORT_ATTACHMENT_BYTES) continue;
      try {
        for (const report of unpackReport(Buffer.from(file.bytes)).map(parseDmarcXml)) {
          statements.push(
            env.DB.prepare(
              "INSERT OR IGNORE INTO dmarc_reports (org, report_id, email_id, report_json, end_ms) VALUES (?1, ?2, ?3, ?4, ?5)",
            ).bind(report.org, report.reportId, id, JSON.stringify(report), report.end),
          );
        }
      } catch (error) {
        console.warn(`[mail] unreadable DMARC report ${file.filename}:`, error);
      }
    }
  }

  try {
    await env.DB.batch(statements);
  } catch (error) {
    // Another delivery of the same message got there first.
    if (error instanceof Error && error.message.includes("emails.resend_id")) return "known";
    throw error;
  }
  return "saved";
}

/** Imports anything Resend still holds that we do not, e.g. after a webhook outage. */
export async function syncMissed(env: MailEnv, resend: Resend, limit = 20): Promise<{ saved: number; more: boolean }> {
  let saved = 0;
  let after: string | undefined;
  for (let page = 0; page < 10; page++) {
    const list = await call(() => resend.emails.receiving.list({ limit: 100, ...(after ? { after } : {}) }));
    for (const item of list.data) {
      if ((await ingestReceived(env, resend, item.id)) === "saved" && ++saved >= limit) return { saved, more: true };
    }
    if (!list.has_more || !list.data.length) break;
    after = list.data[list.data.length - 1].id;
  }
  return { saved, more: false };
}

const STATUS_EVENTS = ["sent", "delivered", "delivery_delayed", "bounced", "complained", "failed", "suppressed"];

/** The one public mail endpoint: trusts nothing until the signature checks out. */
export async function handleResendWebhook(request: Request, env: MailEnv): Promise<Response> {
  const reply = (status: number, result: string) => Response.json({ result }, { status });
  if (!env.RESEND_API_KEY || !env.RESEND_WEBHOOK_SECRET) {
    console.error("[mail] RESEND_API_KEY or RESEND_WEBHOOK_SECRET is not set");
    return reply(503, "not configured");
  }
  if (Number(request.headers.get("content-length")) > 1024 * 1024) return reply(413, "too large");

  const resend = resendClient(env.RESEND_API_KEY);
  const payload = await request.text();
  let event;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: request.headers.get("svix-id") ?? "",
        timestamp: request.headers.get("svix-timestamp") ?? "",
        signature: request.headers.get("svix-signature") ?? "",
      },
      webhookSecret: env.RESEND_WEBHOOK_SECRET,
    });
  } catch {
    return reply(401, "invalid signature");
  }

  const emailId = (event.data as { email_id?: string }).email_id;
  if (!emailId) return reply(200, "ignored");
  try {
    if (event.type === "email.received") return reply(200, await ingestReceived(env, resend, emailId));

    const status = event.type.replace(/^email\./, "");
    if (STATUS_EVENTS.includes(status)) {
      // A bounce or complaint is final: a late "sent" or "delivered" must not hide it.
      await env.DB.prepare(
        "UPDATE emails SET status = ?2 WHERE resend_id = ?1 AND direction = 'out' AND COALESCE(status, '') NOT IN ('bounced', 'complained')",
      )
        .bind(emailId, status)
        .run();
    }
    return reply(200, "ok");
  } catch (error) {
    console.error(`[mail] ${event.type} ${emailId} failed:`, error);
    return reply(500, "retry"); // Resend delivers again; saving is idempotent
  }
}
