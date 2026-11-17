import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: {} }));

import { parseShopFilters, productOrderBy, productWhere, sortSizes } from "./catalog";

describe("parseShopFilters", () => {
  it("reads lists, prices in dollars, and sort", () => {
    expect(
      parseShopFilters({ category: "men", size: ["M", "L"], color: "Black", min: "20", max: "50", sort: "price-asc" }),
    ).toEqual({ category: "men", sizes: ["M", "L"], colors: ["Black"], minCents: 2000, maxCents: 5000, sort: "price-asc" });
  });

  it("drops junk values", () => {
    expect(parseShopFilters({ min: "abc", sort: "hack" })).toEqual({ sizes: [], colors: [], sort: "newest" });
  });

  it("turns a two-decimal price into exact cents", () => {
    expect(parseShopFilters({ min: "24.99" })).toEqual({ sizes: [], colors: [], sort: "newest", minCents: 2499 });
  });

  it.each([
    ["1e308"],
    ["99999999999"],
    ["0x10"],
    ["-5"],
    ["Infinity"],
    ["1.005"],
    ["100000.01"],
    [" 20"],
  ])("ignores price %j", (price) => {
    expect(parseShopFilters({ min: price, max: price })).toEqual({ sizes: [], colors: [], sort: "newest" });
  });

  it("accepts the 100000 dollar ceiling", () => {
    expect(parseShopFilters({ max: "100000" })).toEqual({ sizes: [], colors: [], sort: "newest", maxCents: 10_000_000 });
  });
});

describe("productWhere", () => {
  it("only active products, and one variant must match size and color together", () => {
    expect(productWhere({ category: "men", sizes: ["M"], colors: ["Black"], sort: "newest", minCents: 1000 })).toEqual({
      isActive: true,
      category: { slug: "men" },
      priceCents: { gte: 1000 },
      variants: { some: { size: { in: ["M"] }, color: { in: ["Black"] } } },
    });
  });

  it("no filters means just active products", () => {
    expect(productWhere({ sizes: [], colors: [], sort: "newest" })).toEqual({ isActive: true });
  });
});

describe("productOrderBy", () => {
  it("maps sort to Prisma order, with id as tie breaker for prices", () => {
    expect(productOrderBy("price-desc")).toEqual([{ priceCents: "desc" }, { id: "asc" }]);
    expect(productOrderBy("price-asc")).toEqual([{ priceCents: "asc" }, { id: "asc" }]);
    expect(productOrderBy("newest")).toEqual({ createdAt: "desc" });
  });
});

describe("sortSizes", () => {
  it("orders letter sizes, then One size, then numbers, then the rest", () => {
    expect(sortSizes(["XL", "One size", "32", "S", "L", "30", "XS", "M", "Kids", "26", "Petite"])).toEqual([
      "XS",
      "S",
      "M",
      "L",
      "XL",
      "One size",
      "26",
      "30",
      "32",
      "Kids",
      "Petite",
    ]);
  });

  it("does not mutate its input", () => {
    const input = ["XL", "S"];
    sortSizes(input);
    expect(input).toEqual(["XL", "S"]);
  });
});
