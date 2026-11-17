import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: {} }));
import { validateCart, type VariantRecord } from "./cart-check";

const v = (over: Partial<VariantRecord> = {}): VariantRecord => ({
  id: "v1", size: "M", color: "Black", stock: 5,
  product: { name: "Tee", slug: "tee", priceCents: 1900, isActive: true, imageUrl: null },
  ...over,
});
const loader = (rows: VariantRecord[]) => async () => rows;

describe("validateCart", () => {
  it("prices lines from the database, not the browser", async () => {
    const r = await validateCart([{ variantId: "v1", quantity: 2 }], loader([v()]));
    expect(r).toEqual({ ok: true, lines: [{ variantId: "v1", productName: "Tee", size: "M", color: "Black", unitPriceCents: 1900, quantity: 2 }] });
  });
  it("flags a variant that no longer exists", async () => {
    const r = await validateCart([{ variantId: "gone", quantity: 1 }], loader([]));
    expect(r).toEqual({ ok: false, problems: [{ variantId: "gone", message: "This item is no longer available.", maxQuantity: 0 }] });
  });
  it("flags an inactive product", async () => {
    const r = await validateCart([{ variantId: "v1", quantity: 1 }], loader([v({ product: { ...v().product, isActive: false } })]));
    expect(r.ok).toBe(false);
  });
  it("flags too little stock with the amount left", async () => {
    const r = await validateCart([{ variantId: "v1", quantity: 3 }], loader([v({ stock: 1 })]));
    expect(r).toEqual({ ok: false, problems: [{ variantId: "v1", message: "Tee (Black / M): only 1 left.", maxQuantity: 1 }] });
  });
  it("rejects an empty cart and bad quantities", async () => {
    expect((await validateCart([], loader([]))).ok).toBe(false);
    expect((await validateCart([{ variantId: "v1", quantity: 0 }], loader([v()]))).ok).toBe(false);
  });
  it("sums duplicate lines before the stock check", async () => {
    const dup = [{ variantId: "v1", quantity: 3 }, { variantId: "v1", quantity: 3 }];
    const r = await validateCart(dup, loader([v({ stock: 5 })]));
    expect(r).toEqual({ ok: false, problems: [{ variantId: "v1", message: "Tee (Black / M): only 5 left.", maxQuantity: 5 }] });
  });
  it("merges duplicate lines within stock into one priced line", async () => {
    const dup = [{ variantId: "v1", quantity: 2 }, { variantId: "v1", quantity: 3 }];
    const r = await validateCart(dup, loader([v({ stock: 5 })]));
    expect(r).toEqual({ ok: true, lines: [{ variantId: "v1", productName: "Tee", size: "M", color: "Black", unitPriceCents: 1900, quantity: 5 }] });
  });
  it("rejects quantity 21 and 51 lines", async () => {
    expect((await validateCart([{ variantId: "v1", quantity: 21 }], loader([v()]))).ok).toBe(false);
    const many = Array.from({ length: 51 }, (_, i) => ({ variantId: `v${i}`, quantity: 1 }));
    expect((await validateCart(many, loader([v()]))).ok).toBe(false);
  });
});
