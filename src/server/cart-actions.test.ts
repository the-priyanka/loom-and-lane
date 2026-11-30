import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => ({
  variant: { findMany: vi.fn() },
  order: { create: vi.fn(), update: vi.fn() },
}));
const createRazorpayOrder = vi.hoisted(() => vi.fn());
const getRazorpayKeys = vi.hoisted(() => vi.fn());
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/razorpay", () => ({ createRazorpayOrder, getRazorpayKeys }));

import { getCartDetails, startCheckout } from "./cart-actions";

const INVALID = { variantId: "", message: "Your cart is empty or has an invalid quantity.", maxQuantity: 0 };

beforeEach(() => { vi.clearAllMocks(); vi.unstubAllEnvs(); });

describe("getCartDetails", () => {
  it("returns the invalid-cart problem for a crafted non-array body instead of throwing", async () => {
    for (const bad of [null, undefined, "x", 5, { length: 0 }]) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await expect(getCartDetails(bad as any)).resolves.toEqual({ details: [], problems: [INVALID] });
    }
    expect(db.variant.findMany).not.toHaveBeenCalled();
  });
  it("still answers an empty cart with nothing", async () => {
    await expect(getCartDetails([])).resolves.toEqual({ details: [], problems: [] });
  });
});

describe("startCheckout", () => {
  const row = { id: "v1", size: "M", color: "Black", stock: 5, product: { name: "Tee", slug: "tee", priceCents: 1900, isActive: true, images: [] } };
  beforeEach(() => {
    db.variant.findMany.mockResolvedValue([row]);
    db.order.create.mockResolvedValue({ id: "o1", number: "LL-1" });
    db.order.update.mockResolvedValue({});
    getRazorpayKeys.mockReturnValue({ keyId: "rzp_test_k", keySecret: "s" });
    createRazorpayOrder.mockResolvedValue({ id: "order_9", amount: 1900, currency: "USD" });
  });
  it("creates a Razorpay order for the database total and saves its id", async () => {
    const r = await startCheckout([{ variantId: "v1", quantity: 1 }]);
    expect(r).toEqual({ razorpay: { keyId: "rzp_test_k", orderId: "order_9", amount: 1900, currency: "USD", orderNumber: "LL-1" } });
    expect(createRazorpayOrder).toHaveBeenCalledWith({ keyId: "rzp_test_k", keySecret: "s" }, { amount: 1900, currency: "USD", receipt: "LL-1", notes: { orderId: "o1" } });
    expect(db.order.update).toHaveBeenCalledWith({ where: { id: "o1" }, data: { paymentOrderId: "order_9" } });
  });
  it("makes no order when the keys are missing or live", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    getRazorpayKeys.mockImplementation(() => { throw new Error("Razorpay must run in test mode"); });
    const r = await startCheckout([{ variantId: "v1", quantity: 1 }]);
    expect(r).toEqual({ error: "Payment could not start, please try again." });
    expect(db.order.create).not.toHaveBeenCalled();
    error.mockRestore();
  });
  it("answers with the error message when Razorpay refuses", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    createRazorpayOrder.mockRejectedValue(new Error("Razorpay POST orders failed with 400"));
    expect(await startCheckout([{ variantId: "v1", quantity: 1 }])).toEqual({ error: "Payment could not start, please try again." });
    error.mockRestore();
  });
});
