"use client";
import { useEffect, useRef } from "react";
import { useCart } from "@/components/cart-provider";

export function ClearCart() {
  const { clear } = useCart();
  // clear changes identity whenever the cart changes, so keep the latest in a ref and run once
  const clearRef = useRef(clear);
  useEffect(() => { clearRef.current = clear; });
  useEffect(() => { clearRef.current(); }, []);
  return null;
}
