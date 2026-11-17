"use client";
import { VariantPicker } from "@/components/variant-picker";

export function AddToCart({ variants }: { variants: { id: string; size: string; color: string; stock: number }[] }) {
  return <VariantPicker variants={variants} onAdd={(id, q) => console.log("add", id, q)} />;
}
