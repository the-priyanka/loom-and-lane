import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { CONFIRM_FAILED, confirmPaymentWith, type ConfirmDeps } from "./confirm-payment";

const input = { orderId: "order_1", paymentId: "pay_1", signature: "sig" };
const payment = { id: "pay_1", order_id: "order_1", status: "captured", amount: 4800, currency: "USD", email: "a@b.test", contact: "+91" };

let deps: ConfirmDeps;
beforeEach(() => {
  deps = {
    isValidSignature: vi.fn(() => true),
    findExpected: vi.fn(async () => ({ paymentOrderId: "order_1", totalCents: 4800 })),
    fetchPayment: vi.fn(async () => payment),
    fulfil: vi.fn(async () => "paid" as const),
  };
});

describe("confirmPaymentWith", () => {
  it("fulfils a signed, captured, full-amount payment", async () => {
    await expect(confirmPaymentWith(input, deps)).resolves.toEqual({ ok: true });
    expect(deps.fulfil).toHaveBeenCalledWith("order_1", expect.objectContaining({ paymentId: "pay_1", email: "a@b.test", phone: "+91" }));
  });
  it("stops at a bad signature without calling Razorpay", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    deps.isValidSignature = vi.fn(() => false);
    await expect(confirmPaymentWith(input, deps)).resolves.toEqual({ error: CONFIRM_FAILED });
    expect(deps.fetchPayment).not.toHaveBeenCalled();
    expect(deps.fulfil).not.toHaveBeenCalled();
  });
  it("does not fulfil when the payment is short", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    deps.fetchPayment = vi.fn(async () => ({ ...payment, amount: 100 }));
    await expect(confirmPaymentWith(input, deps)).resolves.toEqual({ error: CONFIRM_FAILED });
    expect(deps.fulfil).not.toHaveBeenCalled();
  });
  it("rejects unknown orders and malformed input", async () => {
    deps.findExpected = vi.fn(async () => null);
    await expect(confirmPaymentWith(input, deps)).resolves.toEqual({ error: CONFIRM_FAILED });
    await expect(confirmPaymentWith({ orderId: 5 }, deps)).resolves.toEqual({ error: CONFIRM_FAILED });
    expect(deps.fulfil).not.toHaveBeenCalled();
  });
  it("answers with the error message when Razorpay or the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    deps.fetchPayment = vi.fn(async () => { throw new Error("network"); });
    await expect(confirmPaymentWith(input, deps)).resolves.toEqual({ error: CONFIRM_FAILED });
  });
});
