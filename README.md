# Anu Couture Storefront

A basic online storefront for the Anu Couture fashion line. Custom-built, with Stripe Checkout for payments and discounts, and an order database. Guest checkout at launch; customer accounts come later.
![alt text](logo.jpg)
## Stack

| Concern | Choice |
|---|---|
| App | Next.js on Cloudflare Workers (OpenNext Cloudflare adapter) |
| Database | Cloudflare D1 (SQLite) |
| Product photos | Public Cloudflare R2 bucket on a custom subdomain |
| Payments and discounts | Stripe Checkout (hosted), Stripe promotion codes |
| Webhooks | Separate Cloudflare Worker, bound to the same D1 database |
| Admin login | Cloudflare Access (one-time PIN by email), plus JWT verification in the app |
| Customer login (later) | Better Auth with D1, email OTP or magic link, sending via an email provider such as Resend |
| Domain and DNS | Cloudflare |

Not in scope for us: uptime monitoring, tax handling, payments beyond Stripe Checkout, and email beyond what login codes need.

## Launch scope (must-have)

Effort: S is up to 2 days, M is 3 to 5 days, L is 1 to 2 weeks (one developer).

1. Catalog and collection pages, with simple size and category filters (S-M)
2. Product pages: multiple photos, size and colour variants, per-variant stock, size guide, sold-out state (M)
3. Cart, with stock rechecked before checkout. Kept in a cookie or local storage, no database (S)
4. Stripe Checkout: promo codes on, shipping address collected, redirect to hosted page (M)
5. Stripe webhook Worker: verify the signature, record the order, decrement stock. Idempotent on the Stripe event ID (M)
6. Guest checkout only; Stripe collects the email and sends the receipt (included in 4)
7. Shipping options: 2-3 flat rates and a list of shipped-to countries, configured in Stripe (S)
8. Order confirmation page and order status lookup by order number plus email. Statuses: paid, packed, shipped (with tracking link), delivered (S-M)
9. Admin for orders: list, mark packed or shipped, add tracking. Refunds issued in the Stripe dashboard (M)
10. Admin for products and inventory: add and edit products, upload photos to R2 through presigned URLs, set stock per size, hide or show items (M)
11. Return and refund request form, reviewed in admin (S)
12. Privacy, terms and returns policy pages. No card data stored. Keep only the customer data needed, with a way to request deletion. Have the wording reviewed (S)

## Later

- Customer accounts with order history and saved addresses (M)
- Site search, wishlist (S-M)
- Lookbook or editorial pages (S-M)
- Product reviews (M)
- Back-in-stock alerts (M)
- Self-serve returns with printable labels (L)
- Pre-orders or made-to-measure (M)
- Multiple currencies (M)
- Managing discounts from our own admin (S). At launch, use the Stripe dashboard.

## Key design notes

- **Stock decrement is atomic.** D1 has no long-running transactions, so use a single guarded statement such as `UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?`.
- **Webhooks are idempotent.** Store processed Stripe event IDs and skip repeats.
- **Stripe signature check** uses the Web Crypto approach that works on Workers.
- **Admin protection is two layers.** Cloudflare Access covers `/admin/*` and `/api/admin/*`, and the app also verifies the `Cf-Access-Jwt-Assertion` token in middleware.
- **Better Auth on Workers.** The D1 binding is only available per request, so build the auth object per request. Do not use the Better Auth hosted Infrastructure dashboard.
- **Public R2 bucket** is for product images only. Keep order-related files private.
- **Cost.** Plan on the $5/month Workers paid plan. D1 and R2 are cheap at this scale.

## Suggested build order

1. Project scaffold: Next.js with the OpenNext Cloudflare adapter, wrangler config, D1 and R2 bindings
2. D1 schema and migrations: products, variants, stock, orders, order items, processed events, return requests
3. Webhook Worker with signature check, order write and atomic stock decrement
4. Catalog and product pages
5. Cart and Stripe Checkout session creation
6. Order confirmation and status lookup
7. Admin behind Cloudflare Access: orders, then products and inventory with R2 uploads
8. Return request form, policy pages
9. Launch checks: Stripe live mode, domain, Access policy, test orders end to end

## Local development

To be filled in once the scaffold exists: install, `wrangler dev`, local D1 migrations, Stripe CLI webhook forwarding.

## Environment variables and secrets

To be filled in. Expected: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, R2 credentials for presigned uploads, and the Cloudflare Access team domain and audience tag. Never commit secrets; use `wrangler secret` and `.dev.vars` (gitignored).
