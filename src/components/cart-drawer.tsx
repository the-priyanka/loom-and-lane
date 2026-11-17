"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart } from "@/components/cart-provider";
import { CartLines, useCartDetails } from "@/components/cart-lines";
import { formatCents, orderTotals } from "@/lib/money";

export function CartDrawer() {
  const { open, setOpen } = useCart();
  const { details, problems, loading, failed, pending, refresh } = useCartDetails();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open, setOpen]);

  if (!open) return null;
  const { subtotalCents } = orderTotals(details);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setOpen(false)}>
      <aside role="dialog" aria-modal="true" aria-label="Cart" className="flex h-full w-full max-w-md flex-col bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Your cart</h2>
          <button ref={closeRef} onClick={() => setOpen(false)} aria-label="Close cart">Close</button>
        </div>
        <div className="mt-4 flex-1 overflow-y-auto"><CartLines details={details} problems={problems} loading={loading} failed={failed} retrying={pending} onRetry={refresh} /></div>
        {details.length > 0 && !failed && (
          <div className="border-t border-neutral-200 pt-4">
            <p className="flex justify-between font-semibold"><span>Subtotal</span><span>{formatCents(subtotalCents)}</span></p>
            <Link href="/cart" onClick={() => setOpen(false)} className="mt-4 block rounded-md bg-neutral-900 py-3 text-center font-semibold text-white">View cart and check out</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
