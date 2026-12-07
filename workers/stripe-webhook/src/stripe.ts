import Stripe from "stripe";
import type { WebhookEnv } from "./env";

/** Retrying can never succeed (bad data): log it, answer 200 so Stripe stops retrying. */
export class PermanentError extends Error {}
/** Not ours to handle (e.g. not a shop payment): nothing to do, answer 200. */
export class SkipError extends Error {}

/** Web Crypto (SubtleCrypto) provider, the approach that works on Workers. */
export const cryptoProvider = Stripe.createSubtleCryptoProvider();

export interface StripeMode {
  mode: "live" | "test";
  webhookSecret: string;
  client: Stripe;
}

function client(env: WebhookEnv, key: string): Stripe {
  return new Stripe(key, {
    apiVersion: "2026-11-18.endive",
    httpClient: Stripe.createFetchHttpClient(),
    ...(env.STRIPE_API_HOST
      ? {
          host: env.STRIPE_API_HOST,
          port: env.STRIPE_API_PORT ?? "12111",
          protocol: "http" as const,
        }
      : {}),
  });
}

/** Each configured mode pairs a webhook secret with the API key of the same mode. */
export function configuredModes(env: WebhookEnv): StripeMode[] {
  const modes: StripeMode[] = [];
  if (env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET) {
    modes.push({
      mode: "live",
      webhookSecret: env.STRIPE_WEBHOOK_SECRET,
      client: client(env, env.STRIPE_SECRET_KEY),
    });
  }
  if (env.STRIPE_SECRET_KEY_TEST && env.STRIPE_WEBHOOK_SECRET_TEST) {
    modes.push({
      mode: "test",
      webhookSecret: env.STRIPE_WEBHOOK_SECRET_TEST,
      client: client(env, env.STRIPE_SECRET_KEY_TEST),
    });
  }
  return modes;
}

/** Verify the signature against each configured mode; null when none matches. */
export async function verifyEvent(
  modes: StripeMode[],
  body: string,
  signature: string,
): Promise<{ event: Stripe.Event; stripe: Stripe; mode: StripeMode["mode"] } | null> {
  for (const m of modes) {
    try {
      const event = await m.client.webhooks.constructEventAsync(
        body,
        signature,
        m.webhookSecret,
        undefined,
        cryptoProvider,
      );
      return { event, stripe: m.client, mode: m.mode };
    } catch {
      // Not this mode's secret: try the next one.
    }
  }
  return null;
}
