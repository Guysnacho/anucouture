# Anu Couture Storefront

A basic online storefront for the Anu Couture fashion line. Custom-built, with Stripe Checkout for payments and discounts, and an order database. Guest checkout at launch; customer accounts come later.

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

Not in scope for us: uptime monitoring, tax handling, and payments beyond Stripe Checkout.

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
10. Admin for products and inventory: add and edit products, upload photos to R2, set stock per size, hide or show items (M)
11. Return and refund request form, reviewed in admin (S)
12. Privacy, terms and returns policy pages. No card data stored. Keep only the customer data needed, with a way to request deletion. Have the wording reviewed (S)

## Email

Mail in and out, replies and DMARC reports live in `/admin/inbox`, through Resend, with D1 as the record. Setup and design: [docs/email.md](docs/email.md)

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
- **Admin protection is two layers.** Cloudflare Access covers `/admin/*` and `/api/admin/*`, and every admin page and Server Action also verifies the `Cf-Access-Jwt-Assertion` token (`requireAdmin()` in `src/lib/access.ts`).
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

Package manager is Yarn 4 with the `node-modules` linker (`.yarnrc.yml`). OpenNext and wrangler do not work reliably with Plug'n'Play.

```bash
yarn install
yarn setup                 # creates the .dev.vars files from the examples, migrates and seeds local D1
                           # then edit .dev.vars and workers/stripe-webhook/.dev.vars (Stripe TEST keys only)
yarn db:migrate:local      # apply migrations/ to the local D1 (state in .wrangler/state)
yarn db:seed:local         # placeholder products (seed/dev.sql)
yarn db:seed:images        # placeholder product photos into the LOCAL R2 bucket (included in setup and db:reset:local)
yarn dev                   # Next.js dev server; local D1/R2 bindings are available
yarn preview               # build with OpenNext and run in the real Workers runtime (workerd)
yarn webhook:dev           # webhook Worker on :8788, sharing the same local D1
yarn stripe:listen         # Stripe CLI forwards test events to the webhook Worker
yarn webhook:smoke         # self-contained webhook test: throwaway DB, mock Stripe API, signed events
yarn mail:smoke            # self-contained incoming-mail test: throwaway D1 and R2, mock Resend API
yarn cf-typegen            # regenerate binding types after editing a wrangler.jsonc
yarn db:reset:local        # wipe local state, re-migrate, re-seed
```

Notes:
- All scripts run the same on Windows, macOS and Linux. Anything that is not a plain command lives in `scripts/` as Node (`.mjs`) and uses `scripts/lib.mjs`, so there is no `rm`, `cp` or shell-specific syntax. `yarn db:reset:local` needs `yarn dev`, `yarn preview` and `yarn webhook:dev` stopped, since they keep the local database open.
- Launch catalog: three product types (bubas, bonnets, adires), priced in USD, none made to order. Prices are stored as integer minor units with a currency column.
- Cache Components is **off** in `next.config.ts`: OpenNext Cloudflare does not fully support it yet, and the homepage returned a 500 in the Workers runtime with it on.
- OpenNext warns it is not fully compatible with Windows. `yarn dev` is fine; if `yarn preview` or builds act up, use WSL.
- Both Workers' `wrangler.jsonc` use a placeholder `database_id`. Local development does not need the real one.

## Catalog and product pages

- `/` home, `/shop` (filters: `?category=` and `?size=`, plain links so they work without JavaScript), `/collections` and `/collections/[slug]`, `/products/[slug]`.
- Pages read D1 per request (`await connection()`), so they show current stock. Queries live in `src/lib/catalog.ts`.
- A size filter means "this size is in stock". A product is "sold out" when all its active variants have no stock; individual sold-out sizes are shown struck through.
- Product photos are plain `<img>` tags: the first photo loads eagerly, the rest are lazy. `PRODUCT_IMAGE_BASE_URL` is the public R2 domain in production and `/images` locally (`.dev.vars`), which `src/app/images/[...key]/route.ts` serves from the R2 binding.

## Bag, orders and returns

- The bag is kept in the browser. Prices and stock are always re-read from D1.
- **Checkout** is Stripe's hosted page (`src/lib/checkout.ts`). Without `STRIPE_SECRET_KEY` the bag shows "Checkout opens soon".
- **Shipping** is set in `src/lib/shipping.ts`, not in the Stripe dashboard: USPS to the US, DHL to Nigeria and the UK. The customer picks the country in the bag. **The prices are placeholders**, and are charged as written once a live key is set.
- In `yarn dev` only, the bag also offers **Place test order**, so tracking, returns and the admin can be tried end to end.
- `/order-status` and `/returns/request` need the order number and the email together.
- Policy pages: 14-day return window, customer pays return postage, dispatch in 3 to 5 business days, contact `hello@anucouture.com`. The wording has not had a legal review.

## Admin

`/admin`: overview, orders (pack, ship with tracking, deliver, cancel and restock), products (details, sizes and stock, photos, show or hide) and return requests. Photos are shrunk in the browser, then stored in R2 through the Worker, so no R2 keys are needed.

`yarn dev` opens it without signing in. Every other build returns 404 until Cloudflare Access is set up:

1. In Cloudflare Zero Trust, add a **self-hosted** Access application for the shop's hostname with path `admin`. Use path `admin`, not `admin/*`, so `/admin` itself is covered.
2. Add an Allow policy listing the admin email addresses, with one-time PIN as the login method.
3. Put the team domain (`<team>.cloudflareaccess.com`) in `CF_ACCESS_TEAM_DOMAIN` and the application's Audience tag in `CF_ACCESS_AUD` in `wrangler.jsonc`, then deploy. Neither value is a secret.

On the `workers.dev` address, the one-click Access toggle in the Worker settings protects the **whole** site, shop included. If Zero Trust will not let you scope an application to the `admin` path there, set it up once the custom domain is connected.

## Deploying (Cloudflare Workers Builds)

The Cloudflare dashboard builds and deploys the storefront Worker from this repo. There are no GitHub Actions workflows. Do not run another deploy system against the same Worker.

Build settings (Worker, Settings, Builds):
- Build command: `yarn typecheck && yarn check:deploy && yarn opennextjs-cloudflare build`
- Deploy command: `yarn opennextjs-cloudflare deploy`
- Production branch: `main`. The Worker name must match `name` in `wrangler.jsonc` (`anucouture`).
- `yarn check:deploy` fails the build while a placeholder D1 `database_id` or a `localhost` URL is still in the wrangler configs, so a broken config never reaches production.

Repo format: this repo uses the default SHA-1 Git object format. A SHA-256 repo cannot be cloned by GitHub Actions or Cloudflare builds. Do not create a SHA-256 repo or set `init.defaultObjectFormat`.

The webhook Worker deploys separately: `yarn wrangler deploy -c workers/stripe-webhook/wrangler.jsonc` (or give it its own Workers Builds project with root directory `workers/stripe-webhook`).

**Previews** have their own D1 database (`anucouture-preview`) and R2 bucket (`anucouture-products-preview`), set in the `previews` block of `wrangler.jsonc`.
- Non-production branch build: `yarn opennextjs-cloudflare build && npx wrangler preview --name test`
- Migrations: `yarn wrangler d1 migrations apply anucouture-preview --remote -c workers/stripe-webhook/wrangler.jsonc --env preview`
- Sandbox key: `yarn wrangler preview base-config secret put STRIPE_SECRET_KEY`
- Test webhook Worker: `yarn wrangler deploy -c workers/stripe-webhook/wrangler.jsonc --env preview`, then `secret put` `STRIPE_SECRET_KEY_TEST` and `STRIPE_WEBHOOK_SECRET_TEST` with the same `-c` and `--env`.

Migrations are applied by hand after review: `yarn wrangler d1 migrations apply anucouture --remote`.
Runtime secrets are set once with `yarn wrangler secret put <NAME>` (add `-c workers/stripe-webhook/wrangler.jsonc` for the webhook Worker). Never put them in the repo.

Generated type files (`cloudflare-env.d.ts`, `workers/stripe-webhook/worker-configuration.d.ts`) are committed so a clean checkout type-checks. Regenerate them with `yarn cf-typegen` after editing a `wrangler.jsonc`.

## Environment variables and secrets

To be filled in. Webhook Worker: `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` (live) and/or `STRIPE_SECRET_KEY_TEST` + `STRIPE_WEBHOOK_SECRET_TEST` (test mode). Set both pairs to accept test and live events on one endpoint: each event is verified against every configured secret, and orders record `livemode`. Storefront: `STRIPE_SECRET_KEY` (step 5), and the Cloudflare Access team domain and audience tag (plain vars, see Admin). Never commit secrets; use `wrangler secret` and `.dev.vars` (gitignored).

MO I YOOOO
## Brand photos

Originals live in `assets-src/` (gitignored, never served). `yarn photos` resizes them to WebP, strips EXIF
(including GPS) and writes `public/brand/founder/`. Add or swap a photo by editing the list in
`scripts/optimize-photos.mjs`. The About page copy is in `src/app/(store)/about/page.tsx`.
