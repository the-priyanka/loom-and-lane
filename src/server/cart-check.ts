import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import type { CartLine, CartProblem } from "@/lib/cart-types";

export type VariantRecord = {
  id: string; size: string; color: string; stock: number;
  product: { name: string; slug: string; priceCents: number; isActive: boolean; imageUrl: string | null };
};
export type PricedLine = { variantId: string; productName: string; size: string; color: string; unitPriceCents: number; quantity: number };

const linesSchema = z.array(z.object({ variantId: z.string().min(1), quantity: z.number().int().min(1).max(20) })).min(1).max(50);

const INVALID: CartProblem = { variantId: "", message: "Your cart is empty or has an invalid quantity.", maxQuantity: 0 };

/** Same rules as validateCart: 1..50 lines, integer quantity 1..20. Returns merged lines (duplicates summed). */
export function parseLines(lines: CartLine[]): { ok: true; lines: CartLine[] } | { ok: false; problems: CartProblem[] } {
  const parsed = linesSchema.safeParse(lines);
  if (!parsed.success) return { ok: false, problems: [INVALID] };
  const sums = new Map<string, number>();
  for (const l of parsed.data) sums.set(l.variantId, (sums.get(l.variantId) ?? 0) + l.quantity);
  return { ok: true, lines: [...sums].map(([variantId, quantity]) => ({ variantId, quantity })) };
}

export async function validateCart(
  lines: CartLine[],
  loadVariants: (ids: string[]) => Promise<VariantRecord[]>,
): Promise<{ ok: true; lines: PricedLine[] } | { ok: false; problems: CartProblem[] }> {
  const parsed = parseLines(lines);
  if (!parsed.ok) return parsed;

  const rows = await loadVariants(parsed.lines.map((l) => l.variantId));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const problems: CartProblem[] = [];
  const priced: PricedLine[] = [];

  for (const line of parsed.lines) {
    const row = byId.get(line.variantId);
    if (!row || !row.product.isActive) {
      problems.push({ variantId: line.variantId, message: "This item is no longer available.", maxQuantity: 0 });
      continue;
    }
    if (row.stock < line.quantity) {
      problems.push({
        variantId: line.variantId,
        message: row.stock === 0
          ? `${row.product.name} (${row.color} / ${row.size}): sold out.`
          : `${row.product.name} (${row.color} / ${row.size}): only ${row.stock} left.`,
        maxQuantity: row.stock,
      });
      continue;
    }
    priced.push({ variantId: row.id, productName: row.product.name, size: row.size, color: row.color, unitPriceCents: row.product.priceCents, quantity: line.quantity });
  }
  return problems.length ? { ok: false, problems } : { ok: true, lines: priced };
}

export async function loadVariants(ids: string[]): Promise<VariantRecord[]> {
  const rows = await db.variant.findMany({
    where: { id: { in: ids } },
    select: {
      id: true, size: true, color: true, stock: true,
      product: { select: { name: true, slug: true, priceCents: true, isActive: true, images: { orderBy: { position: "asc" }, take: 1, select: { url: true } } } },
    },
  });
  return rows.map((r) => ({
    id: r.id, size: r.size, color: r.color, stock: r.stock,
    product: { name: r.product.name, slug: r.product.slug, priceCents: r.product.priceCents, isActive: r.product.isActive, imageUrl: r.product.images[0]?.url ?? null },
  }));
}
