import { describe, expect, it, vi } from "vitest";
import { addLine, createCartStore, parseCart, removeLine, setLineQuantity } from "./cart-store";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, data };
}

describe("parseCart", () => {
  it("returns an empty cart for missing, broken or non-array data", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("not json")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
  });
  it("drops bad lines, caps quantity at 20 and lines at 50", () => {
    const raw = JSON.stringify([{ variantId: "a", quantity: 99 }, { variantId: "", quantity: 1 }, { variantId: "b", quantity: 1.5 }, { variantId: "c", quantity: 0 }]);
    expect(parseCart(raw)).toEqual([{ variantId: "a", quantity: 20 }]);
    const many = JSON.stringify(Array.from({ length: 60 }, (_, i) => ({ variantId: `v${i}`, quantity: 1 })));
    expect(parseCart(many)).toHaveLength(50);
  });
});

describe("cart line helpers", () => {
  const lines = [{ variantId: "a", quantity: 2 }];
  it("adds to an existing line or appends a new one, with the cap", () => {
    expect(addLine(lines, "a", 25)).toEqual([{ variantId: "a", quantity: 20 }]);
    expect(addLine(lines, "b", 1)).toEqual([{ variantId: "a", quantity: 2 }, { variantId: "b", quantity: 1 }]);
  });
  it("sets a quantity, removing the line below 1", () => {
    expect(setLineQuantity(lines, "a", 3)).toEqual([{ variantId: "a", quantity: 3 }]);
    expect(setLineQuantity(lines, "a", 0)).toEqual([]);
    expect(removeLine(lines, "a")).toEqual([]);
  });
});

describe("createCartStore", () => {
  it("returns the same array for the same stored string (no render loop)", () => {
    const storage = memoryStorage({ "cart:v1": JSON.stringify([{ variantId: "a", quantity: 1 }]) });
    const store = createCartStore(() => storage);
    expect(store.getSnapshot()).toBe(store.getSnapshot());
    expect(store.getSnapshot()).toEqual([{ variantId: "a", quantity: 1 }]);
  });
  it("server snapshot is one constant empty array", () => {
    const store = createCartStore(() => memoryStorage());
    expect(store.getServerSnapshot()).toBe(store.getServerSnapshot());
    expect(store.getServerSnapshot()).toEqual([]);
  });
  it("update works from the current stored cart and notifies listeners", () => {
    const storage = memoryStorage();
    const store = createCartStore(() => storage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.update((l) => addLine(l, "a", 1));
    store.update((l) => addLine(l, "a", 1)); // second call sees the first write, not a stale copy
    expect(store.getSnapshot()).toEqual([{ variantId: "a", quantity: 2 }]);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.update(() => []);
    expect(listener).toHaveBeenCalledTimes(2);
  });
  it("keeps the cart in memory when storage throws (private mode)", () => {
    const broken = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
    const store = createCartStore(() => broken);
    store.update((l) => addLine(l, "a", 3));
    expect(store.getSnapshot()).toEqual([{ variantId: "a", quantity: 3 }]);
  });
  it("keeps the cart in memory when only writing fails", () => {
    const readOnly = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
    const store = createCartStore(() => readOnly);
    store.update((l) => addLine(l, "a", 2));
    expect(store.getSnapshot()).toEqual([{ variantId: "a", quantity: 2 }]);
  });
});
