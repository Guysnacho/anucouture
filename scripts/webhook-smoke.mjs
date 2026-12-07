// End-to-end smoke test for the Stripe webhook Worker, fully local:
//  - a throwaway local D1 in .wrangler/smoke (your dev database is not touched)
//  - a tiny mock of the Stripe API the Worker calls (session, line items, promo code)
//  - correctly signed test-mode events sent to the real Worker running in workerd
// Never contacts Stripe or Cloudflare. Run: yarn webhook:smoke
import { createHmac } from "node:crypto";
import { rmSync } from "node:fs";
import { createServer } from "node:http";
import { pathInRoot, startWrangler, stopTree, wranglerCapture } from "./lib.mjs";

const SECRET = "whsec_smoke_test";
const WORKER = "http://localhost:8790";
const MOCK_PORT = 12111;
const STATE = ".wrangler/smoke";
const DB = ["d1", "execute", "anucouture", "--local", "--persist-to", STATE];

// ── mock Stripe ─────────────────────────────────────────────────────────────
const NOW = Math.floor(Date.now() / 1000);
const line = (id, description, quantity, unit, variant) => ({
  id, object: "item", description, quantity,
  amount_subtotal: quantity * unit, amount_total: quantity * unit,
  price: { id: `price_${id}`, object: "price", unit_amount: unit,
    product: { id: `prod_${id}`, object: "product", metadata: variant ? { variant_id: variant } : {} } },
});
const session = (id, extra = {}) => ({
  id, object: "checkout.session", mode: "payment", payment_status: "paid", status: "complete",
  currency: "usd", livemode: false, created: NOW,
  amount_subtotal: 28300, amount_total: 29300,
  total_details: { amount_discount: 500, amount_shipping: 1500, amount_tax: 0 },
  shipping_cost: { amount_total: 1500, amount_subtotal: 1500, shipping_rate: { id: "shr_1", object: "shipping_rate", display_name: "US Standard" } },
  customer_details: { email: "Ada@Example.com", name: "Ada Obi", phone: null },
  collected_information: { shipping_details: { name: "Ada Obi", address: { line1: "1 Test St", line2: null, city: "Austin", state: "TX", postal_code: "73301", country: "US" } } },
  payment_intent: `pi_${id}`, discounts: [{ promotion_code: "promo_1" }],
  ...extra,
});
const sessions = {
  cs_main: { session: session("cs_main"), items: [
    line("a", "Demo Buba", 2, 8500, "v_buba_m"),      // stock 3 -> 1
    line("b", "Demo Bonnet", 1, 2800, "v_bonnet"),    // stock 10 -> 9
    line("c", "Demo Buba", 1, 8500, "v_buba_l"),      // stock 0 -> cannot be covered, flagged
  ] },
  cs_unpaid: { session: session("cs_unpaid", { payment_status: "unpaid" }), items: [] },
  cs_noemail: { session: session("cs_noemail", { customer_details: null }), items: [line("d", "Demo Bonnet", 1, 2800, "v_bonnet")] },
  cs_race: { session: session("cs_race", { amount_subtotal: 8500, amount_total: 8500, total_details: { amount_discount: 0, amount_shipping: 0 }, shipping_cost: null, discounts: [] }),
    items: [line("e", "Demo Buba", 1, 8500, "v_buba_s")] },   // stock 5 -> 4, exactly once
};
const mock = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  const send = (body, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
  let m;
  if ((m = path.match(/^\/v1\/checkout\/sessions\/([^/]+)\/line_items$/))) {
    const s = sessions[m[1]]; return s ? send({ object: "list", data: s.items, has_more: false, url: path }) : send({ error: { message: "no such session" } }, 404);
  }
  if ((m = path.match(/^\/v1\/checkout\/sessions\/([^/]+)$/))) {
    const s = sessions[m[1]]; return s ? send(s.session) : send({ error: { message: "no such session" } }, 404);
  }
  if (path === "/v1/promotion_codes/promo_1") return send({ id: "promo_1", object: "promotion_code", code: "WELCOME10" });
  send({ error: { message: `mock has no ${path}` } }, 404);
});

// ── helpers ─────────────────────────────────────────────────────────────────
const sign = (body, secret = SECRET) => {
  const t = Math.floor(Date.now() / 1000);
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;
};
const event = (id, type, object) => JSON.stringify({ id, object: "event", api_version: "2026-11-18.endive", created: NOW, livemode: false, type, data: { object } });
async function send(body, signature = sign(body)) {
  const res = await fetch(`${WORKER}/stripe`, { method: "POST", body, headers: signature ? { "Stripe-Signature": signature } : {} });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}
async function sql(command) {
  const { code, stdout, stderr } = await wranglerCapture([...DB, "--json", "--command", command]);
  if (code !== 0) throw new Error(`D1 query failed: ${stderr || stdout}`);
  return JSON.parse(stdout.slice(stdout.indexOf("[")))[0].results;
}
let failures = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "  ok  " : " FAIL "} ${name}${ok ? "" : `  ${detail}`}`); if (!ok) failures++; };
const stockOf = async () => Object.fromEntries((await sql("SELECT id, stock FROM variants")).map((r) => [r.id, r.stock]));

// ── run ─────────────────────────────────────────────────────────────────────
rmSync(pathInRoot(STATE), { recursive: true, force: true });
for (const args of [["d1", "migrations", "apply", "anucouture", "--local", "--persist-to", STATE], [...DB, "--file", "seed/dev.sql"]]) {
  const r = await wranglerCapture(args);
  if (r.code !== 0) { console.error(r.stderr || r.stdout); process.exit(1); }
}
await new Promise((r) => mock.listen(MOCK_PORT, r));
const worker = startWrangler([
  "dev", "-c", "workers/stripe-webhook/wrangler.jsonc", "--port", "8790", "--persist-to", STATE,
  "--var", `STRIPE_SECRET_KEY_TEST:sk_test_smoke`, "--var", `STRIPE_WEBHOOK_SECRET_TEST:${SECRET}`,
  "--var", "STRIPE_API_HOST:localhost", "--var", `STRIPE_API_PORT:${MOCK_PORT}`,
]);
let log = "";
worker.stdout.on("data", (d) => (log += d));
worker.stderr.on("data", (d) => (log += d));

try {
  for (let i = 0; ; i++) {
    if (await fetch(`${WORKER}/health`).then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error(`Worker did not start:\n${log}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log("Worker is up. Running scenarios:\n");

  let r = await send(event("evt_x", "checkout.session.completed", sessions.cs_main.session), "");
  check("missing signature -> 400", r.status === 400, JSON.stringify(r));
  const forged = event("evt_x", "checkout.session.completed", sessions.cs_main.session);
  r = await send(forged, sign(forged, "whsec_wrong"));
  check("wrong secret -> 400", r.status === 400, JSON.stringify(r));
  check("rejected events wrote nothing", (await sql("SELECT COUNT(*) n FROM orders"))[0].n === 0);

  const paid = event("evt_1", "checkout.session.completed", sessions.cs_main.session);
  r = await send(paid);
  check("paid session -> 200", r.status === 200, JSON.stringify(r));
  const [o] = await sql("SELECT * FROM orders");
  check("one order recorded", !!o);
  check("order number format", /^AC-[A-Z2-9]{6}$/.test(o?.order_number ?? ""), o?.order_number);
  check("email lower-cased, test mode flagged", o?.email === "ada@example.com" && o?.livemode === 0, `${o?.email} ${o?.livemode}`);
  check("amounts and shipping method", o?.subtotal_minor === 28300 && o?.shipping_minor === 1500 && o?.discount_minor === 500 && o?.total_minor === 29300 && o?.shipping_method === "US Standard", JSON.stringify(o));
  check("address and promo code", o?.shipping_country === "US" && o?.shipping_postal_code === "73301" && o?.promo_code === "WELCOME10");
  check("paid_at comes from the session", o?.paid_at === new Date(NOW * 1000).toISOString(), o?.paid_at);
  let stock = await stockOf();
  check("stock taken where covered, never negative", stock.v_buba_m === 1 && stock.v_bonnet === 9 && stock.v_buba_l === 0, JSON.stringify(stock));
  const items = await sql("SELECT sku, stock_decremented d FROM order_items ORDER BY sku");
  check("3 items; the uncovered one is flagged", items.length === 3 && items.filter((i) => i.d === 1).length === 2 && items.find((i) => i.sku === "DEMO-BUBA-L")?.d === 0, JSON.stringify(items));
  check("order flagged for attention", /DEMO-BUBA-L/.test(o?.attention_note ?? ""), o?.attention_note);

  r = await send(paid);
  check("same event again -> 200 duplicate", r.status === 200 && r.json.duplicate === true, JSON.stringify(r));
  stock = await stockOf();
  check("replay changed nothing", (await sql("SELECT COUNT(*) n FROM orders"))[0].n === 1 && stock.v_buba_m === 1 && stock.v_bonnet === 9);

  r = await send(event("evt_2", "checkout.session.async_payment_succeeded", sessions.cs_main.session));
  stock = await stockOf();
  check("second event for the same session -> still one order, stock untouched", r.status === 200 && (await sql("SELECT COUNT(*) n FROM orders"))[0].n === 1 && stock.v_buba_m === 1, JSON.stringify(r));

  r = await send(event("evt_3", "checkout.session.completed", sessions.cs_unpaid.session));
  check("unpaid (delayed) session -> 200, no order yet", r.status === 200 && (await sql("SELECT COUNT(*) n FROM orders"))[0].n === 1, JSON.stringify(r));

  r = await send(event("evt_4", "checkout.session.completed", sessions.cs_noemail.session));
  check("bad data is permanent: 200, no order, not marked handled", r.status === 200 && (await sql("SELECT COUNT(*) n FROM orders"))[0].n === 1 && (await sql("SELECT COUNT(*) n FROM processed_webhook_events WHERE event_id = 'evt_4'"))[0].n === 0, JSON.stringify(r));

  const raceBody = event("evt_5", "checkout.session.completed", sessions.cs_race.session);
  const both = await Promise.all([send(raceBody), send(raceBody)]);
  stock = await stockOf();
  check("two simultaneous deliveries -> both 200", both.every((x) => x.status === 200), JSON.stringify(both));
  check("...one order, stock taken once", (await sql("SELECT COUNT(*) n FROM orders WHERE stripe_checkout_session_id = 'cs_race'"))[0].n === 1 && stock.v_buba_s === 4, JSON.stringify(stock));

  const charge = (amount, full) => ({ id: "ch_1", object: "charge", payment_intent: "pi_cs_main", amount_refunded: amount, refunded: full });
  r = await send(event("evt_6", "charge.refunded", charge(1000, false)));
  let [ref] = await sql("SELECT status, refunded_minor FROM orders WHERE stripe_checkout_session_id = 'cs_main'");
  check("partial refund recorded, status unchanged", r.status === 200 && ref.refunded_minor === 1000 && ref.status === "paid", JSON.stringify(ref));
  r = await send(event("evt_7", "charge.refunded", charge(29300, true)));
  [ref] = await sql("SELECT status, refunded_minor FROM orders WHERE stripe_checkout_session_id = 'cs_main'");
  check("full refund sets status refunded", r.status === 200 && ref.refunded_minor === 29300 && ref.status === "refunded", JSON.stringify(ref));

  r = await send(event("evt_8", "customer.created", { id: "cus_1" }));
  check("unrelated event -> 200", r.status === 200, JSON.stringify(r));
} catch (error) {
  failures++;
  console.error(error);
  console.error("\nWorker log:\n" + log.slice(-3000));
} finally {
  stopTree(worker);
  mock.close();
}
console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
