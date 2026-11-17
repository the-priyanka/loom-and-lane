import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: {} }));

import { parseShopFilters, productOrderBy, productWhere } from "./catalog";

describe("parseShopFilters", () => {
  it("reads lists, prices in dollars, and sort", () => {
    expect(
      parseShopFilters({ category: "men", size: ["M", "L"], color: "Black", min: "20", max: "50", sort: "price-asc" }),
    ).toEqual({ category: "men", sizes: ["M", "L"], colors: ["Black"], minCents: 2000, maxCents: 5000, sort: "price-asc" });
  });

  it("drops junk values", () => {
    expect(parseShopFilters({ min: "abc", sort: "hack" })).toEqual({ sizes: [], colors: [], sort: "newest" });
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
  it("maps sort to Prisma order", () => {
    expect(productOrderBy("price-desc")).toEqual({ priceCents: "desc" });
    expect(productOrderBy("newest")).toEqual({ createdAt: "desc" });
  });
});
