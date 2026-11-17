import { Suspense } from "react";
import Link from "next/link";
import { formatCents } from "@/lib/money";
import { db } from "@/server/db";
import { verifyAdmin } from "@/server/admin-session";

async function List({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await verifyAdmin();
  const { filter } = await searchParams;
  const where = filter === "attention" ? { needsAttention: true } : filter === "pending" ? { status: "PENDING" as const } : { status: { not: "PENDING" as const } };
  const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <table className="w-full text-left text-sm">
      <thead><tr className="border-b"><th className="py-2">Order</th><th>Date</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id} className="border-b">
            <td className="py-2"><Link href={`/admin/orders/${o.id}`} className="underline">{o.number}</Link>{o.needsAttention && <span className="ml-2 rounded bg-red-100 px-1 text-red-800">Needs attention</span>}</td>
            <td>{o.createdAt.toISOString().slice(0, 10)}</td>
            <td>{o.email ?? "-"}</td>
            <td>{formatCents(o.totalCents)}</td>
            <td>{o.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Orders(props: { searchParams: Promise<{ filter?: string }> }) {
  return (
    <>
      <div className="mb-6 flex items-center gap-4">
        <h1 className="text-2xl font-bold">Orders</h1>
        <Link href="/admin/orders" className="text-sm underline">Paid and later</Link>
        <Link href="/admin/orders?filter=attention" className="text-sm underline">Needs attention</Link>
        <Link href="/admin/orders?filter=pending" className="text-sm underline">Unpaid</Link>
      </div>
      <Suspense fallback={<p>Loading...</p>}><List searchParams={props.searchParams} /></Suspense>
    </>
  );
}
