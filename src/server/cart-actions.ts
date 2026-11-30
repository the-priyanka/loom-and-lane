"use server";
import type { CartDetail, CartLine, CartProblem } from "@/lib/cart-types";
import { loadVariants, parseLines, validateCart } from "@/server/cart-check";
import { db } from "@/server/db";
import { orderTotals } from "@/lib/money";
import { makeOrderNumber } from "@/server/order-number";
import { STORE_CURRENCY } from "@/server/payment-check";
import { createRazorpayOrder, getRazorpayKeys } from "@/server/razorpay";

const START_FAILED = "Payment could not start, please try again.";

export async function getCartDetails(lines: CartLine[]): Promise<{ details: CartDetail[]; problems: CartProblem[] }> {
  // The body comes from the browser, so it may not even be an array: check the shape before reading it.
  if (Array.isArray(lines) && lines.length === 0) return { details: [], problems: [] };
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

export type CheckoutStart = {
  razorpay: { keyId: string; orderId: string; amount: number; currency: string; orderNumber: string };
};

export async function startCheckout(lines: CartLine[]): Promise<CheckoutStart | { problems: CartProblem[] } | { error: string }> {
  const check = await validateCart(lines, loadVariants);
  if (!check.ok) return { problems: check.problems };
  const { subtotalCents, totalCents } = orderTotals(check.lines);
  try {
    // Read the keys first: a missing or live key must not leave an orphan PENDING order.
    const keys = getRazorpayKeys();
    let order: { id: string; number: string } | undefined;
    for (let attempt = 0; !order; attempt++) {
      try {
        order = await db.order.create({
          data: {
            number: makeOrderNumber(new Date(), Math.random), subtotalCents, totalCents,
            items: { create: check.lines.map((l) => ({ variantId: l.variantId, productName: l.productName, size: l.size, color: l.color, unitPriceCents: l.unitPriceCents, quantity: l.quantity })) },
          },
          select: { id: true, number: true },
        });
      } catch (e) {
        // Unique order number clash: try again with a new random part.
        if (attempt < 3 && (e as { code?: string }).code === "P2002") continue;
        throw e;
      }
    }
    // Amount comes from our database prices, never from the browser. USD amounts are in cents.
    const rp = await createRazorpayOrder(keys, { amount: totalCents, currency: STORE_CURRENCY, receipt: order.number, notes: { orderId: order.id } });
    await db.order.update({ where: { id: order.id }, data: { paymentOrderId: rp.id } });
    return { razorpay: { keyId: keys.keyId, orderId: rp.id, amount: rp.amount, currency: rp.currency, orderNumber: order.number } };
  } catch (e) {
    console.error("startCheckout failed", e);
    return { error: START_FAILED };
  }
}
