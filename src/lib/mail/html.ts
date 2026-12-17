/**
 * HTML helpers for the inbox.
 *
 * Two directions, two strategies:
 *  - Incoming mail is untrusted. It is shown in a sandboxed iframe (no
 *    scripts, no same-origin) under a Content-Security-Policy that blocks every
 *    request except inline styles and data: images (`buildFrameDocument`).
 *    `stripActiveContent` removes scripts, embeds and event handlers first as a
 *    second layer; the sandbox and policy are the security boundary, not the
 *    stripping.
 *  - Outgoing mail is never accepted as HTML. The composer sends plain text and
 *    `textToHtml` builds the markup from it, so nothing from the browser is
 *    ever interpolated into an email unescaped.
 */
export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code =
        entity[1].toLowerCase() === "x"
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/** Readable text from HTML, for quoting a reply when the original had no text part. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|head|title)[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)\s*>/gi, "\n")
      .replace(/<[^>]*>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const LINK_PATTERN = /https?:\/\/[^\s<>"']+/g;
const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;

const PARAGRAPH_STYLE = "margin:0 0 12px";

/**
 * Plain text to the simple HTML an email is made of: paragraphs on blank
 * lines, line breaks inside them, and web links made clickable. Everything is
 * escaped first, so the result can be trusted whatever was typed.
 */
export function textToHtml(text: string): string {
  const normalised = text.replace(/\r\n?/g, "\n").trim();
  if (!normalised) return "";
  return normalised
    .split(/\n{2,}/)
    .map((paragraph) => {
      const withLinks = escapeHtml(paragraph).replace(LINK_PATTERN, (raw) => {
        // The URL is already escaped; keep sentence punctuation outside the link
        const trailing = raw.match(TRAILING_PUNCTUATION)?.[0] ?? "";
        const url = trailing ? raw.slice(0, -trailing.length) : raw;
        return `<a href="${url}">${url}</a>${trailing}`;
      });
      return `<p style="${PARAGRAPH_STYLE}">${withLinks.replace(/\n/g, "<br />")}</p>`;
    })
    .join("");
}

// A start tag, aware of quoted values that contain ">"
const START_TAG = /<[a-z](?:"[^"]*"|'[^']*'|[^'">])*>/gi;
const EVENT_ATTRIBUTE = /(?<=[\s/"'])on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const SCRIPT_URL =
  /\b(href|src|action|formaction|xlink:href|background)\s*=\s*(["']?)\s*(?:javascript|vbscript|data:text\/html)[^"'>\s]*\2/gi;

/**
 * Removes elements and attributes that can run code or reach out from an
 * incoming message. Defence in depth: the iframe sandbox and CSP still apply.
 */
export function stripActiveContent(html: string): string {
  return (
    html
      // Elements removed together with their content
      .replace(
        /<(script|noscript|template|object|embed|applet|iframe|frame|frameset|form|textarea|select|option|dialog|title)\b[\s\S]*?<\/\1\s*>/gi,
        "",
      )
      // Elements that stand alone, or whose closing tag is missing
      .replace(
        /<\/?(script|noscript|template|object|embed|applet|iframe|frame|frameset|form|input|button|textarea|select|option|dialog|base|link|meta|title|param|source|track|portal)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi,
        "",
      )
      // Inside the tags that remain: event handlers and script-capable URLs
      .replace(START_TAG, (tag) =>
        tag.replace(EVENT_ATTRIBUTE, "").replace(SCRIPT_URL, '$1=""'),
      )
  );
}

/** Whether a message asks for anything from the network (images, backgrounds, fonts). */
export function hasRemoteContent(html: string): boolean {
  return /(?:src|background|poster)\s*=\s*["']?\s*(?:https?:)?\/\/|url\(\s*["']?\s*(?:https?:)?\/\/|@import/i.test(
    html,
  );
}

// Mail is written for a white page, so the frame keeps one.
const FRAME_STYLE = "html{background:#fff;color:#1a1a1a;color-scheme:light}body{font-family:system-ui,sans-serif;font-size:14px;margin:12px;overflow-wrap:anywhere}img{max-width:100%;height:auto}";

/**
 * The document shown in the sandboxed iframe. The policy comes first so it
 * applies to everything in the message; remote images stay blocked until the
 * reader asks (a loaded image tells the sender the message was opened).
 */
export function buildFrameDocument(
  html: string,
  { allowImages = false }: { allowImages?: boolean } = {},
): string {
  const images = allowImages ? "data: https:" : "data:";
  const policy = `default-src 'none'; style-src 'unsafe-inline'; img-src ${images}; font-src data:; form-action 'none'; base-uri 'none'`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><base target="_blank"><style>${FRAME_STYLE}</style></head><body>${stripActiveContent(html)}</body></html>`;
}
