import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { db } from "@/server/db";
import { verifyAdmin } from "@/server/admin-session";

async function Form() {
  await verifyAdmin();
  const categories = await db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return <ProductForm categories={categories} />;
}

export default function NewProduct() {
  return (
    <>
      <h1 className="text-2xl font-bold">New product</h1>
      <p className="mb-6 mt-1 text-sm text-neutral-600">New products start hidden. Add photos and sizes on the next page, then click Show in shop.</p>
      <Suspense fallback={<p>Loading...</p>}><Form /></Suspense>
    </>
  );
}
