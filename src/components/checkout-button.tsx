"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useCart } from "@/components/cart-provider";
import { startCheckout } from "@/server/cart-actions";
import { confirmPayment } from "@/server/payment-actions";

const START_FAILED = "Payment could not start, please try again.";
const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpaySuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayFailure = { error?: { description?: string } };
type RazorpayInstance = { open(): void; on(event: "payment.failed", cb: (r: RazorpayFailure) => void): void };
type RazorpayOptions = {
  key: string; amount: number; currency: string; order_id: string; name: string; description: string;
  theme: { color: string }; handler(r: RazorpaySuccess): void; modal: { ondismiss(): void };
};
declare global {
  interface Window { Razorpay?: new (options: RazorpayOptions) => RazorpayInstance }
}

/** Loads Razorpay's popup script once, on the first checkout click, so other pages never pay for it. */
function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = SCRIPT_URL;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** onProblems runs when the server finds stock or price changes, so the cart can reload and show them per line. */
export function CheckoutButton({ disabled, onProblems }: { disabled: boolean; onProblems?: () => void }) {
  const { lines } = useCart();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const [pending, start] = useTransition();
  const busy = pending || popupOpen;

  return (
    <div>
      <button
        disabled={disabled || busy}
        onClick={() => start(async () => {
          setMessage(null);
          try {
            const [r, loaded] = await Promise.all([startCheckout(lines), loadRazorpay()]);
            if ("problems" in r) {
              setMessage("Some items changed. Please check your cart.");
              onProblems?.();
              return;
            }
            if ("error" in r) return setMessage(r.error);
            if (!loaded || !window.Razorpay) return setMessage(START_FAILED);
            const rzp = new window.Razorpay({
              key: r.razorpay.keyId,
              amount: r.razorpay.amount,
              currency: r.razorpay.currency,
              order_id: r.razorpay.orderId,
              name: "Loom & Lane",
              description: `Order ${r.razorpay.orderNumber} (test mode)`,
              theme: { color: "#171717" },
              handler: async (paid) => {
                // The success page waits for PAID, so go there even if this check is slow; the webhook backs it up.
                try {
                  await confirmPayment({ orderId: paid.razorpay_order_id, paymentId: paid.razorpay_payment_id, signature: paid.razorpay_signature });
                } catch (e) {
                  console.error("confirmPayment call failed", e);
                }
                router.push(`/order/success?order_id=${encodeURIComponent(paid.razorpay_order_id)}`);
              },
              // Closing the popup keeps the buyer on the cart with everything still in it.
              modal: { ondismiss: () => setPopupOpen(false) },
            });
            rzp.on("payment.failed", (f) => setMessage(f.error?.description ? `Payment failed: ${f.error.description}` : "Payment failed. Please try again."));
            setPopupOpen(true);
            rzp.open();
          } catch (e) {
            // Network drop or a server action that crashed: never leave the button silent.
            console.error("startCheckout call failed", e);
            setMessage(START_FAILED);
          }
        })}
        className="w-full rounded-md bg-neutral-900 py-3 font-semibold text-white disabled:bg-neutral-300"
      >
        {pending ? "Starting payment..." : popupOpen ? "Payment window open..." : "Check out"}
      </button>
      {message && <p role="alert" className="mt-2 text-sm text-red-700">{message}</p>}
    </div>
  );
}
