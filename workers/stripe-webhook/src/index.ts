import type Stripe from "stripe";
import { handleResendWebhook, type MailEnv } from "../../../src/lib/mail/ingest";
import type { WebhookEnv } from "./env";
import { alreadyProcessed, recordPaidSession, recordRefund } from "./orders";
import { PermanentError, SkipError, configuredModes, verifyEvent } from "./stripe";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function handleStripe(request: Request, env: WebhookEnv): Promise<Response> {
  const modes = configuredModes(env);
  if (modes.length === 0) {
    console.error("[webhook] No Stripe key + webhook secret pair is configured");
    return json({ message: "Server misconfiguration" }, 500);
  }

  const signature = request.headers.get("Stripe-Signature");
  const body = await request.text(); // the raw body: the signature covers these exact bytes
  const verified = signature ? await verifyEvent(modes, body, signature) : null;
  if (!verified) {
    console.error("[webhook] Signature verification failed against all configured secrets");
    return json({ message: "Invalid signature" }, 400);
  }
  const { event, stripe, mode } = verified;
  console.log(`[webhook] event=${event.type} id=${event.id} mode=${mode}`);

  try {
    // Cheap early exit for a repeat. The real guard is the unique event id inside the batch.
    if (await alreadyProcessed(env, event)) return json({ received: true, duplicate: true });

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "payment") {
          console.log(`[webhook] session ${session.id} mode=${session.mode}: skipped`);
        } else if (session.payment_status !== "paid") {
          // A delayed method (bank debit): wait for async_payment_succeeded before taking stock.
          console.log(`[webhook] session ${session.id} is ${session.payment_status}: waiting for payment`);
        } else {
          const result = await recordPaidSession(env, stripe, event, session);
          console.log(`[webhook] order ${result} | session=${session.id}`);
        }
        break;
      }
      case "checkout.session.async_payment_failed":
        // Nothing was recorded or reserved for an unpaid session, so there is nothing to undo.
        console.log(`[webhook] delayed payment failed | session=${(event.data.object as Stripe.Checkout.Session).id}`);
        break;
      case "charge.refunded":
        await recordRefund(env, event, event.data.object as Stripe.Charge);
        break;
      default:
        console.log(`[webhook] unhandled event type: ${event.type}`);
    }
  } catch (error) {
    if (error instanceof SkipError) {
      console.log(`[webhook] ${error.message}`);
      return json({ received: true, skipped: true });
    }
    console.error(`[webhook] handler error for ${event.type} ${event.id}:`, error);
    // Transient (D1, Stripe API, network): 500 so Stripe retries with backoff. Every write is
    // idempotent. Permanent (bad data): 200, because retrying cannot fix it. Read the logs.
    return json({ received: false }, error instanceof PermanentError ? 200 : 500);
  }
  return json({ received: true });
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") return new Response("ok");
    if (url.pathname === "/stripe") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return handleStripe(request, env as WebhookEnv);
    }
    // Incoming shop mail and delivery updates from Resend.
    if (url.pathname === "/resend") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return handleResendWebhook(request, env as unknown as MailEnv);
    }
    return new Response("not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
