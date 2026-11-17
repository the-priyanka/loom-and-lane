"use client";
import { useState, useTransition } from "react";
import { useCart } from "@/components/cart-provider";
import { startCheckout } from "@/server/cart-actions";

const START_FAILED = "Payment could not start, please try again.";

/** onProblems runs when the server finds stock or price changes, so the cart can reload and show them per line. */
export function CheckoutButton({ disabled, onProblems }: { disabled: boolean; onProblems?: () => void }) {
  const { lines } = useCart();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <button
        disabled={disabled || pending}
        onClick={() => start(async () => {
          setMessage(null);
          try {
            const r = await startCheckout(lines);
            if ("url" in r) window.location.href = r.url;
            else if ("problems" in r) {
              setMessage("Some items changed. Please check your cart.");
              onProblems?.();
            } else setMessage(r.error);
          } catch (e) {
            // Network drop or a server action that crashed: never leave the button silent.
            console.error("startCheckout call failed", e);
            setMessage(START_FAILED);
          }
        })}
        className="w-full rounded-md bg-neutral-900 py-3 font-semibold text-white disabled:bg-neutral-300"
      >
        {pending ? "Starting payment..." : "Check out"}
      </button>
      {message && <p role="alert" className="mt-2 text-sm text-red-700">{message}</p>}
    </div>
  );
}
