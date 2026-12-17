/* Turns what was typed into an email. The browser only ever supplies plain text. */
import { escapeHtml, htmlToText, textToHtml } from "./html";
import { MAIL_DOMAIN, SENDER_NAME } from "./mailboxes";

export interface Quoted {
  from_address: string;
  created_at: string;
  text_body: string | null;
  html_body: string | null;
}

export function composeBody(message: string, mailbox: string, fromName: string, original?: Quoted) {
  const signature = [fromName === SENDER_NAME ? "" : fromName, SENDER_NAME, MAIL_DOMAIN, mailbox].filter(Boolean);
  let quoteText = "";
  let quoteHtml = "";
  const quoted = original && (original.text_body?.trim() || htmlToText(original.html_body ?? ""));
  if (original && quoted) {
    const heading = `On ${new Date(original.created_at).toUTCString()}, ${original.from_address} wrote:`;
    quoteText = `${heading}\n${quoted.replace(/^/gm, "> ")}`;
    quoteHtml = `<p>${escapeHtml(heading)}</p><blockquote style="margin:0;padding-left:12px;border-left:2px solid #ccc;color:#666">${escapeHtml(quoted).replace(/\r?\n/g, "<br />")}</blockquote>`;
  }
  return {
    text: [message, `-- \n${signature.join("\n")}`, quoteText].filter(Boolean).join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">${textToHtml(message)}<p style="color:#666">${signature.map(escapeHtml).join("<br />")}</p>${quoteHtml}</div>`,
  };
}

export const replySubject = (subject: string) => (/^re:/i.test(subject) ? subject : `Re: ${subject || "(no subject)"}`);

/** A comma separated list of plain addresses, or null if any of it is not one. */
export function parseAddresses(value: string): string[] | null {
  const list = value.split(/[,;]/).map((v) => v.trim()).filter(Boolean);
  return list.length <= 20 && list.every((v) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(v)) ? list : null;
}
