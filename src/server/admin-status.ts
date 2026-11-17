export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
const FLOW: Partial<Record<OrderStatus, OrderStatus>> = { PAID: "SHIPPED", SHIPPED: "DELIVERED" };
export function nextStatus(current: OrderStatus): OrderStatus | null {
  return FLOW[current] ?? null;
}
