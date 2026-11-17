import { Suspense } from "react";
import { formatCents } from "@/lib/money";
import { db } from "@/server/db";
import { verifyAdmin } from "@/server/admin-session";

async function Stats() {
  await verifyAdmin();
  const paidStatuses = ["PAID", "SHIPPED", "DELIVERED"] as const;
  const [count, revenue, attention, lowStock] = await Promise.all([
    db.order.count({ where: { status: { in: [...paidStatuses] } } }),
    db.order.aggregate({ where: { status: { in: [...paidStatuses] } }, _sum: { totalCents: true } }),
    db.order.count({ where: { needsAttention: true } }),
    db.variant.count({ where: { stock: { lte: 2 }, product: { isActive: true } } }),
  ]);
  const cards = [
    ["Paid orders", String(count)],
    ["Revenue", formatCents(revenue._sum.totalCents ?? 0)],
    ["Need attention", String(attention)],
    ["Low-stock variants", String(lowStock)],
  ];
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {cards.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-neutral-200 p-4">
          <p className="text-sm text-neutral-600">{label}</p>
          <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  return <><h1 className="mb-6 text-2xl font-bold">Dashboard</h1><Suspense fallback={<p>Loading...</p>}><Stats /></Suspense></>;
}
