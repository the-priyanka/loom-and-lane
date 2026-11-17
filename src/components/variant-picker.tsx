"use client";
import { useMemo, useState } from "react";

type V = { id: string; size: string; color: string; stock: number };

export function VariantPicker({ variants, onAdd }: { variants: V[]; onAdd: (variantId: string, quantity: number) => void }) {
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color))], [variants]);
  const [color, setColor] = useState(colors[0]);
  const sizes = variants.filter((v) => v.color === color);
  const [size, setSize] = useState<string | undefined>(sizes.find((v) => v.stock > 0)?.size);
  const chosen = sizes.find((v) => v.size === size);
  const [added, setAdded] = useState(false);

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold">Color: {color}</p>
        <div className="flex gap-2">
          {colors.map((c) => (
            <button key={c} onClick={() => { setColor(c); setSize(undefined); setAdded(false); }} className={`rounded border px-3 py-1 text-sm ${c === color ? "border-neutral-900" : "border-neutral-300"}`}>{c}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Size</p>
        <div className="flex flex-wrap gap-2">
          {sizes.map((v) => (
            <button key={v.id} disabled={v.stock === 0} onClick={() => { setSize(v.size); setAdded(false); }} className={`min-w-12 rounded border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:text-neutral-300 disabled:line-through ${v.size === size ? "border-neutral-900" : "border-neutral-300"}`}>{v.size}</button>
          ))}
        </div>
        {chosen && chosen.stock > 0 && chosen.stock <= 3 && <p className="mt-2 text-sm text-orange-700">Only {chosen.stock} left</p>}
      </div>
      <button
        disabled={!chosen || chosen.stock === 0}
        onClick={() => { if (chosen) { onAdd(chosen.id, 1); setAdded(true); } }}
        className="w-full rounded-md bg-neutral-900 py-3 font-semibold text-white disabled:bg-neutral-300"
      >
        {!chosen ? "Choose a size" : added ? "Added to cart" : "Add to cart"}
      </button>
    </div>
  );
}
