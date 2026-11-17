import { describe, expect, it } from "vitest";
import { formatCents, lineTotalCents, orderTotals } from "./money";

describe("money", () => {
  it("formats cents as dollars", () => {
    expect(formatCents(2499)).toBe("$24.99");
    expect(formatCents(1900)).toBe("$19.00");
    expect(formatCents(0)).toBe("$0.00");
  });
  it("multiplies line totals in whole cents", () => {
    expect(lineTotalCents(1999, 3)).toBe(5997);
  });
  it("rejects bad quantities and prices", () => {
    expect(() => lineTotalCents(1999, 0)).toThrow();
    expect(() => lineTotalCents(19.99, 1)).toThrow();
  });
  it("sums order totals", () => {
    expect(orderTotals([{ unitPriceCents: 1999, quantity: 2 }, { unitPriceCents: 500, quantity: 1 }]))
      .toEqual({ subtotalCents: 4498, totalCents: 4498 });
  });
});
