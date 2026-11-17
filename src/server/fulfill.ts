import "server-only";
import { db } from "@/server/db";

export type PaidInfo = {
  email: string | null; name: string | null;
  address: { line1: string | null; line2: string | null; city: string | null; state: string | null; postalCode: string | null; country: string | null };
};
type Status = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type FulfilStore = {
  findOrderBySession(sessionId: string): Promise<{ id: string; status: Status; items: { variantId: string; quantity: number }[] } | null>;
  markPaid(orderId: string, info: PaidInfo, paidAt: Date): Promise<void>;
  decrementStock(variantId: string, quantity: number): Promise<boolean>;
  flagNeedsAttention(orderId: string): Promise<void>;
};
export type FulfilResult = "paid" | "paid-needs-attention" | "already-done" | "not-found";

export async function fulfilOrder(sessionId: string, info: PaidInfo, store: FulfilStore, now: Date): Promise<FulfilResult> {
  const order = await store.findOrderBySession(sessionId);
  if (!order) return "not-found";
  if (order.status !== "PENDING") return "already-done";
  await store.markPaid(order.id, info, now);
  let short = false;
  for (const item of order.items) {
    if (!(await store.decrementStock(item.variantId, item.quantity))) short = true;
  }
  if (short) await store.flagNeedsAttention(order.id);
  return short ? "paid-needs-attention" : "paid";
}

export function runFulfilment(sessionId: string, info: PaidInfo): Promise<FulfilResult> {
  return db.$transaction(async (tx) => {
    const store: FulfilStore = {
      findOrderBySession: (id) => tx.order.findUnique({ where: { stripeSessionId: id }, select: { id: true, status: true, items: { select: { variantId: true, quantity: true } } } }),
      markPaid: async (orderId, i, paidAt) => {
        await tx.order.update({
          where: { id: orderId },
          data: { status: "PAID", paidAt, email: i.email, name: i.name, addressLine1: i.address.line1, addressLine2: i.address.line2, city: i.address.city, state: i.address.state, postalCode: i.address.postalCode, country: i.address.country },
        });
      },
      decrementStock: async (variantId, quantity) => {
        const r = await tx.variant.updateMany({ where: { id: variantId, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
        return r.count === 1;
      },
      flagNeedsAttention: async (orderId) => { await tx.order.update({ where: { id: orderId }, data: { needsAttention: true } }); },
    };
    return fulfilOrder(sessionId, info, store, new Date());
  });
}
