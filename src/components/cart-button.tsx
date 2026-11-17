"use client";
import { useCart } from "@/components/cart-provider";

export function CartButton() {
  const { count, setOpen } = useCart();
  return <button onClick={() => setOpen(true)} className="rounded-md border border-neutral-300 px-3 py-1 text-sm">Cart ({count})</button>;
}
