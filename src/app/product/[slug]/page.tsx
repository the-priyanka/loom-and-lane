import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/product-gallery";
import { AddToCart } from "@/components/add-to-cart";
import { formatCents } from "@/lib/money";
import { getProductBySlug, sortSizes } from "@/server/catalog";

async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const order = sortSizes([...new Set(p.variants.map((v) => v.size))]);
  const variants = [...p.variants].sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size));
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <ProductGallery images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} />
      <div>
        <p className="text-sm text-neutral-600">{p.category.name}</p>
        <h1 className="mt-1 text-3xl font-bold">{p.name}</h1>
        <p className="mt-2 text-xl">{formatCents(p.priceCents)}</p>
        <p className="mt-6 text-neutral-700">{p.description}</p>
        <div className="mt-8">
          <AddToCart variants={variants.map((v) => ({ id: v.id, size: v.size, color: v.color, stock: v.stock }))} />
        </div>
      </div>
    </div>
  );
}

export default function ProductPage(props: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<p className="text-neutral-500">Loading...</p>}><Product params={props.params} /></Suspense>;
}
