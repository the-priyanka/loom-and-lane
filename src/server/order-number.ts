export function makeOrderNumber(now: Date, random: () => number): string {
  const yymmdd = now.toISOString().slice(2, 10).replace(/-/g, "");
  const n = Math.floor(random() * 10000).toString().padStart(4, "0");
  return `LL-${yymmdd}-${n}`;
}
