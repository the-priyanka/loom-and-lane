import { describe, expect, it } from "vitest";
import { DEMO_STOCK_PATTERN, demoStockBySku, stockGroups } from "./demo-stock";

describe("demoStockBySku", () => {
  it("cycles the fixed pattern over the SKUs in sorted order, whatever order they arrive in", () => {
    const skus = ["c", "a", "h", "b", "g", "d", "f", "e"];
    const stock = demoStockBySku(skus);
    expect([..."abcdefgh"].map((s) => stock.get(s))).toEqual([12, 5, 2, 0, 8, 1, 12, 5]);
    expect(demoStockBySku([...skus].reverse())).toEqual(stock);
  });
  it("always leaves some sold-out and low-stock variants", () => {
    expect(DEMO_STOCK_PATTERN).toContain(0);
    expect(DEMO_STOCK_PATTERN.some((n) => n > 0 && n <= 2)).toBe(true);
  });
});

describe("stockGroups", () => {
  it("groups SKUs by their stock so the reset needs one update per value", () => {
    const groups = stockGroups(new Map([["a", 12], ["b", 5], ["g", 12]]));
    expect(groups).toEqual([{ stock: 12, skus: ["a", "g"] }, { stock: 5, skus: ["b"] }]);
  });
});
