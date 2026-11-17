import Link from "next/link";
import { CartButton } from "@/components/cart-button";
import { site } from "@/lib/site";

export function Header() {
  return (
    <header className="border-b border-neutral-200">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-xl font-bold tracking-tight">{site.name}</Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/shop?category=women">Women</Link>
          <Link href="/shop?category=men">Men</Link>
          <Link href="/shop?category=accessories">Accessories</Link>
          <Link href="/shop">Shop all</Link>
          <CartButton />
        </nav>
      </div>
    </header>
  );
}
