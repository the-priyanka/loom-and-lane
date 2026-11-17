import { Suspense } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { getNewArrivals } from "@/server/catalog";

async function NewArrivals() {
  const products = await getNewArrivals(8);
  return (
    <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} p={p} />)}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <section className="rounded-2xl bg-neutral-100 px-8 py-16">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Clothes for every day.</h1>
        <p className="mt-4 max-w-lg text-neutral-700">Simple pieces in good fabric, in sizes that fit.</p>
        <Link href="/shop" className="mt-8 inline-block rounded-md bg-neutral-900 px-6 py-3 font-semibold text-white">Shop now</Link>
      </section>
      <section className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[["Women", "women"], ["Men", "men"], ["Accessories", "accessories"]].map(([label, slug]) => (
          <Link key={slug} href={`/shop?category=${slug}`} className="rounded-lg border border-neutral-200 p-6 text-center font-semibold hover:border-neutral-900">{label}</Link>
        ))}
      </section>
      <section className="mt-12">
        <h2 className="mb-6 text-2xl font-bold">New arrivals</h2>
        <Suspense fallback={<p className="text-neutral-500">Loading...</p>}><NewArrivals /></Suspense>
      </section>
    </>
  );
}
