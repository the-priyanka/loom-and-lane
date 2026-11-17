// Demo stock, shared by prisma/seed.ts and the daily reset route (/api/cron/reset-stock),
// so a reset puts the shop back exactly where a fresh seed leaves it.

/** Fixed pattern so the demo always has a few low-stock and sold-out variants. */
export const DEMO_STOCK_PATTERN = [12, 5, 2, 0, 8, 1] as const;

/** Gives every SKU its demo stock: SKUs are sorted, then the pattern repeats over them. */
export function demoStockBySku(skus: string[]): Map<string, number> {
  const sorted = [...skus].sort();
  return new Map(sorted.map((sku, i) => [sku, DEMO_STOCK_PATTERN[i % DEMO_STOCK_PATTERN.length]]));
}

/** Same plan grouped by stock value, so the reset is one update per value instead of one per variant. */
export function stockGroups(plan: Map<string, number>): { stock: number; skus: string[] }[] {
  const groups = new Map<number, string[]>();
  for (const [sku, stock] of plan) groups.set(stock, [...(groups.get(stock) ?? []), sku]);
  return [...groups].map(([stock, skus]) => ({ stock, skus }));
}
