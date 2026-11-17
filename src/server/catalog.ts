import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

export type ShopSort = "newest" | "price-asc" | "price-desc";

export type ShopFilters = {
  category?: string;
  sizes: string[];
  colors: string[];
  minCents?: number;
  maxCents?: number;
  sort: ShopSort;
};

type SearchParams = Record<string, string | string[] | undefined>;

const asList = (v: string | string[] | undefined) =>
  (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean);

const asOne = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// "20" -> 2000. Anything that is not a non-negative number is ignored.
function dollarsToCents(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
}

export function parseShopFilters(sp: SearchParams): ShopFilters {
  const sort = asOne(sp.sort);
  const filters: ShopFilters = {
    sizes: asList(sp.size),
    colors: asList(sp.color),
    sort: sort === "price-asc" || sort === "price-desc" ? sort : "newest",
  };

  const category = asOne(sp.category);
  if (category) filters.category = category;

  const minCents = dollarsToCents(asOne(sp.min));
  const maxCents = dollarsToCents(asOne(sp.max));
  if (minCents !== undefined) filters.minCents = minCents;
  if (maxCents !== undefined) filters.maxCents = maxCents;

  return filters;
}

export function productWhere(f: ShopFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };

  if (f.category) where.category = { slug: f.category };

  if (f.minCents !== undefined || f.maxCents !== undefined) {
    where.priceCents = {
      ...(f.minCents !== undefined ? { gte: f.minCents } : {}),
      ...(f.maxCents !== undefined ? { lte: f.maxCents } : {}),
    };
  }

  // One variant has to match the size and the color together, so "M" + "Black"
  // does not match a product that has M in White and Black in S.
  if (f.sizes.length || f.colors.length) {
    where.variants = {
      some: {
        ...(f.sizes.length ? { size: { in: f.sizes } } : {}),
        ...(f.colors.length ? { color: { in: f.colors } } : {}),
      },
    };
  }

  return where;
}

export function productOrderBy(sort: ShopSort): Prisma.ProductOrderByWithRelationInput {
  if (sort === "price-asc") return { priceCents: "asc" };
  if (sort === "price-desc") return { priceCents: "desc" };
  return { createdAt: "desc" };
}

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  priceCents: true,
  category: { select: { name: true, slug: true } },
  images: { orderBy: { position: "asc" }, take: 1, select: { url: true, alt: true } },
  variants: { select: { size: true, color: true, stock: true } },
} satisfies Prisma.ProductSelect;

export function getShopProducts(f: ShopFilters) {
  return db.product.findMany({
    where: productWhere(f),
    orderBy: productOrderBy(f.sort),
    select: cardSelect,
  });
}

export function getNewArrivals(limit: number) {
  return db.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: cardSelect,
  });
}

export async function getFilterOptions() {
  const [categories, variants] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" }, select: { name: true, slug: true } }),
    db.variant.findMany({
      where: { product: { isActive: true } },
      select: { size: true, color: true },
    }),
  ]);
  const unique = (xs: string[]) => [...new Set(xs)].sort();
  return {
    categories,
    sizes: unique(variants.map((v) => v.size)),
    colors: unique(variants.map((v) => v.color)),
  };
}

export function getProductBySlug(slug: string) {
  return db.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: true,
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: [{ color: "asc" }, { size: "asc" }] },
    },
  });
}
