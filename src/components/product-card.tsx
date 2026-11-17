import Image from "next/image";
import Link from "next/link";
import { formatCents } from "@/lib/money";

type Card = {
  slug: string; name: string; priceCents: number;
  images: { url: string; alt: string }[];
  variants: { stock: number }[];
};

export function ProductCard({ p }: { p: Card }) {
  const soldOut = p.variants.every((v) => v.stock === 0);
  const img = p.images[0];
  return (
    <Link href={`/product/${p.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-neutral-100">
        {img && <Image src={img.url} alt={img.alt} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition group-hover:scale-105" />}
        {soldOut && <span className="absolute left-2 top-2 rounded bg-neutral-900 px-2 py-1 text-xs text-white">Sold out</span>}
      </div>
      <p className="mt-2 text-sm font-medium">{p.name}</p>
      <p className="text-sm text-neutral-600">{formatCents(p.priceCents)}</p>
    </Link>
  );
}
