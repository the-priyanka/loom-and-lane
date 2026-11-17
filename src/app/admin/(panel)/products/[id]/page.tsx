import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ImageManager } from "@/components/admin/image-manager";
import { ProductForm } from "@/components/admin/product-form";
import { VariantTable } from "@/components/admin/variant-table";
import { db } from "@/server/db";
import { verifyAdmin } from "@/server/admin-session";
import { setProductActive } from "@/server/admin-actions";

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await verifyAdmin();
  const { id } = await params;
  const [p, categories] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: [{ color: "asc" }, { size: "asc" }] } } }),
    db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!p) notFound();
  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{p.name}</h1>
        <form action={setProductActive.bind(null, p.id, !p.isActive)}>
          <button className="rounded border px-3 py-1 text-sm">{p.isActive ? "Hide from shop" : "Show in shop"}</button>
        </form>
      </div>
      <ProductForm product={p} categories={categories} />
      <section><h2 className="mb-3 font-semibold">Photos</h2><ImageManager productId={p.id} images={p.images} /></section>
      <section><h2 className="mb-3 font-semibold">Sizes, colors and stock</h2><VariantTable productId={p.id} variants={p.variants} /></section>
    </div>
  );
}

export default function EditProduct(props: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p>Loading...</p>}><Edit params={props.params} /></Suspense>;
}
