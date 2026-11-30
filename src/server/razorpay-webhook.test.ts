import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { handleRazorpayWebhook } from "./razorpay-webhook";

const payment = { id: "pay_1", order_id: "order_1", status: "captured", amount: 4800, currency: "USD", email: "a@b.test", contact: "+91" };
const body = (event: string, entity: object = payment) => JSON.stringify({ event, payload: { payment: { entity } } });

let deps: Parameters<typeof handleRazorpayWebhook>[2];
beforeEach(() => {
  vi.restoreAllMocks();
  deps = {
    isValidSignature: vi.fn(() => true),
    findExpected: vi.fn(async () => ({ paymentOrderId: "order_1", totalCents: 4800 })),
    fulfil: vi.fn(async () => "paid" as const),
  };
});

describe("handleRazorpayWebhook", () => {
  it("fulfils a signed payment.captured for our order", async () => {
    const r = await handleRazorpayWebhook(body("payment.captured"), "sig", deps);
    expect(r).toEqual({ status: 200, body: "paid" });
    expect(deps.fulfil).toHaveBeenCalledWith("order_1", expect.objectContaining({ paymentId: "pay_1" }));
  });
  it("also handles order.paid", async () => {
    expect((await handleRazorpayWebhook(body("order.paid"), "sig", deps)).body).toBe("paid");
  });
  it("rejects missing and bad signatures", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await handleRazorpayWebhook(body("payment.captured"), null, deps)).status).toBe(400);
    deps.isValidSignature = vi.fn(() => false);
    expect((await handleRazorpayWebhook(body("payment.captured"), "bad", deps)).status).toBe(400);
    expect(deps.fulfil).not.toHaveBeenCalled();
  });
  it("ignores other events and orders that are not ours", async () => {
    expect(await handleRazorpayWebhook(body("payment.failed"), "sig", deps)).toEqual({ status: 200, body: "Ignored" });
    deps.findExpected = vi.fn(async () => null);
    expect(await handleRazorpayWebhook(body("payment.captured"), "sig", deps)).toEqual({ status: 200, body: "Unknown order" });
    expect(deps.fulfil).not.toHaveBeenCalled();
  });
  it("does not fulfil a short payment", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await handleRazorpayWebhook(body("payment.captured", { ...payment, amount: 1 }), "sig", deps);
    expect(r.body).toBe("Not fulfilled");
    expect(deps.fulfil).not.toHaveBeenCalled();
  });
  it("returns 500 when the database fails so Razorpay retries", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    deps.fulfil = vi.fn(async () => { throw new Error("db down"); });
    expect((await handleRazorpayWebhook(body("payment.captured"), "sig", deps)).status).toBe(500);
  });
});
