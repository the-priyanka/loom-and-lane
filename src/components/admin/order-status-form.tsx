import { advanceOrderStatus } from "@/server/admin-actions";
import { nextStatus, type OrderStatus } from "@/server/admin-status";

export function OrderStatusForm({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const next = nextStatus(status);
  if (!next) return null;
  return (
    <form action={advanceOrderStatus.bind(null, orderId)}>
      <button className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white">Mark as {next.toLowerCase()}</button>
    </form>
  );
}
