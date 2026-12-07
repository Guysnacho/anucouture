# Fast follow: in-house email in the admin

**Goal:** the shop's mail is read, sent and answered from `/admin/inbox`, with DMARC reports readable there too.

**Reference:** the inbox in the `tunjiprod` repo (Nuxt on Netlify, Resend). Port the behaviour, not the framework.

## Scope

| Piece | What it does | Reference in `tunjiprod` |
| --- | --- | --- |
| Mail out | Compose from a shop mailbox with a chosen sender name, subject and attachments. Idempotency key per send. | `server/api/inbox/send.post.ts`, `server/utils/outgoing.ts`, `components/inbox/Composer.vue` |
| Mail in | `email.received` webhook, signature checked on the raw body; forward a copy to an outside address | `server/api/webhooks/resend.post.ts` |
| Read | Inbox and sent lists, message view in a sandboxed frame, attachments, warning when DMARC failed | `server/api/inbox/messages/`, `server/api/inbox/sent/`, `components/inbox/` |
| Replies | Reply with `In-Reply-To` and `References` so mail clients thread it | `server/api/inbox/reply.post.ts` |
| DMARC | Unpack gzip/zip/XML aggregate reports and total results by sending server | `server/utils/dmarc.ts`, `shared/utils/dmarcSummary.ts`, `pages/inbox/dmarc.vue` |

## What changes here

- **Sign-in:** drop the password and session code. `/admin` is already behind Cloudflare Access; every page and action calls `requireAdmin()` (`src/lib/access.ts`).
- **Webhook:** it must be reachable without Access, so it cannot live under `/admin`. Add it to the webhook Worker (`workers/stripe-webhook`) or a public route such as `/api/webhooks/resend`.
- **History:** Resend keeps mail for 30 days. Decide whether forwarded copies are enough as an archive, or store messages in D1 with attachments in a **private** R2 bucket (never `anucouture-products`, which is public).
- **Runtime:** the DMARC reader uses `node:zlib` and `node:dns`. Check both under `nodejs_compat` first.
- **Account:** Resend lists mail for the whole account. Keep the reference's mailbox filtering, or use a separate account or key for the shop.

## Once the inbox works

- Email customers when an order ships and when a return request changes status.
- Add a contact address to the policy pages, which currently point to Instagram.

## Needed from the owner

- The shop's domain, on Cloudflare DNS.
- Mailbox names (for example `orders`, `hello`, `returns`, `dmarc`) and the forwarding address.
- A Resend API key and webhook secret, stored with `wrangler secret put`.
- MX, SPF, DKIM and DMARC records. Moving MX moves all incoming mail for the domain, so test with a `.resend.app` address first.
