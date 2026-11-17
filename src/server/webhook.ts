import "server-only";
import type Stripe from "stripe";
import type { PaidInfo } from "@/server/fulfill";

type Deps = { constructEvent(body: string, sig: string): Stripe.Event; fulfil(sessionId: string, info: PaidInfo): Promise<string> };

type ShippingDetails = Stripe.Checkout.Session.CollectedInformation.ShippingDetails;

export function paidInfoFrom(s: Stripe.Checkout.Session): PaidInfo {
  // Newer API versions put the address in collected_information; older ones used a top-level
  // shipping_details field (no longer in the SDK types), so read it only if it is there.
  const legacy = "shipping_details" in s ? (s as { shipping_details?: ShippingDetails | null }).shipping_details : null;
  const ship = s.collected_information?.shipping_details ?? legacy ?? null;
  const a = ship?.address;
  return {
    email: s.customer_details?.email ?? null,
    name: ship?.name ?? s.customer_details?.name ?? null,
    address: { line1: a?.line1 ?? null, line2: a?.line2 ?? null, city: a?.city ?? null, state: a?.state ?? null, postalCode: a?.postal_code ?? null, country: a?.country ?? null },
  };
}

export async function handleStripeWebhook(rawBody: string, signature: string | null, deps: Deps): Promise<{ status: number; body: string }> {
  if (!signature) {
    console.warn("Stripe webhook rejected: missing signature header");
    return { status: 400, body: "Missing signature" };
  }
  let event: Stripe.Event;
  try {
    event = deps.constructEvent(rawBody, signature);
  } catch (e) {
    console.warn("Stripe webhook rejected: bad signature:", e instanceof Error ? e.message : "unknown error");
    return { status: 400, body: "Bad signature" };
  }
  if (event.type !== "checkout.session.completed") return { status: 200, body: "Ignored" };
  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") return { status: 200, body: "Not paid yet" };
  try {
    const result = await deps.fulfil(session.id, paidInfoFrom(session));
    return { status: 200, body: result };
  } catch (e) {
    console.error("Webhook fulfilment failed", e);
    return { status: 500, body: "Retry later" };
  }
}
