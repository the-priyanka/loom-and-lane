"use server";
import { confirmPaymentWith } from "@/server/confirm-payment";
import { db } from "@/server/db";
import { runFulfilment } from "@/server/fulfill";
import { fetchRazorpayPayment, getRazorpayKeys, isValidPaymentSignature } from "@/server/razorpay";

export async function confirmPayment(input: { orderId: string; paymentId: string; signature: string }): Promise<{ ok: true } | { error: string }> {
  const keys = getRazorpayKeys();
  return confirmPaymentWith(input, {
    isValidSignature: (o, p, s) => isValidPaymentSignature(o, p, s, keys.keySecret),
    findExpected: async (paymentOrderId) => {
      const order = await db.order.findUnique({ where: { paymentOrderId }, select: { totalCents: true } });
      return order ? { paymentOrderId, totalCents: order.totalCents } : null;
    },
    fetchPayment: (paymentId) => fetchRazorpayPayment(keys, paymentId),
    fulfil: runFulfilment,
  });
}
