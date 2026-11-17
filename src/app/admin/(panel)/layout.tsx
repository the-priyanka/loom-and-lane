import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { adminLogout } from "@/server/admin-actions";

async function Gate({ children }: { children: React.ReactNode }) {
  await connection(); // always render at request time, never from a prerender
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/admin/login");
  return <>{children}</>;
}

export const metadata = { robots: { index: false } };

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Gate>
        <div className="mb-8 flex items-center gap-6 border-b border-neutral-200 pb-4 text-sm">
          <Link href="/admin" className="font-bold">Admin</Link>
          <Link href="/admin/products">Products</Link>
          <Link href="/admin/orders">Orders</Link>
          <form action={adminLogout} className="ml-auto"><button className="underline">Log out</button></form>
        </div>
        {children}
      </Gate>
    </Suspense>
  );
}
