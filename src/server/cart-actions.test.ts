import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => ({
  variant: { findMany: vi.fn() },
  order: { create: vi.fn(), update: vi.fn() },
}));
const sessionsCreate = vi.hoisted(() => vi.fn());
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/stripe", () => ({ getStripe: () => ({ checkout: { sessions: { create: sessionsCreate } } }) }));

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
    db.order.create.mockResolvedValue({ id: "o1" });
    db.order.update.mockResolvedValue({});
    sessionsCreate.mockResolvedValue({ id: "cs_1", url: "https://checkout.stripe.test/cs_1" });
  });
  it("asks Stripe for card payments only", async () => {
    const r = await startCheckout([{ variantId: "v1", quantity: 1 }]);
    expect(r).toEqual({ url: "https://checkout.stripe.test/cs_1" });
    expect(sessionsCreate).toHaveBeenCalledWith(expect.objectContaining({ allowed_payment_method_types: ["card"] }));
  });
  it("refuses to start in production when the site URL is still localhost", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await startCheckout([{ variantId: "v1", quantity: 1 }]);
    expect(r).toEqual({ error: "Payment could not start, please try again." });
    expect(db.order.create).not.toHaveBeenCalled();
    expect(sessionsCreate).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(expect.stringContaining("localhost"));
    error.mockRestore();
  });
});
