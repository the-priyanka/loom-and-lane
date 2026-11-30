import { db } from "@/server/db";
import { runFulfilment } from "@/server/fulfill";
import { isValidWebhookSignature } from "@/server/razorpay";
import { handleRazorpayWebhook } from "@/server/razorpay-webhook";

export async function POST(req: Request) {
  const body = await req.text(); // raw text: the signature is checked against these exact bytes
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  const r = await handleRazorpayWebhook(body, req.headers.get("x-razorpay-signature"), {
    isValidSignature: (b, sig) => secret !== "" && isValidWebhookSignature(b, sig, secret),
    findExpected: async (paymentOrderId) => {
      const order = await db.order.findUnique({ where: { paymentOrderId }, select: { totalCents: true } });
      return order ? { paymentOrderId, totalCents: order.totalCents } : null;
    },
    fulfil: runFulfilment,
  });
  return new Response(r.body, { status: r.status });
}
