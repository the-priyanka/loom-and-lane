import { Suspense } from "react";
import Link from "next/link";
import { formatCents } from "@/lib/money";
import { db } from "@/server/db";
import { verifyAdmin } from "@/server/admin-session";

async function List() {
  await verifyAdmin();
  const products = await db.product.findMany({ orderBy: { createdAt: "desc" }, include: { category: true, variants: { select: { stock: true } } } });
  return (
    <table className="w-full text-left text-sm">
      <thead><tr className="border-b"><th className="py-2">Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead>
      <tbody>
        {products.map((p) => (
          <tr key={p.id} className="border-b">
            <td className="py-2"><Link href={`/admin/products/${p.id}`} className="underline">{p.name}</Link></td>
            <td>{p.category.name}</td>
            <td>{formatCents(p.priceCents)}</td>
            <td>{p.variants.reduce((n, v) => n + v.stock, 0)}</td>
            <td>{p.isActive ? "Active" : "Hidden"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Products() {
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link href="/admin/products/new" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white">New product</Link>
      </div>
      <Suspense fallback={<p>Loading...</p>}><List /></Suspense>
    </>
  );
}
