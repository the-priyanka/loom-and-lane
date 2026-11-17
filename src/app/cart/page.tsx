"use client";
import { CheckoutButton } from "@/components/checkout-button";
import { CartLines, useCartDetails } from "@/components/cart-lines";
import { formatCents, orderTotals } from "@/lib/money";

export default function CartPage() {
  const { details, problems, loading } = useCartDetails();
  const { subtotalCents } = orderTotals(details);
  return (
    <div className="grid gap-10 md:grid-cols-[1fr_320px]">
      <div>
        <h1 className="mb-6 text-3xl font-bold">Cart</h1>
        <CartLines details={details} problems={problems} loading={loading} />
      </div>
      {details.length > 0 && (
        <aside className="h-fit rounded-lg border border-neutral-200 p-6">
          <p className="flex justify-between font-semibold"><span>Subtotal</span><span>{formatCents(subtotalCents)}</span></p>
          <p className="mt-1 text-sm text-neutral-600">Shipping is free in this demo.</p>
          <div className="mt-6"><CheckoutButton disabled={problems.length > 0} /></div>
        </aside>
      )}
    </div>
  );
}
