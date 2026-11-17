"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine } from "@/lib/cart-types";

const KEY = "cart:v1";
const MAX_QTY = 20; // same cap the server enforces
const clamp = (n: number) => Math.min(MAX_QTY, n);
type Ctx = {
  lines: CartLine[]; count: number; open: boolean; setOpen(v: boolean): void;
  add(variantId: string, quantity: number): void; setQuantity(variantId: string, quantity: number): void;
  remove(variantId: string): void; clear(): void;
};
const CartContext = createContext<Ctx | null>(null);

function read(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((l) => typeof l?.variantId === "string" && l.variantId !== "" && Number.isInteger(l?.quantity) && l.quantity > 0)
      .slice(0, 50) // same line cap the server enforces
      .map((l) => ({ variantId: l.variantId, quantity: clamp(l.quantity) }));
  } catch { return []; }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => { setLines(read()); }, []);
  const save = useCallback((next: CartLine[]) => {
    setLines(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: cart lives in memory only */ }
  }, []);
  const value = useMemo<Ctx>(() => ({
    lines, open, setOpen,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    add: (variantId, quantity) => {
      const found = lines.find((l) => l.variantId === variantId);
      save(found ? lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(l.quantity + quantity) } : l)) : [...lines, { variantId, quantity: clamp(quantity) }]);
      setOpen(true);
    },
    setQuantity: (variantId, quantity) => save(quantity < 1 ? lines.filter((l) => l.variantId !== variantId) : lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(quantity) } : l))),
    remove: (variantId) => save(lines.filter((l) => l.variantId !== variantId)),
    clear: () => save([]),
  }), [lines, open, save]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Ctx {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
