import type { CartLine } from "@/lib/cart-types";

export const CART_KEY = "cart:v1";
const MAX_QTY = 20; // same cap the server enforces
const MAX_LINES = 50; // same line cap the server enforces
const EMPTY: CartLine[] = [];
const clamp = (n: number) => Math.min(MAX_QTY, n);

/** Turns the stored string into clean cart lines. Bad data gives an empty cart, never an error. */
export function parseCart(raw: string | null): CartLine[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    return data
      .filter((l) => typeof l?.variantId === "string" && l.variantId !== "" && Number.isInteger(l?.quantity) && l.quantity > 0)
      .slice(0, MAX_LINES)
      .map((l) => ({ variantId: l.variantId, quantity: clamp(l.quantity) }));
  } catch { return EMPTY; }
}

export function addLine(lines: CartLine[], variantId: string, quantity: number): CartLine[] {
  const found = lines.find((l) => l.variantId === variantId);
  if (found) return lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(l.quantity + quantity) } : l));
  return [...lines, { variantId, quantity: clamp(quantity) }].slice(0, MAX_LINES);
}

export function setLineQuantity(lines: CartLine[], variantId: string, quantity: number): CartLine[] {
  if (quantity < 1) return removeLine(lines, variantId);
  return lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(quantity) } : l));
}

export function removeLine(lines: CartLine[], variantId: string): CartLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/**
 * A tiny external store for useSyncExternalStore. The parsed cart is cached by the raw
 * string, so getSnapshot returns the same array until the stored text really changes.
 * If storage is blocked (private mode), the cart lives in memory for this tab.
 */
export function createCartStore(getStorage: () => Storage | undefined) {
  const listeners = new Set<() => void>();
  let inMemory = false;
  let memoryRaw: string | null = null;
  let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY };

  const readRaw = (): string | null => {
    if (inMemory) return memoryRaw;
    try { return getStorage()?.getItem(CART_KEY) ?? null; } catch { inMemory = true; return memoryRaw; }
  };
  const getSnapshot = (): CartLine[] => {
    const raw = readRaw();
    if (raw !== cache.raw) cache = { raw, lines: parseCart(raw) };
    return cache.lines;
  };
  const notify = () => listeners.forEach((l) => l());

  return {
    getSnapshot,
    getServerSnapshot: (): CartLine[] => EMPTY,
    subscribe(listener: () => void) {
      listeners.add(listener);
      // Another tab changed the cart: re-read it here too.
      const onStorage = (e: StorageEvent) => { if (e.key === CART_KEY || e.key === null) listener(); };
      if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
      };
    },
    /** Computes the next cart from the current stored one (not from a value captured at render). */
    update(change: (lines: CartLine[]) => CartLine[]) {
      const raw = JSON.stringify(change(getSnapshot()));
      memoryRaw = raw;
      if (!inMemory) {
        try { getStorage()?.setItem(CART_KEY, raw); } catch { inMemory = true; }
      }
      notify();
    },
  };
}
