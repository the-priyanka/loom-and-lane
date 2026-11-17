"use client"; // Error boundaries must be Client Components
import Link from "next/link";
import { useEffect } from "react";
import "./globals.css";

// Replaces the root layout when the layout itself throws, so it brings its own <html> and <body>.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <html lang="en">
      <body className="min-h-screen bg-white font-sans text-neutral-900 antialiased">
        <title>Something went wrong | Loom &amp; Lane</title>
        <div role="alert" className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h1 className="text-3xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-neutral-600">The store could not load right now. Please try again in a moment.</p>
          <div className="mt-6 flex justify-center gap-4">
            <button onClick={() => retry()} className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white">Try again</button>
            <Link href="/shop" className="px-5 py-2 underline">Back to the shop</Link>
          </div>
        </div>
      </body>
    </html>
  );
}
