"use server";
import type { CartDetail, CartLine, CartProblem } from "@/lib/cart-types";
import { loadVariants, validateCart } from "@/server/cart-check";

export async function getCartDetails(lines: CartLine[]): Promise<{ details: CartDetail[]; problems: CartProblem[] }> {
  if (lines.length === 0) return { details: [], problems: [] };
  const rows = await loadVariants(lines.map((l) => l.variantId));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const details: CartDetail[] = lines.flatMap((l) => {
    const r = byId.get(l.variantId);
    return r ? [{ variantId: r.id, productName: r.product.name, slug: r.product.slug, size: r.size, color: r.color, imageUrl: r.product.imageUrl, unitPriceCents: r.product.priceCents, stock: r.stock, quantity: l.quantity }] : [];
  });
  const check = await validateCart(lines, async () => rows);
  return { details, problems: check.ok ? [] : check.problems };
}
