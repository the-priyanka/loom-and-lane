import "server-only";
import type { FulfilResult, PaidInfo } from "@/server/fulfill";
import { checkPayment, type Expected } from "@/server/payment-check";
import type { RazorpayPayment } from "@/server/razorpay";

type Deps = {
  isValidSignature(rawBody: string, signature: string): boolean;
  findExpected(paymentOrderId: string): Promise<Expected | null>;
  fulfil(paymentOrderId: string, info: PaidInfo): Promise<FulfilResult>;
};

const HANDLED = new Set(["payment.captured", "order.paid"]);

/** Backup to the popup: if the buyer closes the tab after paying, this still marks the order paid. */
export async function handleRazorpayWebhook(rawBody: string, signature: string | null, deps: Deps): Promise<{ status: number; body: string }> {
  if (!signature) {
    console.warn("Razorpay webhook rejected: missing signature header");
    return { status: 400, body: "Missing signature" };
  }
  if (!deps.isValidSignature(rawBody, signature)) {
    console.warn("Razorpay webhook rejected: bad signature");
    return { status: 400, body: "Bad signature" };
  }
  let event: { event?: string; payload?: { payment?: { entity?: RazorpayPayment } } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { status: 400, body: "Bad JSON" };
  }
  if (!event.event || !HANDLED.has(event.event)) return { status: 200, body: "Ignored" };
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return { status: 200, body: "No payment" };
  try {
    const expected = await deps.findExpected(payment.order_id);
    // Not our order (another app on the same Razorpay account): nothing to retry.
    if (!expected) return { status: 200, body: "Unknown order" };
    const check = checkPayment(payment, expected);
    if (!check.ok) {
      console.warn(`Razorpay webhook not fulfilled: ${check.reason}`);
      return { status: 200, body: "Not fulfilled" };
    }
    return { status: 200, body: await deps.fulfil(payment.order_id, check.info) };
  } catch (e) {
    console.error("Razorpay webhook fulfilment failed", e);
    return { status: 500, body: "Retry later" };
  }
}
