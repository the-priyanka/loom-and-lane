import "server-only";
import { db } from "@/server/db";

export type PaidInfo = {
  paymentId: string | null; email: string | null; phone: string | null; name: string | null;
  address: { line1: string | null; line2: string | null; city: string | null; state: string | null; postalCode: string | null; country: string | null };
};
type Status = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type FulfilStore = {
  findOrderByPaymentOrder(paymentOrderId: string): Promise<{ id: string; status: Status; items: { variantId: string; quantity: number }[] } | null>;
  markPaid(orderId: string, info: PaidInfo, paidAt: Date): Promise<boolean>;
  decrementStock(variantId: string, quantity: number): Promise<boolean>;
  flagNeedsAttention(orderId: string): Promise<void>;
};
export type FulfilResult = "paid" | "paid-needs-attention" | "already-done" | "not-found";

export async function fulfilOrder(paymentOrderId: string, info: PaidInfo, store: FulfilStore, now: Date): Promise<FulfilResult> {
  const order = await store.findOrderByPaymentOrder(paymentOrderId);
  if (!order) return "not-found";
  if (order.status !== "PENDING") return "already-done";
  // markPaid only succeeds for the one caller that flips PENDING to PAID, so a concurrent duplicate stops here
  if (!(await store.markPaid(order.id, info, now))) return "already-done";
  let short = false;
  // fixed order (by variantId) so two concurrent orders never lock rows in opposite order
  const items = [...order.items].sort((a, b) => (a.variantId < b.variantId ? -1 : a.variantId > b.variantId ? 1 : 0));
  for (const item of items) {
    if (!(await store.decrementStock(item.variantId, item.quantity))) short = true;
  }
  if (short) await store.flagNeedsAttention(order.id);
  return short ? "paid-needs-attention" : "paid";
}

export function runFulfilment(paymentOrderId: string, info: PaidInfo): Promise<FulfilResult> {
  return db.$transaction(async (tx) => {
    const store: FulfilStore = {
      findOrderByPaymentOrder: (id) => tx.order.findUnique({ where: { paymentOrderId: id }, select: { id: true, status: true, items: { select: { variantId: true, quantity: true } } } }),
      markPaid: async (orderId, i, paidAt) => {
        const r = await tx.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "PAID", paidAt, paymentId: i.paymentId, email: i.email, phone: i.phone, name: i.name, addressLine1: i.address.line1, addressLine2: i.address.line2, city: i.address.city, state: i.address.state, postalCode: i.address.postalCode, country: i.address.country },
        });
        return r.count === 1;
      },
      decrementStock: async (variantId, quantity) => {
        const r = await tx.variant.updateMany({ where: { id: variantId, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
        return r.count === 1;
      },
      flagNeedsAttention: async (orderId) => { await tx.order.update({ where: { id: orderId }, data: { needsAttention: true } }); },
    };
    return fulfilOrder(paymentOrderId, info, store, new Date());
  });
}
