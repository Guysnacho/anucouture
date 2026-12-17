# Shop email

`/admin/inbox` reads and sends mail for `anucouture.com` through [Resend](https://resend.com). Mailboxes are `hello@`, `orders@`, `returns@` and `dmarc@` (`src/lib/mail/mailboxes.ts`). Mail to any other address on the domain is kept too.

## How it works

```
sender -> MX (Resend) -> webhook -> webhook Worker /resend -> D1 + private R2 bucket
admin  -> Resend -> recipient, recorded in D1 as it is sent
```

- **D1 is the record.** Resend keeps mail for 30 days; this keeps it until you delete it.
- **Attachments and the original `.eml`** are in the private `anucouture-mail` bucket, because a D1 row holds at most 2 MB. Very long message bodies are cut in D1 and complete in the `.eml`. Never give this bucket a public domain.
- **Missed mail:** if the webhook was down, "Check for missed mail" in the inbox imports what Resend still holds.
- **Deleting** a conversation removes it from D1 and R2. Resend's own copy expires by itself and is not imported again.
- **DMARC reports** are read as they arrive and totalled under Inbox, DMARC reports.

Resend Inboxes (their hosted mailboxes) is not used: its storage and threading would duplicate D1, and replies made in Resend's dashboard would be missing from our record.

## Configuration

Production is set up: the domain is verified in Resend with receiving on, DNS has MX, SPF, DKIM and DMARC records, and both Workers have `RESEND_API_KEY`.

- The webhook is `https://anucouture-stripe-webhook.guysnacho2.workers.dev/resend`, subscribed to `email.received`, `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained`, `email.failed` and `email.suppressed`. Its signing secret is `RESEND_WEBHOOK_SECRET` on the webhook Worker.
- Workers Builds does not deploy the webhook Worker. After changing it or `src/lib/mail/ingest.ts`, run `yarn wrangler deploy -c workers/stripe-webhook/wrangler.jsonc --env=""`.
- Only one service can hold the domain's MX records, so leave Cloudflare Email Routing off.

## Previews

The preview database already has the tables, and previews use `anucouture-mail-preview`. Resend sends every event to every webhook on the account, so only add a preview webhook while testing, and remove it afterwards: otherwise real customer mail is copied into the preview.

## Not built yet

- Emailing customers when an order ships or a return request changes.
- Search.
