import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => ({
  variant: { findMany: vi.fn() },
  order: { create: vi.fn(), update: vi.fn() },
}));
const sessionsCreate = vi.hoisted(() => vi.fn());
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/stripe", () => ({ getStripe: () => ({ checkout: { sessions: { create: sessionsCreate } } }) }));

import { getCartDetails } from "./cart-actions";

const INVALID = { variantId: "", message: "Your cart is empty or has an invalid quantity.", maxQuantity: 0 };

beforeEach(() => vi.clearAllMocks());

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
