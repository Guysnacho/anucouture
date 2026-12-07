/**
 * Bindings from wrangler.jsonc (global `Env`, generated) plus the secrets.
 * Configure the live pair, the test pair, or both. Test events are verified with
 * the test secret and recorded with livemode = 0.
 */
export type WebhookEnv = Env & {
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_SECRET_KEY_TEST?: string;
  STRIPE_WEBHOOK_SECRET_TEST?: string;
  /**
   * Test-only: point the Stripe SDK at a local mock (scripts/webhook-smoke.mjs).
   * Never set these in production.
   */
  STRIPE_API_HOST?: string;
  STRIPE_API_PORT?: string;
};
