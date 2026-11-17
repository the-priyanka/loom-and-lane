import { Suspense } from "react";
import { ProductCard } from "@/components/product-card";
import { ShopFilters } from "@/components/shop-filters";
import { getFilterOptions, getShopProducts, parseShopFilters } from "@/server/catalog";

export const metadata = { title: "Shop" };

async function Results({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseShopFilters(await searchParams);
  const [products, options] = await Promise.all([getShopProducts(filters), getFilterOptions()]);
  return (
    <div className="grid gap-8 md:grid-cols-[220px_1fr]">
      <ShopFilters options={options} current={filters} />
      <div>
        <p className="mb-4 text-sm text-neutral-600">{products.length} products</p>
        {products.length === 0 ? (
          <p>No products match these filters.</p>
        ) : (
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-3">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ShopPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold">Shop</h1>
      <Suspense fallback={<p className="text-neutral-500">Loading...</p>}><Results searchParams={props.searchParams} /></Suspense>
    </>
  );
}
