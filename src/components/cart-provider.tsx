"use client";
import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import type { CartLine } from "@/lib/cart-types";
import { addLine, createCartStore, removeLine, setLineQuantity } from "@/lib/cart-store";

type Ctx = {
  lines: CartLine[]; count: number; open: boolean; setOpen(v: boolean): void;
  add(variantId: string, quantity: number): void; setQuantity(variantId: string, quantity: number): void;
  remove(variantId: string): void; clear(): void;
};
const CartContext = createContext<Ctx | null>(null);

// One store per browser tab, outside React. The server (and the first hydration pass) sees an empty cart.
const store = createCartStore(() => (typeof window === "undefined" ? undefined : window.localStorage));

export function CartProvider({ children }: { children: React.ReactNode }) {
  const lines = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const [open, setOpen] = useState(false);
  const value = useMemo<Ctx>(() => ({
    lines, open, setOpen,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    // Each change starts from the stored cart, so two quick clicks never overwrite each other.
    add: (variantId, quantity) => {
      store.update((current) => addLine(current, variantId, quantity));
      setOpen(true);
    },
    setQuantity: (variantId, quantity) => store.update((current) => setLineQuantity(current, variantId, quantity)),
    remove: (variantId) => store.update((current) => removeLine(current, variantId)),
    clear: () => store.update(() => []),
  }), [lines, open]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Ctx {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
