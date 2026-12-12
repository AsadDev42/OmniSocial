// Money helpers. Amounts are plain decimal numbers in the product/order
// currency across the whole codebase (for example 1500 means 1500.00 PKR).
// All arithmetic funnels through roundMoney so totals never carry float dust.

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/** "PKR 1500" for whole amounts, "PKR 1500.50" when there are cents. */
export function formatMoney(amount: number, currency: string): string {
  const rounded = roundMoney(amount);
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return currency ? `${currency} ${text}` : text;
}
