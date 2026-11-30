import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { formatCents, lineTotalCents } from "@/lib/money";
import { db } from "@/server/db";
import { verifyAdmin } from "@/server/admin-session";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await verifyAdmin();
  const { id } = await params;
  const o = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!o) notFound();
  return (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Order {o.number}</h1>
        <OrderStatusForm orderId={o.id} status={o.status} />
      </div>
      <p>Status: <strong>{o.status}</strong>{o.paidAt && ` (paid ${o.paidAt.toISOString().slice(0, 16).replace("T", " ")} UTC)`}</p>
      {o.needsAttention && <p className="rounded bg-red-50 p-3 text-red-800">Stock ran out for at least one item after payment. Refund that item from the Razorpay dashboard (test mode).</p>}
      <div>
        <p className="font-semibold">Buyer</p>
        {o.addressLine1 && <p>{o.name}<br />{o.addressLine1}{o.addressLine2 && <>, {o.addressLine2}</>}<br />{o.city} {o.state} {o.postalCode}<br />{o.country}</p>}
        <p className="mt-1 text-neutral-600">{o.email}{o.phone && <> · {o.phone}</>}</p>
        {o.paymentId && <p className="mt-1 text-neutral-500">Razorpay payment {o.paymentId}</p>}
      </div>
      <ul className="divide-y rounded-lg border">
        {o.items.map((i) => (
          <li key={i.id} className="flex justify-between p-3"><span>{i.productName} ({i.color} / {i.size}) x {i.quantity}</span><span>{formatCents(lineTotalCents(i.unitPriceCents, i.quantity))}</span></li>
        ))}
      </ul>
      <p className="text-right font-semibold">Total {formatCents(o.totalCents)}</p>
    </div>
  );
}

export default function OrderDetail(props: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p>Loading...</p>}><Detail params={props.params} /></Suspense>;
}
