"use client";
import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import { CartLines, useCartDetails } from "@/components/cart-lines";
import { formatCents, orderTotals } from "@/lib/money";

export function CartDrawer() {
  const { open, setOpen } = useCart();
  const { details, problems } = useCartDetails();
  if (!open) return null;
  const { subtotalCents } = orderTotals(details);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setOpen(false)}>
      <aside role="dialog" aria-label="Cart" className="flex h-full w-full max-w-md flex-col bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Your cart</h2>
          <button onClick={() => setOpen(false)} aria-label="Close cart">Close</button>
        </div>
        <div className="mt-4 flex-1 overflow-y-auto"><CartLines details={details} problems={problems} /></div>
        {details.length > 0 && (
          <div className="border-t border-neutral-200 pt-4">
            <p className="flex justify-between font-semibold"><span>Subtotal</span><span>{formatCents(subtotalCents)}</span></p>
            <Link href="/cart" onClick={() => setOpen(false)} className="mt-4 block rounded-md bg-neutral-900 py-3 text-center font-semibold text-white">View cart and check out</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
