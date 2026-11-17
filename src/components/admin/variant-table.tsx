"use client";
import { useState, useTransition } from "react";
import { addVariant, setVariantStock } from "@/server/admin-actions";

type V = { id: string; size: string; color: string; stock: number; sku: string };

export function VariantTable({ productId, variants }: { productId: string; variants: V[] }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="text-sm">
      <table className="w-full text-left">
        <thead><tr className="border-b"><th className="py-2">Color</th><th>Size</th><th>SKU</th><th>Stock</th></tr></thead>
        <tbody>
          {variants.map((v) => (
            <tr key={v.id} className="border-b">
              <td className="py-2">{v.color}</td><td>{v.size}</td><td className="text-neutral-500">{v.sku}</td>
              <td>
                <input type="number" min={0} max={9999} defaultValue={v.stock} disabled={pending} aria-label={`Stock for ${v.color} ${v.size}`} className="w-20 rounded border border-neutral-300 p-1"
                  onBlur={(e) => {
                    const raw = e.currentTarget.value.trim();
                    if (raw === "") { e.currentTarget.value = String(v.stock); return; } // empty is not 0
                    const n = Number(raw);
                    if (n === v.stock) return;
                    start(async () => {
                      try { await setVariantStock(v.id, n); setMsg(null); } catch { setMsg("Stock must be a whole number from 0 to 9999."); }
                    });
                  }} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="mt-4 flex gap-2" action={(fd) => start(async () => {
        const rawStock = String(fd.get("stock") ?? "").trim();
        if (rawStock === "") { setMsg("Enter a stock number (0 to 9999)."); return; }
        try {
          setMsg(await addVariant(productId, String(fd.get("size")), String(fd.get("color")), Number(rawStock)));
        } catch { setMsg("Could not add the variant. Please try again."); }
      })}>
        <input name="color" placeholder="Color" required className="rounded border border-neutral-300 p-1" />
        <input name="size" placeholder="Size" required className="w-20 rounded border border-neutral-300 p-1" />
        <input name="stock" type="number" min={0} max={9999} defaultValue={0} className="w-20 rounded border border-neutral-300 p-1" />
        <button disabled={pending} className="rounded border px-3">Add variant</button>
      </form>
      {msg && <p className="mt-2 text-red-700">{msg}</p>}
    </div>
  );
}
