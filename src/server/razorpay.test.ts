import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { assertTestKeys, createRazorpayOrder, isValidPaymentSignature, isValidWebhookSignature } from "./razorpay";

const hmac = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("hex");

describe("assertTestKeys", () => {
  it("accepts test keys", () => {
    expect(assertTestKeys("rzp_test_abc", "secret")).toEqual({ keyId: "rzp_test_abc", keySecret: "secret" });
  });
  it("refuses live and missing keys", () => {
    expect(() => assertTestKeys("rzp_live_abc", "secret")).toThrow(/test mode/);
    expect(() => assertTestKeys(undefined, "secret")).toThrow(/test mode/);
    expect(() => assertTestKeys("rzp_test_abc", "")).toThrow(/test mode/);
  });
});

describe("isValidPaymentSignature", () => {
  const good = hmac("key_secret", "order_1|pay_1");
  it("accepts the signature Razorpay makes from order_id|payment_id", () => {
    expect(isValidPaymentSignature("order_1", "pay_1", good, "key_secret")).toBe(true);
  });
  it("rejects a signature for another payment, another secret, or junk", () => {
    expect(isValidPaymentSignature("order_1", "pay_2", good, "key_secret")).toBe(false);
    expect(isValidPaymentSignature("order_1", "pay_1", good, "other_secret")).toBe(false);
    expect(isValidPaymentSignature("order_1", "pay_1", "abc", "key_secret")).toBe(false);
  });
});

describe("isValidWebhookSignature", () => {
  it("checks the HMAC of the exact raw body", () => {
    const body = '{"event":"payment.captured"}';
    expect(isValidWebhookSignature(body, hmac("whsec", body), "whsec")).toBe(true);
    expect(isValidWebhookSignature(body + " ", hmac("whsec", body), "whsec")).toBe(false);
  });
});

describe("createRazorpayOrder", () => {
  it("posts to /v1/orders with basic auth and returns the order", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "order_9", amount: 1900, currency: "USD" })));
    const r = await createRazorpayOrder({ keyId: "rzp_test_k", keySecret: "s" }, { amount: 1900, currency: "USD", receipt: "LL-1", notes: { orderId: "o1" } }, fetcher);
    expect(r.id).toBe("order_9");
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.razorpay.com/v1/orders");
    expect((init.headers as Record<string, string>).Authorization).toBe(`Basic ${Buffer.from("rzp_test_k:s").toString("base64")}`);
    expect(JSON.parse(init.body as string)).toEqual({ amount: 1900, currency: "USD", receipt: "LL-1", notes: { orderId: "o1" } });
  });
  it("throws without echoing the response body when Razorpay refuses", async () => {
    const fetcher = vi.fn(async () => new Response('{"error":"bad"}', { status: 400 }));
    await expect(createRazorpayOrder({ keyId: "rzp_test_k", keySecret: "s" }, { amount: 1, currency: "USD", receipt: "r", notes: {} }, fetcher)).rejects.toThrow("Razorpay POST orders failed with 400");
  });
});
