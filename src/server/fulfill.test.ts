import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: {} }));
import { fulfilOrder, type FulfilStore, type PaidInfo } from "./fulfill";

const info: PaidInfo = { paymentId: "pay_1", email: "a@b.test", phone: null, name: "A B", address: { line1: "1 St", line2: null, city: "X", state: null, postalCode: "1", country: "US" } };

function fakeStore(status: "PENDING" | "PAID", stock: Record<string, number>, claim = true, order: string[] = []) {
  const calls: string[] = [];
  const store: FulfilStore = {
    findOrderByPaymentOrder: async () => ({ id: "o1", status, items: [{ variantId: "b", quantity: 1 }, { variantId: "a", quantity: 2 }] }),
    markPaid: async () => { calls.push("markPaid"); return claim; },
    decrementStock: async (id, q) => { order.push(id); if (stock[id] >= q) { stock[id] -= q; return true; } return false; },
    flagNeedsAttention: async () => { calls.push("flag"); },
  };
  return { store, calls, stock };
}

describe("fulfilOrder", () => {
  it("marks paid and takes stock", async () => {
    const f = fakeStore("PENDING", { a: 5, b: 1 });
    expect(await fulfilOrder("s1", info, f.store, new Date())).toBe("paid");
    expect(f.stock).toEqual({ a: 3, b: 0 });
    expect(f.calls).toEqual(["markPaid"]);
  });
  it("does nothing the second time", async () => {
    const f = fakeStore("PAID", { a: 5, b: 1 });
    expect(await fulfilOrder("s1", info, f.store, new Date())).toBe("already-done");
    expect(f.stock).toEqual({ a: 5, b: 1 });
  });
  it("flags the order when stock ran out, leaves that stock alone", async () => {
    const f = fakeStore("PENDING", { a: 5, b: 0 });
    expect(await fulfilOrder("s1", info, f.store, new Date())).toBe("paid-needs-attention");
    expect(f.stock).toEqual({ a: 3, b: 0 });
    expect(f.calls).toEqual(["markPaid", "flag"]);
  });
  it("does nothing when another delivery already claimed the order", async () => {
    const f = fakeStore("PENDING", { a: 5, b: 1 }, false);
    expect(await fulfilOrder("s1", info, f.store, new Date())).toBe("already-done");
    expect(f.stock).toEqual({ a: 5, b: 1 });
    expect(f.calls).toEqual(["markPaid"]);
  });
  it("takes stock in variantId order", async () => {
    const order: string[] = [];
    const f = fakeStore("PENDING", { a: 5, b: 1 }, true, order);
    await fulfilOrder("s1", info, f.store, new Date());
    expect(order).toEqual(["a", "b"]);
  });
  it("reports unknown sessions", async () => {
    const store = { ...fakeStore("PENDING", {}).store, findOrderByPaymentOrder: async () => null };
    expect(await fulfilOrder("nope", info, store, new Date())).toBe("not-found");
  });
});
