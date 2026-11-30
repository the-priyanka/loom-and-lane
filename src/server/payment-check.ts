import type { PaidInfo } from "@/server/fulfill";
import type { RazorpayPayment } from "@/server/razorpay";

export const STORE_CURRENCY = "USD";

export type Expected = { paymentOrderId: string; totalCents: number };
export type PaymentCheck = { ok: true; info: PaidInfo } | { ok: false; reason: string };

/**
 * A signed message only proves Razorpay sent it. This checks the payment really pays
 * for this order: same Razorpay order, full amount, our currency, and money taken.
 */
export function checkPayment(p: RazorpayPayment, expected: Expected): PaymentCheck {
  if (p.order_id !== expected.paymentOrderId) return { ok: false, reason: "payment belongs to another order" };
  if (p.status !== "captured" && p.status !== "authorized") return { ok: false, reason: `payment status is ${p.status}` };
  if (p.currency !== STORE_CURRENCY) return { ok: false, reason: `currency is ${p.currency}` };
  if (p.amount !== expected.totalCents) return { ok: false, reason: `amount ${p.amount} does not match ${expected.totalCents}` };
  return {
    ok: true,
    info: {
      paymentId: p.id,
      email: p.email || null,
      phone: p.contact || null,
      // The Razorpay popup does not collect a name or shipping address.
      name: null,
      address: { line1: null, line2: null, city: null, state: null, postalCode: null, country: null },
    },
  };
}
