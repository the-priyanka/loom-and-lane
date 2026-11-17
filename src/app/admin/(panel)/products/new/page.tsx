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
  return <><h1 className="mb-6 text-2xl font-bold">New product</h1><Suspense fallback={<p>Loading...</p>}><Form /></Suspense></>;
}
