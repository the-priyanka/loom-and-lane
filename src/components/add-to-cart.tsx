"use client";
import { useCart } from "@/components/cart-provider";
import { VariantPicker } from "@/components/variant-picker";

export function AddToCart({ variants }: { variants: { id: string; size: string; color: string; stock: number }[] }) {
  const { add } = useCart();
  return <VariantPicker variants={variants} onAdd={add} />;
}
