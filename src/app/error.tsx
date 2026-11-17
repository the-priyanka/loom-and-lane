"use client"; // Error boundaries must be Client Components
import Link from "next/link";
import { useEffect } from "react";

// Shown inside the normal layout when a page below it throws (for example the database is briefly down).
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div role="alert" className="py-20 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-neutral-600">This page could not load right now. Please try again in a moment.</p>
      <div className="mt-6 flex justify-center gap-4">
        {/* retry re-fetches the page from the server and renders it again (Next.js 16 docs). */}
        <button onClick={() => retry()} className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white">Try again</button>
        <Link href="/shop" className="px-5 py-2 underline">Back to the shop</Link>
      </div>
    </div>
  );
}
