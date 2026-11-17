import { Suspense } from "react";
import Link from "next/link";
import { ClearCart } from "@/components/clear-cart";
import { PaymentRefresher } from "@/components/payment-refresher";
import { formatCents, lineTotalCents } from "@/lib/money";
import { db } from "@/server/db";

export const metadata = { title: "Order", robots: { index: false } };

async function OrderView({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  if (!session_id) return <p>No order found.</p>;
  const order = await db.order.findUnique({ where: { stripeSessionId: session_id }, include: { items: true } });
  if (!order) return <p>No order found.</p>;
  if (order.status === "PENDING") return <PaymentRefresher />;
  return (
    <div>
      <ClearCart />
      <h1 className="text-3xl font-bold">Thank you!</h1>
      <p className="mt-2 text-neutral-700">Payment received. Order <strong>{order.number}</strong>.</p>
      <ul className="mt-6 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between p-4 text-sm">
            <span>{i.productName} ({i.color} / {i.size}) x {i.quantity}</span>
            <span>{formatCents(lineTotalCents(i.unitPriceCents, i.quantity))}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-right font-semibold">Total {formatCents(order.totalCents)}</p>
      <Link href="/shop" className="mt-8 inline-block underline">Keep shopping</Link>
    </div>
  );
}

export default function SuccessPage(props: { searchParams: Promise<{ session_id?: string }> }) {
  return <Suspense fallback={<p>Loading...</p>}><OrderView searchParams={props.searchParams} /></Suspense>;
}
