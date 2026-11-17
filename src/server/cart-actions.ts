"use server";
import type { CartDetail, CartLine, CartProblem } from "@/lib/cart-types";
import { loadVariants, parseLines, validateCart } from "@/server/cart-check";
import { db } from "@/server/db";
import { orderTotals } from "@/lib/money";
import { makeOrderNumber } from "@/server/order-number";
import { getStripe } from "@/server/stripe";
import { checkoutUrlProblem, site } from "@/lib/site";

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

export async function startCheckout(lines: CartLine[]): Promise<{ url: string } | { problems: CartProblem[] } | { error: string }> {
  const check = await validateCart(lines, loadVariants);
  if (!check.ok) return { problems: check.problems };
  const { subtotalCents, totalCents } = orderTotals(check.lines);
  const urlProblem = checkoutUrlProblem(site.url, process.env.NODE_ENV);
  if (urlProblem) {
    console.error(`startCheckout refused: ${urlProblem}`);
    return { error: START_FAILED };
  }
  try {
    // Create the Stripe client first: a missing or non-test key must not leave an orphan PENDING order.
    const stripe = getStripe();
    let order: { id: string } | undefined;
    for (let attempt = 0; !order; attempt++) {
      try {
        order = await db.order.create({
          data: {
            number: makeOrderNumber(new Date(), Math.random), subtotalCents, totalCents,
            items: { create: check.lines.map((l) => ({ variantId: l.variantId, productName: l.productName, size: l.size, color: l.color, unitPriceCents: l.unitPriceCents, quantity: l.quantity })) },
          },
        });
      } catch (e) {
        // Unique order number clash: try again with a new random part.
        if (attempt < 3 && (e as { code?: string }).code === "P2002") continue;
        throw e;
      }
    }
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      // Card only. Stripe 23 (API "endive") removed payment_method_types from session create;
      // allowed_payment_method_types is its replacement and filters the offered methods down to card.
      allowed_payment_method_types: ["card"],
      client_reference_id: order.id,
      metadata: { orderId: order.id },
      line_items: check.lines.map((l) => ({
        quantity: l.quantity,
        price_data: { currency: "usd", unit_amount: l.unitPriceCents, product_data: { name: `${l.productName} (${l.color} / ${l.size})` } },
      })),
      shipping_address_collection: { allowed_countries: ["US", "CA", "GB", "AU", "IN"] },
      success_url: `${site.url}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site.url}/cart`,
    });
    await db.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    if (!session.url) return { error: START_FAILED };
    return { url: session.url };
  } catch (e) {
    console.error("startCheckout failed", e);
    return { error: START_FAILED };
  }
}
