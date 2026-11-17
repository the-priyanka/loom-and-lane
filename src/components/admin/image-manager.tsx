"use client";
import Image from "next/image";
import { useActionState, useTransition } from "react";
import { checkImageFile } from "@/lib/image-rules";
import { deleteProductImage, moveProductImage, uploadProductImage } from "@/server/admin-actions";

export function ImageManager({ productId, images }: { productId: string; images: { id: string; url: string; alt: string }[] }) {
  const [error, upload, uploading] = useActionState(async (prev: string | null, form: FormData) => {
    // Check here first: a file over the limit would be refused before it even reaches our server action.
    const file = form.get("file");
    const problem = file instanceof File && file.size > 0 ? checkImageFile(file) : null;
    if (problem) return problem;
    try {
      return await uploadProductImage(productId, prev, form);
    } catch (e) {
      // Network drop, body too large, or an expired login: show a message instead of the error page.
      console.error("Photo upload failed", e);
      return "Upload failed. Please try again.";
    }
  }, null);
  const [pending, start] = useTransition();
  return (
    <div className="text-sm">
      <div className="flex flex-wrap gap-3">
        {images.map((img, i) => (
          <div key={img.id} className="w-28">
            <div className="relative h-36 w-28 overflow-hidden rounded bg-neutral-100"><Image src={img.url} alt={img.alt} fill sizes="112px" className="object-cover" /></div>
            <div className="mt-1 flex justify-between">
              <button disabled={pending || i === 0} onClick={() => start(() => moveProductImage(img.id, "up"))} aria-label="Move left">&larr;</button>
              <button disabled={pending} onClick={() => start(() => deleteProductImage(img.id))} className="text-red-700">Delete</button>
              <button disabled={pending || i === images.length - 1} onClick={() => start(() => moveProductImage(img.id, "down"))} aria-label="Move right">&rarr;</button>
            </div>
          </div>
        ))}
      </div>
      <form action={upload} className="mt-4 flex items-center gap-2">
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required />
        <button disabled={uploading} className="rounded border px-3 py-1">{uploading ? "Uploading..." : "Upload"}</button>
      </form>
      {error && <p className="mt-2 text-red-700">{error}</p>}
    </div>
  );
}
