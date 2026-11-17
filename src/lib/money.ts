const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}

export function lineTotalCents(unitPriceCents: number, quantity: number): number {
  if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) throw new Error("Price must be whole cents");
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Quantity must be 1 or more");
  return unitPriceCents * quantity;
}

export function orderTotals(lines: { unitPriceCents: number; quantity: number }[]) {
  const subtotalCents = lines.reduce((sum, l) => sum + lineTotalCents(l.unitPriceCents, l.quantity), 0);
  return { subtotalCents, totalCents: subtotalCents };
}
