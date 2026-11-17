import Link from "next/link";
import { CartButton } from "@/components/cart-button";
import { site } from "@/lib/site";

export function Header() {
  return (
    <header className="border-b border-neutral-200">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="shrink-0 text-xl font-bold tracking-tight">{site.name}</Link>
        <nav className="flex items-center gap-4 text-sm sm:gap-6">
          {/* Category links hide on phones (they are on the home page and in the shop filters); Shop all and the cart stay. */}
          <Link href="/shop?category=women" className="hidden sm:inline">Women</Link>
          <Link href="/shop?category=men" className="hidden sm:inline">Men</Link>
          <Link href="/shop?category=accessories" className="hidden sm:inline">Accessories</Link>
          <Link href="/shop">Shop all</Link>
          <CartButton />
        </nav>
      </div>
    </header>
  );
}
