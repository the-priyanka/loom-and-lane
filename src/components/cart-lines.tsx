"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useCart } from "@/components/cart-provider";
import type { CartDetail, CartLine, CartProblem } from "@/lib/cart-types";
import { formatCents, lineTotalCents } from "@/lib/money";
import { getCartDetails } from "@/server/cart-actions";

type Loaded = { forLines: CartLine[] | null; details: CartDetail[]; problems: CartProblem[]; failed: boolean };

export function useCartDetails() {
  const { lines } = useCart();
  const [data, setData] = useState<Loaded>({ forLines: null, details: [], problems: [], failed: false });
  const [pending, start] = useTransition();
  // The lines of the newest request. An older answer that arrives late is thrown away.
  const latest = useRef<CartLine[] | null>(null);

  const load = useCallback((forLines: CartLine[]) => {
    latest.current = forLines;
    start(async () => {
      try {
        const r = await getCartDetails(forLines);
        if (latest.current === forLines) setData({ forLines, ...r, failed: false });
      } catch (e) {
        console.error("Could not load cart details", e);
        if (latest.current === forLines) setData({ forLines, details: [], problems: [], failed: true });
      }
    });
  }, []);

  useEffect(() => {
    latest.current = lines;
    if (lines.length > 0) load(lines);
  }, [lines, load]);
  const refresh = useCallback(() => { if (lines.length > 0) load(lines); }, [lines, load]);

  // An empty browser cart is empty right away; otherwise we are loading until the server answered for these lines.
  if (lines.length === 0) return { details: [], problems: [], pending: false, loading: false, failed: false, refresh };
  const current = data.forLines === lines;
  return {
    details: data.details,
    problems: data.problems,
    pending,
    failed: current && data.failed,
    loading: !current && data.details.length === 0 && data.problems.length === 0,
    refresh,
  };
}

type CartLinesProps = {
  details: CartDetail[]; problems: CartProblem[]; loading?: boolean;
  failed?: boolean; retrying?: boolean; onRetry?: () => void;
};

export function CartLines({ details, problems, loading = false, failed = false, retrying = false, onRetry }: CartLinesProps) {
  const { lines, setQuantity, remove, clear } = useCart();
  if (failed) {
    return (
      <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700">
        <p>Could not load your cart.</p>
        {onRetry && <button onClick={onRetry} disabled={retrying} className="mt-2 underline disabled:opacity-50">{retrying ? "Retrying..." : "Retry"}</button>}
      </div>
    );
  }
  const shown = new Set(details.map((d) => d.variantId));
  const orphans = problems.filter((p) => !shown.has(p.variantId));
  const banners = orphans.length > 0 && (
    <ul className="mb-4 space-y-2" role="alert">
      {orphans.map((p, i) => (
        <li key={`${p.variantId}-${i}`} className="flex items-center justify-between gap-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <span>{p.message}</span>
          {p.variantId
            ? <button onClick={() => remove(p.variantId)} className="underline">Remove</button>
            : <button onClick={() => clear()} className="underline">Clear cart</button>}
        </li>
      ))}
    </ul>
  );
  if (details.length === 0) {
    if (loading) return <p className="text-neutral-600">Loading cart...</p>;
    return <>{banners}{orphans.length === 0 && <p className="text-neutral-600">Your cart is empty.</p>}</>;
  }
  const problemFor = (id: string) => problems.find((p) => p.variantId === id);
  // +/- work from the quantity in the browser cart, which is always the newest one.
  const qtyOf = (d: CartDetail) => lines.find((l) => l.variantId === d.variantId)?.quantity ?? d.quantity;
  return (
    <>
    {banners}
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
              <button aria-label="Less" onClick={() => setQuantity(d.variantId, qtyOf(d) - 1)} className="h-7 w-7 rounded border">-</button>
              <span>{qtyOf(d)}</span>
              <button aria-label="More" disabled={qtyOf(d) >= d.stock} onClick={() => setQuantity(d.variantId, qtyOf(d) + 1)} className="h-7 w-7 rounded border disabled:opacity-40">+</button>
              <button onClick={() => remove(d.variantId)} className="ml-3 text-neutral-500 underline">Remove</button>
            </div>
            {problemFor(d.variantId) && <p className="mt-1 text-red-700">{problemFor(d.variantId)!.message}</p>}
          </div>
          <p className="text-sm font-medium">{formatCents(lineTotalCents(d.unitPriceCents, d.quantity))}</p>
        </li>
      ))}
    </ul>
    </>
  );
}
