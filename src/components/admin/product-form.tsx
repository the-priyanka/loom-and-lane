"use client";
import { useActionState } from "react";
import { saveProduct } from "@/server/admin-actions";

type P = { id?: string; name?: string; slug?: string; description?: string; priceCents?: number; categoryId?: string };

export function ProductForm({ product, categories }: { product?: P; categories: { id: string; name: string }[] }) {
  const [error, action, pending] = useActionState(saveProduct, null);
  return (
    <form action={action} className="max-w-xl space-y-4 text-sm">
      {product?.id && <input type="hidden" name="id" value={product.id} />}
      <label className="block">Name<input name="name" required defaultValue={product?.name} className="mt-1 w-full rounded border border-neutral-300 p-2" /></label>
      <label className="block">Slug (URL)<input name="slug" required defaultValue={product?.slug} className="mt-1 w-full rounded border border-neutral-300 p-2" /></label>
      <label className="block">Description<textarea name="description" required rows={4} defaultValue={product?.description} className="mt-1 w-full rounded border border-neutral-300 p-2" /></label>
      <label className="block">Price (USD)<input name="price" type="number" step="0.01" min="0.01" required defaultValue={product?.priceCents !== undefined ? product.priceCents / 100 : ""} className="mt-1 w-full rounded border border-neutral-300 p-2" /></label>
      <label className="block">Category
        <select name="categoryId" required defaultValue={product?.categoryId} className="mt-1 w-full rounded border border-neutral-300 p-2">
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {error && <p className="text-red-700">{error}</p>}
      <button disabled={pending} className="rounded-md bg-neutral-900 px-4 py-2 font-semibold text-white">{pending ? "Saving..." : "Save"}</button>
    </form>
  );
}
