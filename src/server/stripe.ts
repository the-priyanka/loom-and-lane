import "server-only";
import Stripe from "stripe";

export function assertTestKey(key: string | undefined): string {
  if (!key || !key.startsWith("sk_test_")) throw new Error("Stripe must run in test mode: set an sk_test_ key");
  return key;
}

let client: Stripe | undefined;
export function getStripe(): Stripe {
  client ??= new Stripe(assertTestKey(process.env.STRIPE_SECRET_KEY));
  return client;
}
