/*
 * The shop's addresses. Safe to import in the browser. Mail to any other address
 * on the domain is still kept, so nothing a customer sends is silently lost.
 */
export const MAIL_DOMAIN = "anucouture.com";
export const SENDER_NAME = "Anu Couture";
export const MAILBOXES = ["hello", "orders", "returns", "dmarc"].map((name) => `${name}@${MAIL_DOMAIN}`);
export const DEFAULT_MAILBOX = MAILBOXES[0];
export const DMARC_MAILBOX = `dmarc@${MAIL_DOMAIN}`;

/** `Name <a@b.com>` or `a@b.com` -> `a@b.com`, lower-cased. */
export const bareAddress = (value: string) => (value.match(/<([^<>]*)>\s*$/)?.[1] ?? value).trim().toLowerCase();
export const displayName = (value: string) => value.match(/^\s*"?(.*?)"?\s*<[^<>]*>\s*$/)?.[1]?.trim() ?? "";
