"use client";
import Image from "next/image";
import { useState } from "react";

export function ProductGallery({ images }: { images: { url: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  if (images.length === 0) return <div className="aspect-[3/4] rounded-lg bg-neutral-100" />;
  return (
    <div>
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-neutral-100">
        <Image src={images[i].url} alt={images[i].alt} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2">
          {images.map((img, n) => (
            <button key={img.url} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} className={`relative h-20 w-16 overflow-hidden rounded border ${n === i ? "border-neutral-900" : "border-transparent"}`}>
              <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
