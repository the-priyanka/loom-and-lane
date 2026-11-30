import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export type RazorpayKeys = { keyId: string; keySecret: string };

/** Demo store: only test keys. A live key would take real money, so refuse it. */
export function assertTestKeys(keyId: string | undefined, keySecret: string | undefined): RazorpayKeys {
  if (!keyId || !keyId.startsWith("rzp_test_") || !keySecret) {
    throw new Error("Razorpay must run in test mode: set rzp_test_ keys");
  }
  return { keyId, keySecret };
}

export function getRazorpayKeys(): RazorpayKeys {
  return assertTestKeys(process.env.RAZORPAY_KEY_ID, process.env.RAZORPAY_KEY_SECRET);
}

function hmacHex(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

/** Constant-time compare, so the check does not leak how many characters matched. */
function sameHex(expected: string, given: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The popup's success handler gets this signature: HMAC of "order_id|payment_id" with the key secret. */
export function isValidPaymentSignature(orderId: string, paymentId: string, signature: string, keySecret: string): boolean {
  return sameHex(hmacHex(keySecret, `${orderId}|${paymentId}`), signature);
}

/** Webhooks carry X-Razorpay-Signature: HMAC of the raw body with the webhook secret. */
export function isValidWebhookSignature(rawBody: string, signature: string, webhookSecret: string): boolean {
  return sameHex(hmacHex(webhookSecret, rawBody), signature);
}

export type RazorpayOrder = { id: string; amount: number; currency: string };
export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  status: string;
  amount: number;
  currency: string;
  email?: string | null;
  contact?: string | null;
};

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

async function call<T>(keys: RazorpayKeys, path: string, init: RequestInit, fetcher: FetchLike): Promise<T> {
  const auth = Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString("base64");
  const res = await fetcher(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay ${init.method ?? "GET"} ${path.split("/")[1]} failed with ${res.status}`);
  return (await res.json()) as T;
}

export function createRazorpayOrder(
  keys: RazorpayKeys,
  body: { amount: number; currency: string; receipt: string; notes: Record<string, string> },
  fetcher: FetchLike = fetch,
): Promise<RazorpayOrder> {
  return call(keys, "/orders", { method: "POST", body: JSON.stringify(body) }, fetcher);
}

export function fetchRazorpayPayment(keys: RazorpayKeys, paymentId: string, fetcher: FetchLike = fetch): Promise<RazorpayPayment> {
  return call(keys, `/payments/${encodeURIComponent(paymentId)}`, { method: "GET" }, fetcher);
}
