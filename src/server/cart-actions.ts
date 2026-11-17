"use server";
import type { CartDetail, CartLine, CartProblem } from "@/lib/cart-types";
import { loadVariants, parseLines, validateCart } from "@/server/cart-check";

export async function getCartDetails(lines: CartLine[]): Promise<{ details: CartDetail[]; problems: CartProblem[] }> {
  if (lines.length === 0) return { details: [], problems: [] };
  const parsed = parseLines(lines);
  if (!parsed.ok) return { details: [], problems: parsed.problems };
  const rows = await loadVariants(parsed.lines.map((l) => l.variantId));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const details: CartDetail[] = parsed.lines.flatMap((l) => {
    const r = byId.get(l.variantId);
    if (!r || !r.product.isActive) return [];
    return [{ variantId: r.id, productName: r.product.name, slug: r.product.slug, size: r.size, color: r.color, imageUrl: r.product.imageUrl, unitPriceCents: r.product.priceCents, stock: r.stock, quantity: l.quantity }];
  });
  const check = await validateCart(parsed.lines, async () => rows);
  return { details, problems: check.ok ? [] : check.problems };
}
