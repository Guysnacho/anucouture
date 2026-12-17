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

## Setup (production)

Do these in order. Nothing changes for senders until the MX record in step 5.

1. **Database.** `yarn wrangler d1 migrations apply anucouture --remote`
2. **Domain.** In Resend, add and verify `anucouture.com` for sending (its SPF and DKIM records go in Cloudflare DNS).
3. **Keys.** Create a full-access API key, then set it on both Workers:
   ```bash
   yarn wrangler secret put RESEND_API_KEY
   yarn wrangler secret put RESEND_API_KEY -c workers/stripe-webhook/wrangler.jsonc --env=""
   ```
4. **Webhook.** Deploy the webhook Worker (`yarn wrangler deploy -c workers/stripe-webhook/wrangler.jsonc --env=""`). In Resend, add a webhook to `https://anucouture-stripe-webhook.guysnacho2.workers.dev/resend` with `email.received`, `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained`, `email.failed` and `email.suppressed`. Set its signing secret:
   ```bash
   yarn wrangler secret put RESEND_WEBHOOK_SECRET -c workers/stripe-webhook/wrangler.jsonc --env=""
   ```
5. **Receiving.** In Resend, turn on receiving for the domain and add the MX record it shows. Turn off Cloudflare Email Routing for the domain if it is on: only one service can hold the MX records.
6. **DMARC.** Add a TXT record `_dmarc` with `v=DMARC1; p=none; rua=mailto:dmarc@anucouture.com`.
7. **Test.** Email `hello@anucouture.com` from outside, reply from the inbox, and check the reply threads in your mail client.

## Previews

The preview database already has the tables, and previews use `anucouture-mail-preview`. Resend sends every event to every webhook on the account, so only add a preview webhook while testing, and remove it afterwards: otherwise real customer mail is copied into the preview.

## Not built yet

- Emailing customers when an order ships or a return request changes.
- Search.
