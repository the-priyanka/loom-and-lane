"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useCart } from "@/components/cart-provider";
import type { CartDetail, CartProblem } from "@/lib/cart-types";
import { formatCents, lineTotalCents } from "@/lib/money";
import { getCartDetails } from "@/server/cart-actions";

export function useCartDetails() {
  const { lines } = useCart();
  const [data, setData] = useState<{ details: CartDetail[]; problems: CartProblem[] }>({ details: [], problems: [] });
  const [pending, start] = useTransition();
  useEffect(() => { start(async () => setData(await getCartDetails(lines))); }, [lines]);
  return { ...data, pending };
}

export function CartLines({ details, problems }: { details: CartDetail[]; problems: CartProblem[] }) {
  const { setQuantity, remove } = useCart();
  if (details.length === 0) return <p className="text-neutral-600">Your cart is empty.</p>;
  const problemFor = (id: string) => problems.find((p) => p.variantId === id);
  return (
    <ul className="divide-y divide-neutral-200">
      {details.map((d) => (
        <li key={d.variantId} className="flex gap-4 py-4">
          <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded bg-neutral-100">
            {d.imageUrl && <Image src={d.imageUrl} alt={d.productName} fill sizes="80px" className="object-cover" />}
          </div>
          <div className="flex-1 text-sm">
            <Link href={`/product/${d.slug}`} className="font-medium">{d.productName}</Link>
            <p className="text-neutral-600">{d.color} / {d.size}</p>
            <div className="mt-2 flex items-center gap-2">
              <button aria-label="Less" onClick={() => setQuantity(d.variantId, d.quantity - 1)} className="h-7 w-7 rounded border">-</button>
              <span>{d.quantity}</span>
              <button aria-label="More" disabled={d.quantity >= d.stock} onClick={() => setQuantity(d.variantId, d.quantity + 1)} className="h-7 w-7 rounded border disabled:opacity-40">+</button>
              <button onClick={() => remove(d.variantId)} className="ml-3 text-neutral-500 underline">Remove</button>
            </div>
            {problemFor(d.variantId) && <p className="mt-1 text-red-700">{problemFor(d.variantId)!.message}</p>}
          </div>
          <p className="text-sm font-medium">{formatCents(lineTotalCents(d.unitPriceCents, d.quantity))}</p>
        </li>
      ))}
    </ul>
  );
}
