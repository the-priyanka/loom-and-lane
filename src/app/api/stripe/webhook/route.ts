import { getStripe } from "@/server/stripe";
import { runFulfilment } from "@/server/fulfill";
import { handleStripeWebhook } from "@/server/webhook";

export async function POST(req: Request) {
  const body = await req.text(); // raw text: the signature is checked against these exact bytes
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  const r = await handleStripeWebhook(body, req.headers.get("stripe-signature"), {
    constructEvent: (b, sig) => getStripe().webhooks.constructEvent(b, sig, secret),
    fulfil: runFulfilment,
  });
  return new Response(r.body, { status: r.status });
}
