type Options = { categories: { name: string; slug: string }[]; sizes: string[]; colors: string[] };
type Current = { category?: string; sizes: string[]; colors: string[]; minCents?: number; maxCents?: number; sort: string };

export function ShopFilters({ options, current }: { options: Options; current: Current }) {
  return (
    <form action="/shop" className="space-y-6 text-sm">
      <fieldset>
        <legend className="mb-2 font-semibold">Category</legend>
        <select name="category" defaultValue={current.category ?? ""} className="w-full rounded border border-neutral-300 p-2">
          <option value="">All</option>
          {options.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Size</legend>
        <div className="flex flex-wrap gap-2">
          {options.sizes.map((s) => (
            <label key={s} className="flex items-center gap-1">
              <input type="checkbox" name="size" value={s} defaultChecked={current.sizes.includes(s)} /> {s}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Color</legend>
        <div className="flex flex-wrap gap-2">
          {options.colors.map((c) => (
            <label key={c} className="flex items-center gap-1">
              <input type="checkbox" name="color" value={c} defaultChecked={current.colors.includes(c)} /> {c}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex gap-2">
        <legend className="mb-2 font-semibold">Price ($)</legend>
        <input name="min" type="number" min="0" placeholder="Min" aria-label="Minimum price" defaultValue={current.minCents !== undefined ? current.minCents / 100 : ""} className="w-1/2 rounded border border-neutral-300 p-2" />
        <input name="max" type="number" min="0" placeholder="Max" aria-label="Maximum price" defaultValue={current.maxCents !== undefined ? current.maxCents / 100 : ""} className="w-1/2 rounded border border-neutral-300 p-2" />
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Sort</legend>
        <select name="sort" defaultValue={current.sort} className="w-full rounded border border-neutral-300 p-2">
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </fieldset>
      <button className="w-full rounded-md bg-neutral-900 py-2 font-semibold text-white">Apply</button>
      <a href="/shop" className="block text-center text-neutral-600 underline">Clear filters</a>
    </form>
  );
}
