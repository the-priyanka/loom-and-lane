import { demoStockBySku, stockGroups } from "@/lib/demo-stock";
import { isCronAuthorized } from "@/server/cron-auth";
import { db } from "@/server/db";

// Vercel Cron calls this once a day (vercel.json) so test buyers never empty the demo shop for good.
// Reading the request header keeps this handler dynamic: it runs on every call, never at build time.
export async function GET(request: Request) {
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const variants = await db.variant.findMany({ select: { sku: true } });
  const groups = stockGroups(demoStockBySku(variants.map((v) => v.sku)));
  await db.$transaction(groups.map((g) => db.variant.updateMany({ where: { sku: { in: g.skus } }, data: { stock: g.stock } })));
  return Response.json({ reset: variants.length });
}
