import "server-only";
import { z } from "zod";
import type { FulfilResult, PaidInfo } from "@/server/fulfill";
import { checkPayment, type Expected } from "@/server/payment-check";
import type { RazorpayPayment } from "@/server/razorpay";

export const CONFIRM_FAILED = "We could not confirm the payment. If money was taken, it will show on your order shortly.";

const Input = z.object({
  orderId: z.string().min(1).max(64),
  paymentId: z.string().min(1).max(64),
  signature: z.string().min(1).max(256),
});

export type ConfirmDeps = {
  isValidSignature(orderId: string, paymentId: string, signature: string): boolean;
  findExpected(paymentOrderId: string): Promise<Expected | null>;
  fetchPayment(paymentId: string): Promise<RazorpayPayment>;
  fulfil(paymentOrderId: string, info: PaidInfo): Promise<FulfilResult>;
};

/**
 * Runs when the Razorpay popup reports success. The browser's word is not enough:
 * check the signature, then ask Razorpay itself what the payment is, then fulfil.
 * The webhook does the same, so whichever arrives first marks the order paid.
 */
export async function confirmPaymentWith(raw: unknown, deps: ConfirmDeps): Promise<{ ok: true } | { error: string }> {
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { error: CONFIRM_FAILED };
  const { orderId, paymentId, signature } = parsed.data;
  if (!deps.isValidSignature(orderId, paymentId, signature)) {
    console.warn("confirmPayment rejected: bad signature");
    return { error: CONFIRM_FAILED };
  }
  try {
    const expected = await deps.findExpected(orderId);
    if (!expected) return { error: CONFIRM_FAILED };
    const check = checkPayment(await deps.fetchPayment(paymentId), expected);
    if (!check.ok) {
      console.warn(`confirmPayment rejected: ${check.reason}`);
      return { error: CONFIRM_FAILED };
    }
    await deps.fulfil(orderId, check.info);
    return { ok: true };
  } catch (e) {
    console.error("confirmPayment failed", e);
    return { error: CONFIRM_FAILED };
  }
}
